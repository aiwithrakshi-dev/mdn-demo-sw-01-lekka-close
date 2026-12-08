// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import type { Worksheet } from "../../shared/lekka";

export type SalesSummaryInput = {
  id: string;
  payload: string | Record<string, unknown>;
};

type SupplyType =
  | "taxable"
  | "zero_rated"
  | "nil_exempt"
  | "reverse_charge"
  | "non_gst";
type PaiseField =
  | "taxablePaise"
  | "igstPaise"
  | "cgstPaise"
  | "sgstPaise"
  | "cessPaise";

const SUPPLY_TYPES: readonly SupplyType[] = [
  "taxable",
  "zero_rated",
  "nil_exempt",
  "reverse_charge",
  "non_gst",
];

const PAISE_FIELDS: readonly PaiseField[] = [
  "taxablePaise",
  "igstPaise",
  "cgstPaise",
  "sgstPaise",
  "cessPaise",
];

const LABELS: Record<SupplyType, string> = {
  taxable: "Taxable supplies",
  zero_rated: "Zero-rated supplies",
  nil_exempt: "Nil-rated / exempt supplies",
  reverse_charge: "Reverse-charge supplies",
  non_gst: "Non-GST supplies",
};

interface SalesPayload {
  supplyType: SupplyType;
  taxablePaise: number;
  igstPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  cessPaise: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parsePayload(
  value: SalesSummaryInput["payload"],
  rowId: string
): Record<string, unknown> {
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      if (!isRecord(parsed))
        throw new Error("payload must contain a JSON object");
      return parsed;
    } catch (error) {
      const detail = error instanceof Error ? error.message : "invalid JSON";
      throw new Error(`Invalid sales payload for row ${rowId}: ${detail}`);
    }
  }

  if (!isRecord(value))
    throw new Error(
      `Invalid sales payload for row ${rowId}: payload must be an object`
    );
  return value;
}

function parseSupplyType(value: unknown, rowId: string): SupplyType {
  if (
    typeof value !== "string" ||
    !SUPPLY_TYPES.includes(value as SupplyType)
  ) {
    throw new Error(`Invalid supplyType for row ${rowId}`);
  }
  return value as SupplyType;
}

function parsePaise(value: unknown, field: PaiseField, rowId: string): number {
  if (value === undefined) return 0;
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new Error(
      `Invalid ${field} for row ${rowId}: expected a non-negative safe integer paise value`
    );
  }
  return value;
}

function parseSalesPayload(
  value: SalesSummaryInput["payload"],
  rowId: string
): SalesPayload {
  const payload = parsePayload(value, rowId);
  return {
    supplyType: parseSupplyType(payload.supplyType, rowId),
    taxablePaise: parsePaise(payload.taxablePaise, "taxablePaise", rowId),
    igstPaise: parsePaise(payload.igstPaise, "igstPaise", rowId),
    cgstPaise: parsePaise(payload.cgstPaise, "cgstPaise", rowId),
    sgstPaise: parsePaise(payload.sgstPaise, "sgstPaise", rowId),
    cessPaise: parsePaise(payload.cessPaise, "cessPaise", rowId),
  };
}

function addPaise(
  current: number,
  amount: number,
  field: PaiseField,
  supplyType: SupplyType
): number {
  const total = current + amount;
  if (!Number.isSafeInteger(total)) {
    throw new Error(`Unsafe ${field} total for supply type ${supplyType}`);
  }
  return total;
}

/** Build a deterministic, source-linked sales summary without tax-rate inference. */
export function buildSalesSummary(
  rows: Array<SalesSummaryInput>
): Worksheet["rows"] {
  const totals = new Map<
    SupplyType,
    Omit<Worksheet["rows"][number], "section" | "label">
  >();

  for (const supplyType of SUPPLY_TYPES) {
    totals.set(supplyType, {
      taxablePaise: 0,
      igstPaise: 0,
      cgstPaise: 0,
      sgstPaise: 0,
      cessPaise: 0,
      sourceIds: [],
    });
  }

  for (const row of rows) {
    const payload = parseSalesPayload(row.payload, row.id);
    const total = totals.get(payload.supplyType)!;
    for (const field of PAISE_FIELDS) {
      total[field] = addPaise(
        total[field],
        payload[field],
        field,
        payload.supplyType
      );
    }
    total.sourceIds.push(row.id);
  }

  return SUPPLY_TYPES.map(supplyType => {
    const total = totals.get(supplyType)!;
    return {
      section: "3.1",
      label: LABELS[supplyType],
      taxablePaise: total.taxablePaise,
      igstPaise: total.igstPaise,
      cgstPaise: total.cgstPaise,
      sgstPaise: total.sgstPaise,
      cessPaise: total.cessPaise,
      sourceIds: [...total.sourceIds],
    };
  });
}
