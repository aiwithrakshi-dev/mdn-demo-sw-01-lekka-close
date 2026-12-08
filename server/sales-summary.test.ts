// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { describe, expect, it } from "vitest";
import { buildSalesSummary, type SalesSummaryInput } from "./src/sales-summary";

const fields = [
  "taxablePaise",
  "igstPaise",
  "cgstPaise",
  "sgstPaise",
  "cessPaise",
] as const;

function row(id: string, payload: Record<string, unknown>): SalesSummaryInput {
  return { id, payload };
}

describe("buildSalesSummary", () => {
  it("groups every supply type, sums each paise field, and preserves source IDs", () => {
    const result = buildSalesSummary([
      row("taxable-1", {
        supplyType: "taxable",
        taxablePaise: 100_000,
        igstPaise: 18_000,
        cgstPaise: 0,
        sgstPaise: 0,
        cessPaise: 500,
      }),
      row("taxable-2", {
        supplyType: "taxable",
        taxablePaise: 25_000,
        igstPaise: 0,
        cgstPaise: 2_250,
        sgstPaise: 2_250,
        cessPaise: 0,
      }),
      row("zero-1", {
        supplyType: "zero_rated",
        taxablePaise: 80_000,
        igstPaise: 0,
      }),
      row("nil-1", { supplyType: "nil_exempt", taxablePaise: 15_000 }),
      row("reverse-1", {
        supplyType: "reverse_charge",
        taxablePaise: 30_000,
        cgstPaise: 2_700,
        sgstPaise: 2_700,
      }),
      row("nongst-1", {
        supplyType: "non_gst",
        taxablePaise: 12_000,
        cessPaise: 100,
      }),
    ]);

    expect(result).toEqual([
      {
        section: "3.1",
        label: "Taxable supplies",
        taxablePaise: 125_000,
        igstPaise: 18_000,
        cgstPaise: 2_250,
        sgstPaise: 2_250,
        cessPaise: 500,
        sourceIds: ["taxable-1", "taxable-2"],
      },
      {
        section: "3.1",
        label: "Zero-rated supplies",
        taxablePaise: 80_000,
        igstPaise: 0,
        cgstPaise: 0,
        sgstPaise: 0,
        cessPaise: 0,
        sourceIds: ["zero-1"],
      },
      {
        section: "3.1",
        label: "Nil-rated / exempt supplies",
        taxablePaise: 15_000,
        igstPaise: 0,
        cgstPaise: 0,
        sgstPaise: 0,
        cessPaise: 0,
        sourceIds: ["nil-1"],
      },
      {
        section: "3.1",
        label: "Reverse-charge supplies",
        taxablePaise: 30_000,
        igstPaise: 0,
        cgstPaise: 2_700,
        sgstPaise: 2_700,
        cessPaise: 0,
        sourceIds: ["reverse-1"],
      },
      {
        section: "3.1",
        label: "Non-GST supplies",
        taxablePaise: 12_000,
        igstPaise: 0,
        cgstPaise: 0,
        sgstPaise: 0,
        cessPaise: 100,
        sourceIds: ["nongst-1"],
      },
    ]);
  });

  it("uses zero for missing paise fields and emits five all-zero rows for no input", () => {
    const fromMissingFields = buildSalesSummary([
      row("partial", { supplyType: "taxable" }),
    ]);
    expect(fromMissingFields[0]).toMatchObject({
      taxablePaise: 0,
      igstPaise: 0,
      cgstPaise: 0,
      sgstPaise: 0,
      cessPaise: 0,
      sourceIds: ["partial"],
    });

    const empty = buildSalesSummary([]);
    expect(empty).toHaveLength(5);
    for (const summary of empty) {
      expect(summary.section).toBe("3.1");
      expect(summary.sourceIds).toEqual([]);
      for (const field of fields) expect(summary[field]).toBe(0);
    }
  });

  it.each([
    ["negative", -1],
    ["fractional", 1.5],
    ["unsafe", Number.MAX_SAFE_INTEGER + 1],
    ["infinity", Number.POSITIVE_INFINITY],
    ["string", "100"],
  ])("rejects %s paise values", (_description, value) => {
    expect(() =>
      buildSalesSummary([
        row("bad", { supplyType: "taxable", taxablePaise: value }),
      ])
    ).toThrow(/Invalid taxablePaise for row bad/);
  });

  it("rejects unsafe aggregate sums", () => {
    expect(() =>
      buildSalesSummary([
        row("first", {
          supplyType: "taxable",
          taxablePaise: Number.MAX_SAFE_INTEGER,
        }),
        row("second", { supplyType: "taxable", taxablePaise: 1 }),
      ])
    ).toThrow(/Unsafe taxablePaise total/);
  });

  it("rejects malformed JSON payloads", () => {
    expect(() =>
      buildSalesSummary([{ id: "malformed", payload: "{not-json" }])
    ).toThrow(/Invalid sales payload for row malformed/);
    expect(() => buildSalesSummary([{ id: "array", payload: "[]" }])).toThrow(
      /payload must contain a JSON object/
    );
  });

  it("rejects unknown supply types instead of classifying them as taxable", () => {
    expect(() =>
      buildSalesSummary([
        row("unknown", { supplyType: "reduced_rate", taxablePaise: 100 }),
      ])
    ).toThrow(/Invalid supplyType for row unknown/);
  });
});
