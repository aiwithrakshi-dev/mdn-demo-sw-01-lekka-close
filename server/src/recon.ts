// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { normalizeInvoiceNumber } from "./domain";

export type ReconPayload = Record<string, unknown>;

/** The subset of lc_rows consumed by the pure reconciliation helpers. */
export interface ReconRow {
  id: string;
  payload: string | ReconPayload;
}

export interface ReconSettings {
  /** Absolute amount tolerance in integer paise. */
  amountTolerancePaise?: number;
  /** Relative tolerance as a fraction (0.1 means 10%). */
  percentTolerance?: number;
  /** Maximum invoice-date difference for a candidate pair, inclusive. */
  dateWindowDays?: number;
}

export interface ReconUpdate {
  id: string;
  payload: ReconPayload;
}

export interface ReconcileResult {
  updates: ReconUpdate[];
  /** Number of matched invoice pairs (a paired_source row is not counted twice). */
  matched: number;
  /** Number of visible non-exact rows (paired_source rows are excluded). */
  exceptions: number;
}

interface SourceRow {
  row: ReconRow;
  payload: ReconPayload;
  sourceKind: "purchases" | "gstr2b";
  invoice: string;
  gstin: string;
  supplier: string;
  date: number | null;
  amountPaise: number;
}

const DEFAULT_SETTINGS: Required<ReconSettings> = {
  amountTolerancePaise: 100,
  percentTolerance: 0.1,
  dateWindowDays: 45,
};

function parsePayload(value: ReconRow["payload"]): ReconPayload {
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      return isRecord(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }
  return isRecord(value) ? value : {};
}

function isRecord(value: unknown): value is ReconPayload {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  return value == null ? "" : String(value).trim();
}

function integerPaise(value: unknown): number {
  if (value == null || value === "") return 0;
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.round(amount) : 0;
}

function sourceAmount(payload: ReconPayload, sourceKind: SourceRow["sourceKind"]): number {
  const primary = sourceKind === "purchases" ? payload.booksPaise : payload.gstr2bPaise;
  const secondary = sourceKind === "purchases" ? payload.gstr2bPaise : payload.booksPaise;
  return integerPaise(primary ?? payload.taxablePaise ?? payload.amountPaise ?? secondary ?? 0);
}

function parseDate(value: unknown): number | null {
  if (value instanceof Date && Number.isFinite(value.getTime())) {
    return Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()) / 86_400_000;
  }
  const source = text(value);
  if (!source) return null;

  let year: number;
  let month: number;
  let day: number;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(source);
  if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  } else {
    // Imported spreadsheets may still contain the day-first date before API normalization.
    const dayFirst = /^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/.exec(source);
    if (!dayFirst) return null;
    day = Number(dayFirst[1]);
    month = Number(dayFirst[2]);
    year = Number(dayFirst[3]);
    if (year < 100) year += 2000;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.getTime() / 86_400_000;
}

function prepare(row: ReconRow, payload: ReconPayload): SourceRow | null {
  const sourceKind = payload.sourceKind;
  if (sourceKind !== "purchases" && sourceKind !== "gstr2b") return null;
  const invoiceNumber = text(payload.invoiceNorm) || text(payload.invoiceNo ?? payload.invoiceNumber);
  if (!invoiceNumber) return null;
  const invoice = normalizeInvoiceNumber(invoiceNumber);
  if (!invoice) return null;
  return {
    row,
    payload,
    sourceKind,
    invoice,
    gstin: text(payload.gstin).toUpperCase(),
    supplier: text(payload.supplier ?? payload.supplierName).toUpperCase().replace(/\s+/g, " "),
    date: parseDate(payload.date ?? payload.invoiceDate),
    amountPaise: sourceAmount(payload, sourceKind),
  };
}

function partiesCompatible(left: SourceRow, right: SourceRow): boolean {
  if (left.gstin && right.gstin) return left.gstin === right.gstin;
  return Boolean(left.supplier && right.supplier && left.supplier === right.supplier);
}

function duplicateKey(row: SourceRow): string {
  const party = row.gstin ? `gstin:${row.gstin}` : `supplier:${row.supplier}`;
  return `${row.invoice}\u0000${party}`;
}

function cleanGeneratedPair(payload: ReconPayload): ReconPayload {
  const {
    pairedSourceId: _pairedSourceId,
    pairedSourceKind: _pairedSourceKind,
    reconSourceIds: _reconSourceIds,
    ...rest
  } = payload;
  return rest;
}

function amountWithinTolerance(left: number, right: number, settings: Required<ReconSettings>): boolean {
  const delta = Math.abs(left - right);
  const relativeLimit = settings.percentTolerance * Math.max(Math.abs(left), Math.abs(right));
  return delta <= Math.max(settings.amountTolerancePaise, relativeLimit);
}

function buildUpdate(row: ReconRow, previous: ReconPayload, next: ReconPayload, updates: Map<string, ReconUpdate>): void {
  if (JSON.stringify(previous) !== JSON.stringify(next)) updates.set(row.id, { id: row.id, payload: next });
}

/**
 * Reconcile purchase-book rows against GSTR-2B rows without performing I/O.
 *
 * Matching is deterministic: invoice number is normalized with the API's shared normalizer;
 * when both rows have GSTINs they must match exactly, otherwise normalized supplier names
 * are used as a fallback. Candidate dates must be inside the configured inclusive window.
 * Ambiguous same-side or many-to-many invoice groups are marked duplicate rather than paired.
 * A matched purchase row carries the pair result; its GSTR-2B counterpart is marked
 * `paired_source`, with reciprocal `pairedSourceId` links. Rows with `decided: true` are
 * never changed or used as automatic match candidates.
 */
export function reconcileRows(rows: ReconRow[], settings: ReconSettings = {}): ReconcileResult {
  const resolved: Required<ReconSettings> = {
    amountTolerancePaise: finiteNonNegative(settings.amountTolerancePaise, DEFAULT_SETTINGS.amountTolerancePaise),
    percentTolerance: finiteNonNegative(settings.percentTolerance, DEFAULT_SETTINGS.percentTolerance),
    dateWindowDays: finiteNonNegative(settings.dateWindowDays, DEFAULT_SETTINGS.dateWindowDays),
  };
  const updates = new Map<string, ReconUpdate>();
  const payloadById = new Map<string, ReconPayload>();
  const sourceRows: SourceRow[] = [];

  for (const row of rows) {
    const payload = parsePayload(row.payload);
    payloadById.set(row.id, payload);
    const source = prepare(row, payload);
    if (source) sourceRows.push(source);
  }

  const purchases = sourceRows.filter((row) => row.sourceKind === "purchases");
  const gstr2b = sourceRows.filter((row) => row.sourceKind === "gstr2b");
  const duplicateIds = new Set<string>();

  // Duplicate source invoices are ambiguous even if there is only one counterpart.
  for (const side of [purchases, gstr2b]) {
    const groups = new Map<string, SourceRow[]>();
    for (const source of side) {
      const key = duplicateKey(source);
      const group = groups.get(key) ?? [];
      group.push(source);
      groups.set(key, group);
    }
    for (const group of groups.values()) {
      if (group.length > 1) for (const source of group) duplicateIds.add(source.row.id);
    }
  }

  // Also detect fallback-identity ambiguity (for example, one GSTIN-missing row
  // that could match multiple different GSTINs sharing a supplier name).
  const compatibleEdges: Array<[SourceRow, SourceRow]> = [];
  for (const purchase of purchases) {
    for (const statement of gstr2b) {
      if (purchase.invoice === statement.invoice && partiesCompatible(purchase, statement)) {
        compatibleEdges.push([purchase, statement]);
      }
    }
  }
  const purchaseDegree = new Map<string, number>();
  const statementDegree = new Map<string, number>();
  for (const [purchase, statement] of compatibleEdges) {
    purchaseDegree.set(purchase.row.id, (purchaseDegree.get(purchase.row.id) ?? 0) + 1);
    statementDegree.set(statement.row.id, (statementDegree.get(statement.row.id) ?? 0) + 1);
  }
  for (const [purchase, statement] of compatibleEdges) {
    if ((purchaseDegree.get(purchase.row.id) ?? 0) > 1 || (statementDegree.get(statement.row.id) ?? 0) > 1) {
      duplicateIds.add(purchase.row.id);
      duplicateIds.add(statement.row.id);
    }
  }

  // Propagate a duplicate to a compatible counterpart: pairing it automatically
  // would conceal which source invoice is intended.
  for (const [purchase, statement] of compatibleEdges) {
    if (duplicateIds.has(purchase.row.id) || duplicateIds.has(statement.row.id)) {
      duplicateIds.add(purchase.row.id);
      duplicateIds.add(statement.row.id);
    }
  }

  const occupied = new Set<string>();
  const matchedPairIds = new Set<string>();
  for (const source of sourceRows) {
    if (source.payload.decided === true) occupied.add(source.row.id);
  }

  for (const source of sourceRows) {
    if (source.payload.decided === true) continue;
    const previous = payloadById.get(source.row.id)!;
    const base = cleanGeneratedPair(previous);
    if (duplicateIds.has(source.row.id)) {
      buildUpdate(source.row, previous, { ...base, status: "duplicate" }, updates);
    }
  }

  const eligiblePairs = compatibleEdges
    .filter(([purchase, statement]) => {
      if (duplicateIds.has(purchase.row.id) || duplicateIds.has(statement.row.id)) return false;
      if (occupied.has(purchase.row.id) || occupied.has(statement.row.id)) return false;
      const dateDelta = purchase.date == null || statement.date == null ? null : Math.abs(purchase.date - statement.date);
      return dateDelta == null || dateDelta <= resolved.dateWindowDays;
    })
    .map(([purchase, statement]) => {
      const amountDelta = Math.abs(purchase.amountPaise - statement.amountPaise);
      const dateDelta = purchase.date == null || statement.date == null ? Number.POSITIVE_INFINITY : Math.abs(purchase.date - statement.date);
      return { purchase, statement, amountDelta, dateDelta };
    })
    .sort((left, right) =>
      left.amountDelta - right.amountDelta ||
      left.dateDelta - right.dateDelta ||
      left.purchase.row.id.localeCompare(right.purchase.row.id) ||
      left.statement.row.id.localeCompare(right.statement.row.id),
    );

  for (const pair of eligiblePairs) {
    const { purchase, statement } = pair;
    if (occupied.has(purchase.row.id) || occupied.has(statement.row.id)) continue;
    occupied.add(purchase.row.id);
    occupied.add(statement.row.id);
    matchedPairIds.add(purchase.row.id);

    const status = amountWithinTolerance(purchase.amountPaise, statement.amountPaise, resolved)
      ? "exact"
      : "with_differences";
    const purchasePayload = payloadById.get(purchase.row.id)!;
    const statementPayload = payloadById.get(statement.row.id)!;
    buildUpdate(
      purchase.row,
      purchasePayload,
      { ...cleanGeneratedPair(purchasePayload), status, pairedSourceId: statement.row.id, pairedSourceKind: "gstr2b" },
      updates,
    );
    buildUpdate(
      statement.row,
      statementPayload,
      { ...cleanGeneratedPair(statementPayload), status: "paired_source", pairedSourceId: purchase.row.id, pairedSourceKind: "purchases" },
      updates,
    );
  }

  for (const source of sourceRows) {
    if (source.payload.decided === true || duplicateIds.has(source.row.id) || occupied.has(source.row.id)) continue;
    const previous = payloadById.get(source.row.id)!;
    const status = source.sourceKind === "purchases" ? "books_only" : "gstr2b_only";
    buildUpdate(source.row, previous, { ...cleanGeneratedPair(previous), status }, updates);
  }

  const outputPayload = (id: string): ReconPayload => updates.get(id)?.payload ?? payloadById.get(id) ?? {};
  const visibleSources = sourceRows.filter((source) => outputPayload(source.row.id).status !== "paired_source");
  const matched = matchedPairIds.size + visibleSources.filter((source) =>
    source.payload.decided === true && ["exact", "with_differences"].includes(text(outputPayload(source.row.id).status)),
  ).length;
  const exceptions = visibleSources.filter((source) => text(outputPayload(source.row.id).status) !== "exact").length;

  return { updates: [...updates.values()], matched, exceptions };
}

function finiteNonNegative(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isFinite(value) && value >= 0 ? value : fallback;
}

export interface BankRule {
  id?: string;
  pattern: string;
  ledger: string;
  direction?: string;
  enabled?: boolean;
}

export interface BankRuleResult {
  updates: ReconUpdate[];
  matched: number;
}

/** Apply the first enabled literal substring rule that matches direction and text. */
export function applyBankRules(rows: ReconRow[], rules: BankRule[]): BankRuleResult {
  const updates: ReconUpdate[] = [];
  let matched = 0;

  for (const row of rows) {
    const payload = parsePayload(row.payload);
    if (payload.decided === true) continue;
    const textToMatch = `${text(payload.narration)} ${text(payload.counterparty)}`.toLowerCase();
    const debit = integerPaise(payload.debitPaise) > 0;
    const credit = integerPaise(payload.creditPaise) > 0;
    const rule = rules.find((candidate) => {
      if (candidate.enabled === false) return false;
      const pattern = candidate.pattern.trim().toLowerCase();
      if (!pattern || !textToMatch.includes(pattern)) return false;
      if (candidate.direction === "debit") return debit;
      if (candidate.direction === "credit") return credit;
      return candidate.direction == null || candidate.direction === "" || candidate.direction === "any";
    });
    if (!rule) continue;

    // Keep a manually categorized ledger intact. Rows categorized by an earlier
    // rule remain eligible so that rule updates can be applied deterministically.
    if (payload.status === "categorised" && payload.ruleId == null) continue;
    const next: ReconPayload = {
      ...payload,
      ledger: rule.ledger,
      status: "categorised",
      ...(rule.id ? { ruleId: rule.id } : {}),
    };
    if (JSON.stringify(payload) !== JSON.stringify(next)) updates.push({ id: row.id, payload: next });
    matched += 1;
  }

  return { updates, matched };
}
