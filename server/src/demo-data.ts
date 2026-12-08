// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { createHash } from 'node:crypto';
import { gstinChecksum, normalizeInvoiceNumber } from './domain';
import { reconcileRows } from './recon';

export const EXTRA_DEMO_VERSION = 'extra-demo-v1';
export interface ExtraDemoRow {
  id: string;
  kind: 'recon' | 'bank';
  payload: Record<string, unknown>;
}

function stableId(scope: string): string {
  const h = createHash('sha256').update(scope).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

function supplierGstin(index: number): string {
  const prefix = `29ZZABC${String(index + 101).padStart(4, '0')}A1Z`;
  return prefix + gstinChecksum(prefix);
}

/** Illustrative sample records, not an oracle for the full GST acceptance matrix. */
export function buildExtraDemoRows(clientId: string, periodId: string, month: string): ExtraDemoRow[] {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('Invalid demo period');
  const rows: ExtraDemoRow[] = [];
  const add = (kind: ExtraDemoRow['kind'], key: string, payload: Record<string, unknown>) => {
    const id = stableId(`${EXTRA_DEMO_VERSION}:${clientId}:${periodId}:${kind}:${key}`);
    rows.push({ id, kind, payload: { ...payload, id, fixtureVersion: EXTRA_DEMO_VERSION, isDemo: true } });
  };
  const suppliers = [
    'Malnad Packaging Traders', 'Hemavathi Grain Supplies', 'Siri Office Essentials',
    'Kaveri Paper Distributors', 'Belur Electrical Stores', 'Sharada Wholesale Mart',
    'Nandi Stationery Depot', 'Hasiru Food Ingredients', 'Mysuru Transport Services',
    'Sampige Textile Suppliers', 'Bhadra Industrial Supplies',
  ];
  // Six actual source pairs: four equal values, two amounts outside default tolerance.
  for (let i = 0; i < 6; i++) {
    const booksPaise = 100_000 + i * 50_000;
    const gstr2bPaise = i < 4 ? booksPaise : booksPaise + 100_000;
    const invoiceNo = `DEMO-${month.replace('-', '')}-${String(i + 1).padStart(3, '0')}`;
    const common = {
      supplier: suppliers[i], gstin: supplierGstin(i), invoiceNo,
      invoiceNorm: normalizeInvoiceNumber(invoiceNo), date: `${month}-${String(i + 3).padStart(2, '0')}`,
      booksPaise, gstr2bPaise, taxPaise: booksPaise * 18 / 100, decided: false,
    };
    add('recon', `purchase-${i}`, { ...common, sourceKind: 'purchases', status: 'books_only' });
    add('recon', `statement-${i}`, { ...common, taxPaise: gstr2bPaise * 18 / 100, sourceKind: 'gstr2b', status: 'gstr2b_only' });
  }
  for (let i = 6; i < 10; i++) {
    const sourceKind = i < 8 ? 'purchases' : 'gstr2b';
    const amount = 120_000 + i * 20_000;
    const invoiceNo = `DEMO-${month.replace('-', '')}-${String(i + 1).padStart(3, '0')}`;
    add('recon', `unpaired-${i}`, {
      supplier: suppliers[i], gstin: supplierGstin(i), invoiceNo, invoiceNorm: normalizeInvoiceNumber(invoiceNo),
      date: `${month}-${String(i + 3).padStart(2, '0')}`, sourceKind,
      booksPaise: sourceKind === 'purchases' ? amount : 0,
      gstr2bPaise: sourceKind === 'gstr2b' ? amount : 0,
      taxPaise: amount * 18 / 100, status: sourceKind === 'purchases' ? 'books_only' : 'gstr2b_only', decided: false,
    });
  }
  for (let i = 0; i < 2; i++) {
    const invoiceNo = `DEMO-DUP-${month.replace('-', '')}`;
    add('recon', `duplicate-${i}`, {
      supplier: suppliers[10], gstin: supplierGstin(10), invoiceNo, invoiceNorm: normalizeInvoiceNumber(invoiceNo),
      date: `${month}-16`, sourceKind: 'purchases', booksPaise: 225_000, gstr2bPaise: 0,
      taxPaise: 40_500, status: 'books_only', decided: false,
    });
  }
  const reconciled = reconcileRows(rows, { amountTolerancePaise: 100, percentTolerance: 0.1, dateWindowDays: 45 });
  const updates = new Map(reconciled.updates.map(update => [update.id, update.payload]));
  for (const row of rows) row.payload = updates.get(row.id) ?? row.payload;

  const bank: Array<[string, string, number, number, string]> = [
    ['NEFT/DEMO/CUSTOMER RECEIPT', 'Hemavathi Retail', 0, 875_000, 'Trade receivables'],
    ['UPI/DEMO/SWIGGY/STAFF MEALS', 'SWIGGY', 84_500, 0, 'Meals & staff welfare'],
    ['BESCOM/DEMO/ELECTRICITY', 'BESCOM', 165_000, 0, 'Utilities'],
    ['NEFT/DEMO/OFFICE RENT', 'Siri Properties', 1_250_000, 0, 'Rent'],
    ['SALARY/DEMO/MONTHLY', 'Payroll', 2_100_000, 0, 'Salaries'],
    ['AIRTEL/DEMO/BROADBAND', 'AIRTEL', 129_900, 0, 'Telephone'],
    ['BANK CHARGES/DEMO', 'Bank charges', 35_400, 0, 'Bank charges'],
    ['NEFT/DEMO/CUSTOMER PAYMENT', 'Kaveri Retail', 0, 1_475_000, 'Trade receivables'],
    ['UPI/DEMO/FUEL', 'Nandi Fuel Station', 345_000, 0, 'Vehicle expenses'],
    ['UPI/DEMO/REFERENCE NEEDED', 'Ramesh Stores', 248_000, 0, ''],
    ['IMPS/DEMO/UNIDENTIFIED RECEIPT', 'Unidentified counterparty', 0, 632_000, ''],
    ['NEFT/DEMO/SUPPLIER ADVANCE', 'Belur Suppliers', 545_000, 0, ''],
  ];
  bank.forEach(([narration, counterparty, debitPaise, creditPaise, ledger], i) => {
    add('bank', `transaction-${i}`, {
      date: `${month}-${String(i + 2).padStart(2, '0')}`, narration, counterparty,
      debitPaise, creditPaise, ledger, status: ledger ? 'categorised' : 'unexplained',
    });
  });
  return rows;
}
