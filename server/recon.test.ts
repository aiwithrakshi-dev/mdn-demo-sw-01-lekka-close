// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { describe, expect, it } from "vitest";
import { applyBankRules, reconcileRows, type ReconRow } from "./src/recon";

const gstin = "29ABCDE1234F1Z5";

function invoiceRow(
  id: string,
  sourceKind: "purchases" | "gstr2b",
  overrides: Record<string, unknown> = {},
): ReconRow {
  const amount = 100_000;
  return {
    id,
    payload: {
      id,
      sourceKind,
      supplier: "Acme Paper Traders",
      gstin,
      invoiceNo: "INV/25-26/0042",
      invoiceNorm: "25260042",
      date: "2026-10-04",
      booksPaise: amount,
      gstr2bPaise: amount,
      taxPaise: 18_000,
      status: sourceKind === "purchases" ? "books_only" : "gstr2b_only",
      decided: false,
      ...overrides,
    },
  };
}

function updatedPayload(result: ReturnType<typeof reconcileRows>, id: string): Record<string, unknown> | undefined {
  return result.updates.find((update) => update.id === id)?.payload;
}

function statusAfter(
  result: ReturnType<typeof reconcileRows>,
  id: string,
  sourceKind: "purchases" | "gstr2b",
): unknown {
  return updatedPayload(result, id)?.status ?? (sourceKind === "purchases" ? "books_only" : "gstr2b_only");
}

describe("reconcileRows", () => {
  it("pairs normalized invoices once, links the source IDs, and is stable on rerun", () => {
    const rows = [
      invoiceRow("book-1", "purchases", { invoiceNorm: "", invoiceNo: "INV/25-26/0042" }),
      invoiceRow("2b-1", "gstr2b", { invoiceNorm: "", invoiceNo: "INV 25-26-0042" }),
    ];
    const first = reconcileRows(rows);

    expect(first.matched).toBe(1);
    expect(first.exceptions).toBe(0);
    expect(updatedPayload(first, "book-1")).toMatchObject({ status: "exact", pairedSourceId: "2b-1" });
    expect(updatedPayload(first, "2b-1")).toMatchObject({ status: "paired_source", pairedSourceId: "book-1" });

    const rerunRows = rows.map((row) => ({
      ...row,
      payload: first.updates.find((update) => update.id === row.id)?.payload ?? row.payload,
    }));
    const second = reconcileRows(rerunRows);
    expect(second).toEqual({ updates: [], matched: 1, exceptions: 0 });
  });

  it("uses GSTIN equality, then supplier-name fallback only when a GSTIN is absent", () => {
    const exactGstin = reconcileRows([
      invoiceRow("b1", "purchases", { gstin: "29ABCDE1234F1Z5" }),
      invoiceRow("g1", "gstr2b", { gstin: "29ABCDE1234F1Z5" }),
    ]);
    expect(updatedPayload(exactGstin, "b1")?.status).toBe("exact");

    const fallback = reconcileRows([
      invoiceRow("b2", "purchases", { gstin: "" }),
      invoiceRow("g2", "gstr2b", { gstin: gstin.toLowerCase(), supplier: "  ACME   PAPER TRADERS " }),
    ]);
    expect(updatedPayload(fallback, "b2")?.status).toBe("exact");

    const conflictingGstins = reconcileRows([
      invoiceRow("b3", "purchases", { gstin: "29ABCDE1234F1Z5" }),
      invoiceRow("g3", "gstr2b", { gstin: "27ABCDE1234F1Z7" }),
    ]);
    expect(statusAfter(conflictingGstins, "b3", "purchases")).toBe("books_only");
    expect(statusAfter(conflictingGstins, "g3", "gstr2b")).toBe("gstr2b_only");
  });

  it("marks a same-invoice amount beyond both tolerances as with_differences", () => {
    const result = reconcileRows([
      invoiceRow("book-amount", "purchases", { booksPaise: 100_000 }),
      invoiceRow("2b-amount", "gstr2b", { gstr2bPaise: 120_000 }),
    ]);
    expect(result.matched).toBe(1);
    expect(result.exceptions).toBe(1);
    expect(updatedPayload(result, "book-amount")?.status).toBe("with_differences");
    expect(updatedPayload(result, "2b-amount")?.status).toBe("paired_source");
  });

  it("labels unmatched purchase and GSTR-2B rows separately", () => {
    const rows = [
      invoiceRow("books-only", "purchases"),
      invoiceRow("2b-only", "gstr2b", { invoiceNo: "DIFFERENT-INV", invoiceNorm: "DIFFERENTINV" }),
    ];
    const result = reconcileRows(rows);
    expect(result.matched).toBe(0);
    expect(result.exceptions).toBe(2);
    expect(statusAfter(result, "books-only", "purchases")).toBe("books_only");
    expect(statusAfter(result, "2b-only", "gstr2b")).toBe("gstr2b_only");
  });

  it("marks ambiguous duplicate invoices instead of pairing them", () => {
    const result = reconcileRows([
      invoiceRow("book-dup-1", "purchases"),
      invoiceRow("book-dup-2", "purchases"),
      invoiceRow("2b-dup", "gstr2b"),
    ]);
    expect(result.matched).toBe(0);
    expect(result.exceptions).toBe(3);
    for (const id of ["book-dup-1", "book-dup-2", "2b-dup"]) {
      expect(updatedPayload(result, id)?.status).toBe("duplicate");
    }
  });

  it("does not pair dates outside the configured inclusive window", () => {
    const rows = [
        invoiceRow("book-date", "purchases", { date: "2026-01-01" }),
        invoiceRow("2b-date", "gstr2b", { date: "2026-01-03" }),
      ];
    const result = reconcileRows(
      rows,
      { dateWindowDays: 1 },
    );
    expect(result.matched).toBe(0);
    expect(statusAfter(result, "book-date", "purchases")).toBe("books_only");
    expect(statusAfter(result, "2b-date", "gstr2b")).toBe("gstr2b_only");
  });

  it("leaves decided rows byte-for-byte unchanged and will not use them as automatic candidates", () => {
    const decided = {
      ...invoiceRow("decided-book", "purchases"),
      payload: JSON.stringify({
        sourceKind: "purchases",
        supplier: "Acme Paper Traders",
        gstin,
        invoiceNo: "INV/25-26/0042",
        date: "2026-10-04",
        booksPaise: 100_000,
        status: "ignored",
        decided: true,
        decidedBy: "reviewer-1",
      }),
    };
    const result = reconcileRows([decided, invoiceRow("undecided-2b", "gstr2b")]);
    expect(result.updates.some((update) => update.id === "decided-book")).toBe(false);
    expect(statusAfter(result, "undecided-2b", "gstr2b")).toBe("gstr2b_only");
  });
});

describe("applyBankRules", () => {
  it("matches case-insensitive narration/counterparty substrings with direction filtering", () => {
    const rows: ReconRow[] = [
      { id: "debit", payload: { narration: "NEFT / Malnad Packaging", debitPaise: 12_500, creditPaise: 0, ledger: "", status: "unexplained" } },
      { id: "credit", payload: { narration: "UPI refund", counterparty: "MALNAD PACKAGING", debitPaise: 0, creditPaise: 5_000, ledger: "", status: "unexplained" } },
      { id: "other", payload: { narration: "Rent transfer", debitPaise: 20_000, creditPaise: 0, ledger: "", status: "unexplained" } },
    ];
    const result = applyBankRules(rows, [
      { id: "supplier-rule", pattern: "malnad packaging", ledger: "Supplier payment", direction: "debit" },
    ]);

    expect(result.matched).toBe(1);
    expect(result.updates).toEqual([
      expect.objectContaining({ id: "debit", payload: expect.objectContaining({ ledger: "Supplier payment", status: "categorised", ruleId: "supplier-rule" }) }),
    ]);
  });

  it("supports credit rules, skips disabled rules, and preserves decided/manual rows", () => {
    const rows: ReconRow[] = [
      { id: "credit", payload: { narration: "UPI SWIGGY REFUND", debitPaise: 0, creditPaise: 3_000, ledger: "", status: "unexplained" } },
      { id: "debit", payload: { narration: "SWIGGY PAYMENT", debitPaise: 3_000, creditPaise: 0, ledger: "", status: "unexplained" } },
      { id: "manual", payload: { narration: "SWIGGY PAYMENT", debitPaise: 3_000, creditPaise: 0, ledger: "Travel", status: "categorised" } },
      { id: "decided", payload: { narration: "SWIGGY REFUND", debitPaise: 0, creditPaise: 3_000, ledger: "", status: "unexplained", decided: true } },
    ];
    const result = applyBankRules(rows, [
      { pattern: "swiggy", ledger: "Ignored", direction: "credit", enabled: false },
      { id: "refund-rule", pattern: "swiggy", ledger: "Refunds", direction: "credit" },
    ]);

    expect(result.matched).toBe(1);
    expect(result.updates).toEqual([
      expect.objectContaining({ id: "credit", payload: expect.objectContaining({ ledger: "Refunds", status: "categorised" }) }),
    ]);
  });
});
