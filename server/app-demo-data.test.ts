// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { describe, expect, it } from "vitest";
import { parse } from "csv-parse/sync";
import {
  additionalDemoRules,
  buildAppDemoRows,
  buildDemoDocuments,
  buildDemoExceptions,
} from "./src/app-demo-data";
import { isValidGstin } from "./src/domain";
import { buildSalesSummary } from "./src/sales-summary";

const rules = additionalDemoRules.map(([pattern, ledger, direction]) => ({
  pattern,
  ledger,
  direction,
  enabled: true,
}));
const rows = () =>
  buildAppDemoRows(
    "10000000-0000-4000-8000-000000000001",
    "period-one",
    "2026-11",
    rules
  );
describe("app-wide additive demo fixtures", () => {
  it("has stable unique IDs and authentic source-paired invoice statuses", () => {
    const data = rows();
    expect(rows()).toEqual(data);
    expect(new Set(data.map(r => r.id)).size).toBe(148);
    expect(data.filter(r => r.kind === "recon")).toHaveLength(58);
    const visible = data.filter(
      r => r.kind === "recon" && r.payload.status !== "paired_source"
    );
    expect(visible).toHaveLength(32);
    expect(visible.filter(r => r.payload.status === "exact")).toHaveLength(24);
    expect(data.filter(r => r.payload.sourceKind === "purchases")).toHaveLength(
      30
    );
    expect(data.filter(r => r.payload.sourceKind === "gstr2b")).toHaveLength(
      28
    );
    for (const r of data.filter(r => r.kind === "recon"))
      expect(isValidGstin(String(r.payload.gstin))).toBe(true);
  });
  it("derives bank categories using enabled rules and leaves 15 percent unexplained", () => {
    const bank = rows().filter(r => r.kind === "bank");
    expect(bank).toHaveLength(60);
    expect(bank.filter(r => r.payload.status === "categorised")).toHaveLength(
      51
    );
    expect(bank.filter(r => r.payload.status === "unexplained")).toHaveLength(
      9
    );
    expect(bank.some(r => Number(r.payload.creditPaise) > 0)).toBe(true);
    expect(bank.some(r => Number(r.payload.debitPaise) > 0)).toBe(true);
  });
  it("keeps sales as safe integer paise with source-linked per-head totals", () => {
    const sales = rows().filter(r => r.kind === "sales");
    expect(sales).toHaveLength(30);
    const summary = buildSalesSummary(sales);
    expect(summary.reduce((s, r) => s + r.sourceIds.length, 0)).toBe(30);
    for (const field of [
      "taxablePaise",
      "igstPaise",
      "cgstPaise",
      "sgstPaise",
      "cessPaise",
    ] as const) {
      expect(summary.reduce((s, r) => s + r[field], 0)).toBe(
        sales.reduce((s, r) => s + Number(r.payload[field]), 0)
      );
      for (const row of sales)
        expect(Number.isSafeInteger(row.payload[field])).toBe(true);
    }
  });
  it("creates actual UTF-8 CSV downloads whose row counts match their records", () => {
    const files = buildDemoDocuments(rows(), "2026-11");
    expect(files.map(f => f.kind)).toEqual([
      "bank",
      "purchases",
      "gstr2b",
      "sales",
    ]);
    for (const file of files)
      expect(
        parse(file.bytes, { columns: true, skip_empty_lines: true })
      ).toHaveLength(file.count);
    expect(files.map(f => f.count)).toEqual([60, 30, 28, 30]);
  });
  it("links each illustrative exception to a real fixture source and covers queue states", () => {
    const data = rows();
    const items = buildDemoExceptions(data);
    expect(items).toHaveLength(8);
    for (const item of items)
      expect(data.some(r => r.id === item.source.id)).toBe(true);
    expect(new Set(items.map(e => e.status))).toEqual(
      new Set([
        "open",
        "waiting_client",
        "query_sent",
        "resolved",
        "accepted_risk",
      ])
    );
  });
});
