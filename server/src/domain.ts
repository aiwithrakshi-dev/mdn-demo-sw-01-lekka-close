// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import type { Client, Firm, User } from "../../shared/lekka";

const GST_VALUES = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export function gstinChecksum(prefix14: string): string {
  const source = prefix14.toUpperCase();
  if (!/^[0-9A-Z]{14}$/.test(source)) throw new Error("GSTIN prefix must contain 14 alphanumeric characters");
  let sum = 0;
  let factor = 1;
  for (let i = source.length - 1; i >= 0; i--) {
    const product = GST_VALUES.indexOf(source[i]!) * factor;
    sum += Math.floor(product / 36) + product % 36;
    factor = factor === 1 ? 2 : 1;
  }
  return GST_VALUES[(36 - sum % 36) % 36]!;
}
export function isValidGstin(value: string): boolean {
  const gstin = value.trim().toUpperCase();
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(gstin) && gstin[14] === gstinChecksum(gstin.slice(0, 14));
}
export function normalizeInvoiceNumber(value: string): string {
  let normalized = value.toUpperCase().replace(/\s+/g, "").replace(/[\/\-.]/g, "");
  normalized = normalized.replace(/^(INV|BILL|TI)/, "");
  normalized = normalized.replace(/(?:202[0-9]2[0-9]|2[0-9]2[0-9])/, "");
  return normalized.replace(/^0+/, "") || "0";
}
export function validPeriod(value: string): boolean { return /^\d{4}-(0[1-9]|1[0-2])$/.test(value); }
export function normalizeEmail(value: string): string { return value.trim().toLowerCase(); }
export function json<T>(value: unknown, fallback: T): T {
  if (typeof value === "string") { try { return JSON.parse(value) as T; } catch { return fallback; } }
  return (value ?? fallback) as T;
}
export function viewUser(row: any): User { return { id: row.id, email: row.email, name: row.name, role: row.role, orgId: row.org_id ?? row.orgId, ...(row.client_id || row.clientId ? { clientId: row.client_id ?? row.clientId } : {}) }; }
export function viewFirm(row: any): Firm { return { id: row.id, name: row.name, city: row.city, isDemo: Boolean(row.is_demo ?? row.isDemo) }; }
export function viewClient(row: any): Client {
  return { id: row.id, orgId: row.org_id, name: row.trade_name, legalName: row.legal_name, gstin: row.gstin, industry: row.industry, frequency: row.frequency === "QRMP" ? "QRMP" : "Monthly", owner: row.owner, ownerInitials: row.owner.split(/\s+/).map((s:string) => s[0] ?? "").join("").slice(0,2).toUpperCase(), status: row.period_status ?? "not_started", exceptions: Number(row.exception_count ?? 0), itcAtRiskPaise: Number(row.itc_risk ?? 0), dueDate: row.due_date ?? "", language: row.language, email: row.email, phone: row.phone, software: row.software };
}
