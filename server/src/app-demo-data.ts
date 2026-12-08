// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { createHash } from "node:crypto";
import { buildExtraDemoRows, type ExtraDemoRow } from "./demo-data";
import { gstinChecksum, normalizeInvoiceNumber } from "./domain";
import { applyBankRules, reconcileRows, type BankRule } from "./recon";

export const APP_DEMO_VERSION = "app-demo-v1";
export const DEMO_ORG_IDS = [
  "00000000-0000-4000-8000-000000000001",
  "00000000-0000-4000-8000-000000000002",
];
export type AppDemoRow = Omit<ExtraDemoRow, "kind"> & {
  kind: "recon" | "bank" | "sales";
};
export const demoId = (scope: string): string => {
  const h = createHash("sha256")
    .update(`${APP_DEMO_VERSION}:${scope}`)
    .digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const paiseTax = (value: number, percent: number) =>
  Number((BigInt(value) * BigInt(percent)) / 100n);
const gstin = (index: number) => {
  const prefix = `29ZZDEF${String(index + 501).padStart(4, "0")}A1Z`;
  return prefix + gstinChecksum(prefix);
};

/** Additional firm rules are examples, not a fabricated history of rule executions. */
export const additionalDemoRules: Array<
  [string, string, "debit" | "credit" | "any"]
> = [
  ["JIO", "Telephone", "debit"],
  ["BSNL", "Telephone", "debit"],
  ["MESCOM", "Electricity", "debit"],
  ["CESC", "Electricity", "debit"],
  ["WATER BOARD", "Utilities", "debit"],
  ["ZOHO", "Software subscriptions", "debit"],
  ["TALLY", "Software subscriptions", "debit"],
  ["OFFICE SUPPLIES", "Office expenses", "debit"],
  ["COURIER", "Courier charges", "debit"],
  ["TRANSPORT", "Freight", "debit"],
  ["PACKAGING", "Packing materials", "debit"],
  ["STATIONERY", "Printing & stationery", "debit"],
  ["REPAIRS", "Repairs & maintenance", "debit"],
  ["PROFESSIONAL FEE", "Professional fees", "debit"],
  ["AUDIT FEE", "Audit fees", "debit"],
  ["INTEREST CREDIT", "Interest income", "credit"],
  ["CUSTOMER RECEIPT", "Sales receipt", "credit"],
  ["REFUND", "Refunds received", "credit"],
  ["CASH DEPOSIT", "Cash transfer", "credit"],
  ["SUPPLIER PAYMENT", "Supplier payment", "debit"],
  ["ADVANCE TAX", "Advance tax", "debit"],
  ["PF CONTRIBUTION", "Provident fund", "debit"],
  ["ESI CONTRIBUTION", "ESI payable", "debit"],
  ["INTERNET", "Telephone", "debit"],
  ["COFFEE", "Staff welfare", "debit"],
  ["HOTEL", "Travel", "debit"],
  ["PARKING", "Travel", "debit"],
  ["SECURITY SERVICE", "Security expenses", "debit"],
];

export function buildAppDemoRows(
  clientId: string,
  periodId: string,
  month: string,
  rules: BankRule[] = []
): AppDemoRow[] {
  const rows: AppDemoRow[] = buildExtraDemoRows(clientId, periodId, month);
  const add = (
    kind: AppDemoRow["kind"],
    key: string,
    payload: Record<string, unknown>
  ) => {
    const id = demoId(`${clientId}:${periodId}:${kind}:${key}`);
    rows.push({
      id,
      kind,
      payload: {
        ...payload,
        id,
        fixtureVersion: APP_DEMO_VERSION,
        isDemo: true,
      },
    });
  };
  // Twenty additional actual source pairs; matching labels come from the deterministic engine.
  for (let i = 0; i < 20; i++) {
    const taxable = 200_000 + i * 25_000;
    const invoiceNo = `DEMO-APP-${month.replace("-", "")}-${String(i + 1).padStart(3, "0")}`;
    const common = {
      supplier:
        [
          "Demo Udupi Staff Meals",
          "Demo Nandi Car Repairs",
          "Demo Heritage Club",
        ][i] ?? `Demo Karnataka Supplier ${i + 1}`,
      gstin: gstin(i),
      invoiceNo,
      invoiceNorm: normalizeInvoiceNumber(invoiceNo),
      date: `${month}-${String(2 + i).padStart(2, "0")}`,
      booksPaise: taxable,
      gstr2bPaise: taxable,
      taxPaise: paiseTax(taxable, 18),
      decided: false,
    };
    add("recon", `purchase-${i}`, {
      ...common,
      sourceKind: "purchases",
      status: "books_only",
    });
    add("recon", `statement-${i}`, {
      ...common,
      sourceKind: "gstr2b",
      status: "gstr2b_only",
    });
  }
  const matched = reconcileRows(
    rows.filter(r => r.kind === "recon"),
    { amountTolerancePaise: 100, percentTolerance: 0.1, dateWindowDays: 45 }
  );
  const updates = new Map(matched.updates.map(r => [r.id, r.payload]));
  for (const row of rows)
    if (updates.has(row.id)) row.payload = updates.get(row.id)!;

  // 42 rule-covered and six unexplained additions; together with the earlier twelve: 60 transactions, 85% covered.
  const patterns = [
    "JIO",
    "MESCOM",
    "ZOHO",
    "COURIER",
    "STATIONERY",
    "PROFESSIONAL FEE",
    "CUSTOMER RECEIPT",
  ];
  const newBank: AppDemoRow[] = [];
  for (let i = 0; i < 48; i++) {
    const party =
      i < 42
        ? patterns[i % patterns.length]!
        : `Demo reference required ${i - 41}`;
    const credit = party === "CUSTOMER RECEIPT" || i === 46;
    add("bank", `expanded-${i}`, {
      date: `${month}-${String(1 + (i % 27)).padStart(2, "0")}`,
      narration: `DEMO/${credit ? "CREDIT" : "DEBIT"}/${party}/${i + 1}`,
      counterparty: party,
      debitPaise: credit ? 0 : 50_000 + i * 12_500,
      creditPaise: credit ? 300_000 + i * 10_000 : 0,
      ledger: "",
      status: "unexplained",
    });
    newBank.push(rows[rows.length - 1]!);
  }
  const categorized = applyBankRules(newBank, rules);
  const bankUpdates = new Map(categorized.updates.map(r => [r.id, r.payload]));
  for (const row of newBank)
    row.payload = bankUpdates.get(row.id) ?? row.payload;

  for (let i = 0; i < 30; i++) {
    const supplyType =
      i < 18
        ? "taxable"
        : i < 24
          ? "zero_rated"
          : i < 27
            ? "nil_exempt"
            : "non_gst";
    const taxablePaise = 150_000 + i * 50_000;
    const interstate = i % 3 === 0;
    const taxed = supplyType === "taxable";
    add("sales", `invoice-${i}`, {
      invoiceNo: `DEMO-SALES-${month.replace("-", "")}-${String(i + 1).padStart(3, "0")}`,
      date: `${month}-${String(1 + (i % 27)).padStart(2, "0")}`,
      customer: `Demo Retail Customer ${i + 1}`,
      gstin: i % 2 ? "" : gstin(i + 30),
      supplyType,
      placeOfSupply: interstate ? "27" : "29",
      taxablePaise,
      igstPaise: taxed && interstate ? paiseTax(taxablePaise, 18) : 0,
      cgstPaise: taxed && !interstate ? paiseTax(taxablePaise, 9) : 0,
      sgstPaise: taxed && !interstate ? paiseTax(taxablePaise, 9) : 0,
      cessPaise: 0,
    });
  }
  return rows;
}

const money = (paise: unknown): string => {
  const n = BigInt(Number(paise ?? 0));
  return `${n / 100n}.${(n % 100n).toString().padStart(2, "0")}`;
};
const csv = (rows: unknown[][]): Buffer =>
  Buffer.from(
    rows
      .map(row =>
        row
          .map(value => `"${String(value ?? "").replaceAll('"', '""')}"`)
          .join(",")
      )
      .join("\r\n") + "\r\n",
    "utf8"
  );

/** Real downloadable bytes, explicitly seeded as uploaded examples rather than fabricated pipeline runs. */
export function buildDemoDocuments(rows: AppDemoRow[], month: string) {
  const bank = rows.filter(r => r.kind === "bank");
  const purchases = rows.filter(
    r => r.kind === "recon" && r.payload.sourceKind === "purchases"
  );
  const statement = rows.filter(
    r => r.kind === "recon" && r.payload.sourceKind === "gstr2b"
  );
  const sales = rows.filter(r => r.kind === "sales");
  const reconFile = (source: AppDemoRow[]) =>
    csv([
      [
        "supplier_name",
        "supplier_gstin",
        "invoice_no",
        "invoice_date",
        "taxable_value",
        "tax_amount",
      ],
      ...source.map(({ payload: p }) => [
        p.supplier,
        p.gstin,
        p.invoiceNo,
        p.date,
        money(p.sourceKind === "purchases" ? p.booksPaise : p.gstr2bPaise),
        money(p.taxPaise),
      ]),
    ]);
  return [
    {
      kind: "bank",
      filename: `DEMO-bank-${month}.csv`,
      count: bank.length,
      bytes: csv([
        ["date", "narration", "counterparty", "debit", "credit"],
        ...bank.map(({ payload: p }) => [
          p.date,
          p.narration,
          p.counterparty,
          money(p.debitPaise),
          money(p.creditPaise),
        ]),
      ]),
    },
    {
      kind: "purchases",
      filename: `DEMO-purchases-${month}.csv`,
      count: purchases.length,
      bytes: reconFile(purchases),
    },
    {
      kind: "gstr2b",
      filename: `DEMO-gstr2b-${month}.csv`,
      count: statement.length,
      bytes: reconFile(statement),
    },
    {
      kind: "sales",
      filename: `DEMO-sales-${month}.csv`,
      count: sales.length,
      bytes: csv([
        [
          "invoice_no",
          "invoice_date",
          "customer_gstin",
          "supply_type",
          "taxable_value",
          "igst",
          "cgst",
          "sgst",
          "cess",
        ],
        ...sales.map(({ payload: p }) => [
          p.invoiceNo,
          p.date,
          p.gstin,
          p.supplyType,
          money(p.taxablePaise),
          money(p.igstPaise),
          money(p.cgstPaise),
          money(p.sgstPaise),
          money(p.cessPaise),
        ]),
      ]),
    },
  ];
}

export function buildDemoExceptions(rows: AppDemoRow[]) {
  const find = (test: (row: AppDemoRow) => boolean) => {
    const row = rows.find(test);
    if (!row) throw new Error("Missing demo source reference");
    return row;
  };
  const books = find(
    r => r.kind === "recon" && r.payload.status === "books_only"
  );
  const statement = find(
    r => r.kind === "recon" && r.payload.status === "gstr2b_only"
  );
  const difference = find(
    r => r.kind === "recon" && r.payload.status === "with_differences"
  );
  const duplicate = find(
    r => r.kind === "recon" && r.payload.status === "duplicate"
  );
  const bank = find(
    r => r.kind === "bank" && r.payload.status === "unexplained"
  );
  const blocked = find(
    r =>
      r.kind === "recon" &&
      r.payload.sourceKind === "purchases" &&
      String(r.payload.supplier).includes("Car Repairs")
  );
  const missing = find(r => r.kind === "sales");
  return [
    {
      key: "books-only",
      source: books,
      kind: "books_only",
      title: "Purchase invoice is absent from GSTR-2B",
      status: "open",
    },
    {
      key: "statement-only",
      source: statement,
      kind: "gstr2b_only",
      title: "GSTR-2B invoice needs a purchase entry",
      status: "open",
    },
    {
      key: "difference",
      source: difference,
      kind: "amount_difference",
      title: "Invoice taxable values differ between books and 2B",
      status: "waiting_client",
    },
    {
      key: "duplicate",
      source: duplicate,
      kind: "duplicate",
      title: "Repeated purchase invoice needs review",
      status: "open",
    },
    {
      key: "bank",
      source: bank,
      kind: "unexplained_bank",
      title: "Unexplained payment needs a voucher",
      status: "query_sent",
    },
    {
      key: "blocked-credit",
      source: blocked,
      kind: "blocked_credit_review",
      title: "Car-repair credit requires professional eligibility review",
      status: "open",
    },
    {
      key: "resolved-example",
      source: missing,
      kind: "missing_document",
      title: "Illustrative resolved supporting-document request",
      status: "resolved",
    },
    {
      key: "risk-example",
      source: duplicate,
      kind: "duplicate",
      title: "Illustrative accepted-risk review scenario",
      status: "accepted_risk",
    },
  ];
}

export const demoMessages = {
  en: {
    subject: "[Demo] Supporting invoice needed",
    body: "Please share the invoice or payment voucher for the sample item below. This is a simulated monthly-close request; do not send real financial information.",
    answer:
      "Demo reply: the sample invoice is available for the firm to review. No real documents or tax filing are involved.",
  },
  kn: {
    subject: "[Demo] ಖರೀದಿ ಬಿಲ್ ಅಗತ್ಯವಿದೆ",
    body: "ದಯವಿಟ್ಟು ಕೆಳಗಿನ ಮಾದರಿ ವ್ಯವಹಾರಕ್ಕೆ ಸಂಬಂಧಿಸಿದ ಬಿಲ್ ಅಥವಾ ಪಾವತಿ ವಿವರವನ್ನು ಹಂಚಿಕೊಳ್ಳಿ. ಇದು ಡೆಮೊ ವಿನಂತಿ; ನಿಜವಾದ ಹಣಕಾಸು ಮಾಹಿತಿಯನ್ನು ಕಳುಹಿಸಬೇಡಿ.",
    answer:
      "ಡೆಮೊ ಉತ್ತರ: ಮಾದರಿ ಬಿಲ್ ಪರಿಶೀಲನೆಗೆ ಲಭ್ಯವಿದೆ. ಇದು ನಿಜವಾದ ತೆರಿಗೆ ಸಲ್ಲಿಕೆ ಅಲ್ಲ.",
  },
  hi: {
    subject: "[Demo] नमूना बिल की आवश्यकता है",
    body: "कृपया नीचे दिए गए नमूना लेन-देन का बिल या भुगतान विवरण साझा करें। यह केवल डेमो अनुरोध है; वास्तविक वित्तीय जानकारी न भेजें।",
    answer:
      "डेमो उत्तर: नमूना बिल समीक्षा के लिए उपलब्ध है। इसमें वास्तविक कर रिटर्न दाखिल नहीं किया गया है।",
  },
};
