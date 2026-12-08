// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { randomBytes, createHash } from "node:crypto";
import { query, run } from "../server/src/db";
import {
  APP_DEMO_VERSION,
  DEMO_ORG_IDS,
  additionalDemoRules,
  buildAppDemoRows,
  buildDemoDocuments,
  buildDemoExceptions,
  demoId,
  demoMessages,
} from "../server/src/app-demo-data";
import { EXTRA_DEMO_VERSION } from "../server/src/demo-data";
import type { BankRule } from "../server/src/recon";

const now = new Date();
const months = [-1, 0].map(offset =>
  new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1))
    .toISOString()
    .slice(0, 7)
);
const tables = [
  "lc_rows",
  "lc_documents",
  "lc_exceptions",
  "lc_queries",
  "lc_rules",
  "lc_activity",
  "lc_outbox",
] as const;
const existingIds = new Map<string, Set<string>>();
const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const counts = async () => {
  const result: Record<string, unknown> = {};
  for (const table of tables)
    result[table] = await query(
      `SELECT org_id,COUNT(*) total FROM ${table} WHERE org_id IN (?,?) GROUP BY org_id ORDER BY org_id`,
      DEMO_ORG_IDS
    );
  return result;
};

/** Only known tables/columns are supplied by this source file, never from user input. */
async function insertForPeriod(
  table: string,
  columns: string[],
  values: unknown[],
  period: any
) {
  if (columns[0] === "id" && existingIds.get(table)?.has(String(values[0])))
    return;
  await run(
    `INSERT IGNORE INTO ${table}(${columns.join(",")},org_id,client_id,period_id)
    SELECT ${values.map(() => "?").join(",")},p.org_id,p.client_id,p.id
    FROM lc_periods p JOIN lc_organizations o ON o.id=p.org_id
    JOIN lc_clients c ON c.id=p.client_id AND c.org_id=p.org_id
    WHERE p.id=? AND p.org_id IN (?,?) AND o.is_demo=true AND c.status='active'
      AND p.status NOT IN ('ready_to_file','filed')`,
    [...values, period.id, ...DEMO_ORG_IDS]
  );
}
async function insertForOrg(
  table: string,
  columns: string[],
  values: unknown[],
  orgId: string
) {
  if (columns[0] === "id" && existingIds.get(table)?.has(String(values[0])))
    return;
  await run(
    `INSERT IGNORE INTO ${table}(${columns.join(",")},org_id)
    SELECT ${values.map(() => "?").join(",")},o.id FROM lc_organizations o
    WHERE o.id=? AND o.id IN (?,?) AND o.is_demo=true`,
    [...values, orgId, ...DEMO_ORG_IDS]
  );
}

async function main() {
  const before = await counts();
  for (const table of tables)
    existingIds.set(
      table,
      new Set(
        (
          await query(
            `SELECT id FROM ${table} WHERE org_id IN (?,?)`,
            DEMO_ORG_IDS
          )
        ).map(r => String(r.id))
      )
    );
  const periods = await query(
    `SELECT p.*,c.trade_name,c.email,c.owner,c.language FROM lc_periods p
    JOIN lc_clients c ON c.id=p.client_id AND c.org_id=p.org_id JOIN lc_organizations o ON o.id=p.org_id
    WHERE p.org_id IN (?,?) AND o.is_demo=true AND c.status='active' AND p.yyyymm IN (?,?)
      AND p.status NOT IN ('ready_to_file','filed') ORDER BY p.org_id,c.trade_name,p.yyyymm`,
    [...DEMO_ORG_IDS, ...months]
  );
  const lockedBefore = await query(
    `SELECT id,status,checklist_json,prepared_by,reviewed_by,arn,updated_at FROM lc_periods
    WHERE org_id IN (?,?) AND status IN ('ready_to_file','filed') ORDER BY id`,
    DEMO_ORG_IDS
  );
  const lockedDigest = sha(JSON.stringify(lockedBefore));
  const rulesByOrg = new Map<string, BankRule[]>();
  for (const orgId of DEMO_ORG_IDS) {
    for (const [pattern, ledger, direction] of additionalDemoRules) {
      // Do not duplicate or overwrite a human-created equivalent pattern.
      const existing = await query(
        "SELECT id FROM lc_rules WHERE org_id=? AND client_id IS NULL AND pattern=? LIMIT 1",
        [orgId, pattern]
      );
      if (!existing.length)
        await insertForOrg(
          "lc_rules",
          [
            "id",
            "client_id",
            "pattern",
            "ledger",
            "direction",
            "hits",
            "enabled",
          ],
          [
            demoId(`${orgId}:rule:${pattern}`),
            null,
            pattern,
            ledger,
            direction,
            0,
            true,
          ],
          orgId
        );
    }
    rulesByOrg.set(
      orgId,
      (
        await query(
          "SELECT id,pattern,ledger,direction,enabled FROM lc_rules WHERE org_id=? AND client_id IS NULL ORDER BY LENGTH(pattern) DESC,pattern,id",
          [orgId]
        )
      ).map(r => ({
        ...r,
        pattern: r.pattern,
        ledger: r.ledger,
        enabled: Boolean(r.enabled),
      }))
    );
  }
  let processed = 0;
  for (const period of periods) {
    const rows = buildAppDemoRows(
      period.client_id,
      period.id,
      period.yyyymm,
      rulesByOrg.get(period.org_id)
    );
    const missingRows = rows.filter(
      row => !existingIds.get("lc_rows")!.has(row.id)
    );
    if (missingRows.length) {
      const source = missingRows
        .map(() => "SELECT ? AS id,? AS kind,? AS payload")
        .join(" UNION ALL ");
      await run(
        `INSERT IGNORE INTO lc_rows(id,org_id,client_id,period_id,kind,payload)
      SELECT f.id,p.org_id,p.client_id,p.id,f.kind,f.payload FROM lc_periods p JOIN lc_organizations o ON o.id=p.org_id
      JOIN (${source}) f ON 1=1 WHERE p.id=? AND p.org_id IN (?,?) AND o.is_demo=true
      AND p.status NOT IN ('ready_to_file','filed')`,
        [
          ...missingRows.flatMap(r => [
            r.id,
            r.kind,
            JSON.stringify(r.payload),
          ]),
          period.id,
          ...DEMO_ORG_IDS,
        ]
      );
    }
    for (const document of buildDemoDocuments(rows, period.yyyymm)) {
      await insertForPeriod(
        "lc_documents",
        [
          "id",
          "filename",
          "kind",
          "rows_count",
          "status",
          "mime",
          "storage_key",
          "content_blob",
          "summary_json",
        ],
        [
          demoId(`${period.id}:document:${document.kind}`),
          document.filename,
          document.kind,
          document.count,
          "uploaded",
          "text/csv",
          null,
          document.bytes,
          JSON.stringify({
            fixtureVersion: APP_DEMO_VERSION,
            isDemo: true,
            origin: "Seeded sample file; not an import-pipeline execution",
            sourceRowIds: rows
              .filter(
                r =>
                  r.kind === document.kind ||
                  r.payload.sourceKind === document.kind
              )
              .map(r => r.id),
          }),
        ],
        period
      );
    }
    const examples = buildDemoExceptions(rows);
    for (const item of examples) {
      const p = item.source.payload;
      const amount = Number(
        item.kind === "unexplained_bank"
          ? p.debitPaise || p.creditPaise
          : (p.taxPaise ?? 0)
      );
      await insertForPeriod(
        "lc_exceptions",
        [
          "id",
          "kind",
          "title",
          "amount_paise",
          "status",
          "owner",
          "invoice_no",
          "note",
          "refs_json",
        ],
        [
          demoId(`${period.id}:exception:${item.key}`),
          item.kind,
          `[Demo] ${item.title}`,
          amount,
          item.status,
          period.owner,
          p.invoiceNo ?? "",
          `Seeded ${item.status} example only. No person has reviewed, approved or filed this sample. Draft for professional review.`,
          JSON.stringify([item.source.id]),
        ],
        period
      );
    }
    for (let i = 0; i < 2; i++) {
      const language =
        i === 0 && ["en", "kn", "hi"].includes(period.language)
          ? (period.language as "en" | "kn" | "hi")
          : (["en", "kn", "hi"] as const)[
              parseInt(period.client_id.slice(-2), 16) % 3
            ]!;
      const message = demoMessages[language];
      const id = demoId(`${period.id}:query:${i}`);
      const status =
        i === 0
          ? "sent"
          : parseInt(period.client_id.slice(-2), 16) % 2
            ? "answered"
            : "closed";
      const source = examples[i === 0 ? 4 : 2]!;
      const existing = existingIds.get("lc_queries")!.has(id);
      if (!existing) {
        const raw = randomBytes(32).toString("base64url");
        const body = `${message.body}\n[Demo] ${source.source.payload.invoiceNo ?? source.source.payload.narration}\n${period.trade_name} · ${period.yyyymm}`;
        await insertForPeriod(
          "lc_queries",
          [
            "id",
            "subject",
            "body",
            "channel",
            "language",
            "status",
            "token_hash",
            "expires_at",
            "answer",
            "exception_ids_json",
            "reminders_sent",
          ],
          [
            id,
            message.subject,
            body,
            i ? "email" : "whatsapp",
            language,
            status,
            sha(raw),
            new Date(now.getTime() + 30 * 86400_000),
            status === "sent" ? null : message.answer,
            JSON.stringify([demoId(`${period.id}:exception:${source.key}`)]),
            0,
          ],
          period
        );
        // Plain response link belongs only in the simulated delivery record, matching the application's adapter.
        const inserted = await query("SELECT id FROM lc_queries WHERE id=?", [
          id,
        ]);
        if (inserted.length)
          await insertForOrg(
            "lc_outbox",
            ["id", "recipient", "channel", "body", "status"],
            [
              demoId(`${id}:outbox`),
              period.email,
              i ? "email" : "whatsapp",
              `[Seeded demo message — not delivered]\n${body}\n/q/${raw}`,
              "simulated",
            ],
            period.org_id
          );
      }
    }
    await insertForOrg(
      "lc_activity",
      ["id", "actor", "action", "client_name", "type"],
      [
        demoId(`${period.id}:activity`),
        "Demo data loader",
        `Added illustrative sample records for ${period.yyyymm}; no review, import job or filing was performed`,
        period.trade_name,
        "demo_seed",
      ],
      period.org_id
    );
    processed++;
    if (processed % 10 === 0)
      console.log(
        `Prepared ${processed}/${periods.length} unlocked demo client periods`
      );
  }
  for (const orgId of DEMO_ORG_IDS) {
    for (const name of [
      "Monthly-close preparation example",
      "Client reminder example",
      "Import-validation example",
    ]) {
      await insertForOrg(
        "lc_activity",
        ["id", "actor", "action", "client_name", "type"],
        [
          demoId(`${orgId}:job:${name}`),
          "Demo fixture",
          `[Simulated — not executed] ${name}`,
          "",
          "demo_job",
        ],
        orgId
      );
    }
  }
  const after = await counts();
  const lockedAfter = await query(
    `SELECT id,status,checklist_json,prepared_by,reviewed_by,arn,updated_at FROM lc_periods
    WHERE org_id IN (?,?) AND status IN ('ready_to_file','filed') ORDER BY id`,
    DEMO_ORG_IDS
  );
  if (sha(JSON.stringify(lockedAfter)) !== lockedDigest)
    throw new Error(
      "Locked-period snapshot changed; inspect before continuing"
    );
  const lockedRows = await query(
    `SELECT COUNT(*) n FROM lc_rows r JOIN lc_periods p ON p.id=r.period_id
    WHERE r.org_id IN (?,?) AND p.status IN ('ready_to_file','filed')
    AND JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.fixtureVersion')) IN (?,?)`,
    [...DEMO_ORG_IDS, APP_DEMO_VERSION, EXTRA_DEMO_VERSION]
  );
  if (Number(lockedRows[0]?.n) !== 0)
    throw new Error("Expanded fixture rows found in a locked period");
  const added: Record<string, number> = {};
  for (const table of tables) {
    const total = (rows: any) =>
      rows.reduce((sum: number, r: any) => sum + Number(r.total), 0);
    added[table] = total(after[table]) - total(before[table]);
  }
  console.log(
    JSON.stringify(
      {
        version: APP_DEMO_VERSION,
        months,
        eligibleClientPeriods: periods.length,
        added,
        before,
        after,
        lockedPeriodsUnchanged: lockedBefore.length,
        expandedRowsInLockedPeriods: Number(lockedRows[0]?.n),
        fixturePerPeriod: {
          rawReconSources: 58,
          visibleInvoices: 32,
          bank: 60,
          sales: 30,
          documents: 4,
          exceptions: 8,
          queries: 2,
        },
        mode: "additive known-demo-firm inserts only; no deletes, updates, password changes, real sends, financial approvals or job execution",
      },
      null,
      2
    )
  );
}
main()
  .then(() => process.exit(0))
  .catch(error => {
    console.error(
      "App-wide demo seed did not fully complete:",
      error instanceof Error ? error.message : "Unknown error"
    );
    process.exit(1);
  });
