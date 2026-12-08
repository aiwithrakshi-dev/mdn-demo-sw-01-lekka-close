// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { query, run } from '../server/src/db';
import { buildExtraDemoRows, EXTRA_DEMO_VERSION } from '../server/src/demo-data';

const demoOrgs = ['00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002'];
const now = new Date();
const priorMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
const month = priorMonth.toISOString().slice(0, 7);

async function main() {
  const periods = await query(`SELECT p.id,p.org_id,p.client_id,p.yyyymm,c.trade_name
    FROM lc_periods p JOIN lc_clients c ON c.id=p.client_id AND c.org_id=p.org_id
    JOIN lc_organizations o ON o.id=p.org_id
    WHERE o.is_demo=true AND p.org_id IN (?,?) AND c.status='active'
      AND p.yyyymm=? AND p.status NOT IN ('ready_to_file','filed')
    ORDER BY p.org_id,c.trade_name`, [...demoOrgs, month]);
  const count = async () => query(`SELECT r.org_id,r.kind,COUNT(*) AS total
    FROM lc_rows r WHERE r.org_id IN (?,?) AND JSON_UNQUOTE(JSON_EXTRACT(r.payload,'$.fixtureVersion'))=?
    GROUP BY r.org_id,r.kind ORDER BY r.org_id,r.kind`, [...demoOrgs, EXTRA_DEMO_VERSION]);
  const before = await count();
  for (const period of periods) {
    const rows = buildExtraDemoRows(period.client_id, period.id, period.yyyymm);
    // SELECT rechecks the lock/demo scope at insertion time; deterministic primary keys
    // plus INSERT IGNORE make retries additive and preserve previous human decisions.
    const source = rows.map(() => 'SELECT ? AS id,? AS kind,? AS payload').join(' UNION ALL ');
    const values = rows.flatMap(row => [row.id, row.kind, JSON.stringify(row.payload)]);
    await run(`INSERT IGNORE INTO lc_rows(id,org_id,client_id,period_id,kind,payload)
      SELECT fixture.id,p.org_id,p.client_id,p.id,fixture.kind,fixture.payload
      FROM lc_periods p JOIN lc_organizations o ON o.id=p.org_id
      JOIN (${source}) fixture ON 1=1
      WHERE p.id=? AND p.org_id=? AND o.is_demo=true AND p.status NOT IN ('ready_to_file','filed')`,
      [...values, period.id, period.org_id]);
  }
  const after = await count();
  const total = (rows: Array<Record<string, any>>) => rows.reduce((sum, row) => sum + Number(row.total), 0);
  const summary = { month, eligibleClientPeriods: periods.length, addedRows: total(after) - total(before), before, after,
    perClient: { visibleReconciliation: 12, rawReconciliationSources: 18, bankTransactions: 12 },
    mode: 'additive only; no deletes, updates, status transitions or messages' };
  console.log(JSON.stringify(summary, null, 2));
}

main().then(() => process.exit(0)).catch(error => {
  console.error('Extra demo data was not fully added:', error instanceof Error ? error.message : 'Unknown error');
  process.exit(1);
});
