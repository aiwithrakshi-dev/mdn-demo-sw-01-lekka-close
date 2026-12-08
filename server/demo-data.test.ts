// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { describe, expect, it } from "vitest";
import { buildExtraDemoRows, EXTRA_DEMO_VERSION } from "./src/demo-data";
import { isValidGstin } from "./src/domain";

type DemoRow = ReturnType<typeof buildExtraDemoRows>[number];

const month = "2026-11";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function rowsFor(clientId = "client-a", periodId = "period-a"): DemoRow[] {
  return buildExtraDemoRows(clientId, periodId, month);
}

function expectDateInMonth(value: unknown): void {
  expect(typeof value).toBe("string");
  const date = new Date(`${String(value)}T00:00:00Z`);
  expect(Number.isNaN(date.getTime())).toBe(false);
  expect(date.getUTCFullYear()).toBe(2026);
  expect(date.getUTCMonth()).toBe(10);
}

describe("buildExtraDemoRows", () => {
  it("returns the requested reconciled mix and safe fixture payloads", () => {
    const rows = rowsFor();
    const reconRows = rows.filter((row) => row.kind === "recon");
    const bankRows = rows.filter((row) => row.kind === "bank");
    const visibleReconRows = reconRows.filter((row) => row.payload.status !== "paired_source");
    const statusCounts = Object.fromEntries(
      ["exact", "with_differences", "books_only", "gstr2b_only", "duplicate"].map((status) => [
        status,
        visibleReconRows.filter((row) => row.payload.status === status).length,
      ]),
    );

    expect(rows).toHaveLength(30);
    expect(reconRows).toHaveLength(18);
    expect(bankRows).toHaveLength(12);
    expect(visibleReconRows).toHaveLength(12);
    expect(reconRows.filter((row) => row.payload.status === "paired_source")).toHaveLength(6);
    expect(statusCounts).toEqual({
      exact: 4,
      with_differences: 2,
      books_only: 2,
      gstr2b_only: 2,
      duplicate: 2,
    });

    expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length);
    for (const row of rows) {
      expect(row.id).toMatch(UUID_PATTERN);
      expect(row.payload.id).toBe(row.id);
      expect(row.payload.fixtureVersion).toBe(EXTRA_DEMO_VERSION);
      expectDateInMonth(row.payload.date);

      for (const [key, value] of Object.entries(row.payload)) {
        if (key.endsWith("Paise")) {
          expect(typeof value).toBe("number");
          expect(Number.isSafeInteger(value)).toBe(true);
          expect(value).toBeGreaterThanOrEqual(0);
        }
      }
    }

    for (const row of reconRows) {
      expect(typeof row.payload.gstin).toBe("string");
      expect(isValidGstin(String(row.payload.gstin))).toBe(true);
    }

    const pairedRows = reconRows.filter((row) => row.payload.status === "paired_source");
    expect(pairedRows.every((row) => typeof row.payload.pairedSourceId === "string")).toBe(true);

    expect(new Set(bankRows.map((row) => row.payload.status))).toEqual(
      new Set(["categorised", "unexplained"]),
    );
    expect(bankRows.some((row) => Number(row.payload.debitPaise) > 0)).toBe(true);
    expect(bankRows.some((row) => Number(row.payload.creditPaise) > 0)).toBe(true);
  });

  it("is deterministic for the same input and scopes IDs to client and period", () => {
    const first = rowsFor("client-a", "period-a");
    const second = rowsFor("client-a", "period-a");
    const otherClient = rowsFor("client-b", "period-a");
    const otherPeriod = rowsFor("client-a", "period-b");

    expect(second).toEqual(first);

    const scopedRows = [first, otherClient, otherPeriod];
    const allIds = scopedRows.flatMap((rows) => rows.map((row) => row.id));
    expect(new Set(allIds).size).toBe(allIds.length);
    expect(otherClient.map((row) => row.id)).not.toEqual(first.map((row) => row.id));
    expect(otherPeriod.map((row) => row.id)).not.toEqual(first.map((row) => row.id));
  });
});
