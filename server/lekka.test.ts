// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { describe, expect, it } from "vitest";
import { gstinChecksum, isValidGstin, normalizeInvoiceNumber } from "./src/domain";

describe("Lekka tax identifiers and invoice normalization", () => {
  it("validates GSTIN check digits for fictitious ZZ-series PANs", () => {
    const prefix = "29ZZABC0001A1Z";
    const gstin = prefix + gstinChecksum(prefix);
    expect(gstin).toMatch(/^29ZZ[A-Z]{3}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/);
    expect(isValidGstin(gstin)).toBe(true);
    expect(isValidGstin(gstin.slice(0, 14) + (gstin.endsWith("0") ? "1" : "0"))).toBe(false);
  });
  it("normalizes financial year fragments, prefixes and punctuation", () => {
    expect(normalizeInvoiceNumber("INV/24-25/0042")).toBe("42");
    expect(normalizeInvoiceNumber("bill.2024-25-00042")).toBe("42");
    expect(normalizeInvoiceNumber("TI 000.009/A")).toBe("9A");
  });
});
