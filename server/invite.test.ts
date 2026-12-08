// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import express from 'express';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { installLekkaApi } from './src/api';

const db = vi.hoisted(() => ({
  query: vi.fn(),
  run: vi.fn(),
  storagePutPrivate: vi.fn(),
}));

vi.mock('./src/db', () => ({ query: db.query, run: db.run, migrate: vi.fn(), resetMigrationForTests: vi.fn() }));
vi.mock('./storage', () => ({ storageGetSignedUrl: vi.fn(), storagePutPrivate: db.storagePutPrivate }));
vi.mock('./src/seed', () => ({ seedDemo: vi.fn(), resetDemoFirm: vi.fn() }));

const token = 'invite-token-0123456789-abcdefghijklmnopqrstuvwxyz';
const queryToken = 'public-query-token-0123456789-abcdefghijklmnopqrstuvwxyz';
const orgId = '11111111-1111-4111-8111-111111111111';
const clientId = '22222222-2222-4222-8222-222222222222';
const periodId = '33333333-3333-4333-8333-333333333333';
const exceptionId = '44444444-4444-4444-8444-444444444444';
const userId = '55555555-5555-4555-8555-555555555555';

const state: {
  invite: any;
  accepted: boolean;
  user: any;
  membership: any;
  query: any;
  auth: any;
  client: any;
  period: any;
  settings: any;
  reconRows: any[];
  rules: any[];
  bankRows: any[];
} = { invite: null, accepted: false, user: null, membership: null, query: null, auth: null, client: null, period: null, settings: null, reconRows: [], rules: [], bankRows: [] };

function freshInvite() {
  state.invite = {
    id: '66666666-6666-4666-8666-666666666666', org_id: orgId, email: 'teammate@example.com',
    name: 'Invitee Name', role: 'manager', firm_name: 'Example Accounting', firm_city: 'Mysuru', is_demo: 0,
  };
  state.accepted = false;
}

function buildApp() {
  const app = express();
  installLekkaApi(app);
  return app;
}

beforeEach(() => {
  vi.clearAllMocks();
  freshInvite();
  state.user = null;
  state.membership = null;
  state.query = null;
  state.auth = null;
  state.client = { id: clientId, org_id: orgId, trade_name: 'Client Example', status: 'active', frequency: 'Monthly' };
  state.period = { id: periodId, org_id: orgId, client_id: clientId, yyyymm: '2026-11', status: 'data_received', checklist_json: '[]' };
  state.settings = null;
  state.reconRows = [];
  state.rules = [];
  state.bankRows = [];
  db.query.mockImplementation(async (statement: string, params: any[] = []) => {
    if (statement.includes('FROM lc_invitations i JOIN lc_organizations')) return state.invite && !state.accepted ? [state.invite] : [];
    if (statement.includes('FROM lc_users WHERE email=?')) return state.user ? [state.user] : [];
    if (statement.includes('FROM lc_memberships WHERE user_id=?')) return state.membership ? [state.membership] : [];
    if (statement.includes('FROM lc_sessions s JOIN lc_users')) return state.auth ? [state.auth] : [];
    if (statement.includes('FROM lc_clients WHERE id=? AND org_id=?')) return state.client ? [state.client] : [];
    if (statement.includes('FROM lc_periods WHERE client_id=? AND org_id=? AND yyyymm=?')) return state.period ? [state.period] : [];
    if (statement.includes('FROM lc_settings WHERE org_id=?')) return state.settings ? [state.settings] : [];
    if (statement.includes("FROM lc_rows WHERE period_id=? AND org_id=? AND kind='recon'")) return state.reconRows;
    if (statement.includes("FROM lc_rows r JOIN lc_periods p") && statement.includes("p.status NOT IN ('ready_to_file','filed')")) return state.bankRows;
    if (statement.includes('FROM lc_rules WHERE org_id=? AND enabled=true')) return state.rules;
    if (statement.includes('FROM lc_rules WHERE org_id=? AND enabled=true AND (client_id IS NULL OR client_id=?)')) return state.rules;
    if (statement.includes('FROM lc_queries q JOIN lc_clients')) return state.query ? [state.query] : [];
    if (statement.includes('FROM lc_queries WHERE token_hash=?')) return state.query ? [state.query] : [];
    return [];
  });
  db.run.mockImplementation(async (statement: string, params: any[] = []) => {
    if (statement.includes('UPDATE lc_invitations SET accepted_at=')) state.accepted = true;
    if (statement.includes('UPDATE lc_users SET failed_attempts=') && state.user) {
      state.user.failed_attempts = params[0];
      state.user.locked_until = params[1];
    }
    if (statement.includes('INSERT INTO lc_rules')) state.rules.push({ id: params[0], pattern: params[2], ledger: params[3], direction: params[4], enabled: 1 });
  });
  db.storagePutPrivate.mockResolvedValue({ key: 'private/test-upload.pdf' });
});

describe('public firm invitations', () => {
  it('returns only invitation display fields from a live, unused token', async () => {
    const response = await request(buildApp()).get(`/api/v1/invite/${token}`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ firmName: 'Example Accounting', email: 'teammate@example.com', name: 'Invitee Name', role: 'manager' });
  });

  it('creates the invited user, joins the invited firm, consumes the link, and starts a session', async () => {
    const response = await request(buildApp()).post(`/api/v1/invite/${token}`).set('X-Requested-With', 'LekkaClose').send({ name: 'New Teammate', password: 'Asecure12345' });
    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({ email: 'teammate@example.com', name: 'New Teammate', role: 'manager', orgId });
    expect(response.body.firm).toMatchObject({ id: orgId, name: 'Example Accounting', city: 'Mysuru' });
    expect(response.headers['set-cookie']?.[0]).toContain('lc_session=');
    expect(db.run.mock.calls.some(([sql]) => String(sql).includes('INSERT INTO lc_users'))).toBe(true);
    expect(db.run.mock.calls.some(([sql]) => String(sql).includes('INSERT INTO lc_memberships'))).toBe(true);
    expect(state.accepted).toBe(true);
    expect((await request(buildApp()).get(`/api/v1/invite/${token}`)).status).toBe(404);
  });

  it('requires an existing account password and will not silently attach an account from another firm', async () => {
    state.user = { id: userId, email: 'teammate@example.com', name: 'Existing', password_hash: await bcrypt.hash('CurrentPass123', 4), is_platform_admin: 0 };
    let response = await request(buildApp()).post(`/api/v1/invite/${token}`).set('X-Requested-With', 'LekkaClose').send({ name: 'Existing', password: 'WrongPass123' });
    expect(response.status).toBe(401);
    expect(db.run).not.toHaveBeenCalled();

    state.membership = { org_id: '77777777-7777-4777-8777-777777777777' };
    response = await request(buildApp()).post(`/api/v1/invite/${token}`).set('X-Requested-With', 'LekkaClose').send({ name: 'Existing', password: 'CurrentPass123' });
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('ALREADY_IN_ANOTHER_FIRM');
    expect(db.run).not.toHaveBeenCalled();
  });
});


describe('sign-in lockout boundary', () => {
  it('allows five failed attempts and locks the account on the sixth', async () => {
    state.user = { id: userId, email: 'teammate@example.com', name: 'Invitee', password_hash: await bcrypt.hash('CorrectPass123', 4), failed_attempts: 0, locked_until: null, is_platform_admin: 0 };
    const app = buildApp();
    for (let attempt = 0; attempt < 5; attempt++) {
      const response = await request(app).post('/api/v1/auth/login').set('X-Requested-With', 'LekkaClose')
        .send({ email: 'teammate@example.com', password: 'WrongPass123' });
      expect(response.status).toBe(401);
    }
    expect(state.user.failed_attempts).toBe(5);
    expect(state.user.locked_until).toBeNull();
    const sixth = await request(app).post('/api/v1/auth/login').set('X-Requested-With', 'LekkaClose')
      .send({ email: 'teammate@example.com', password: 'WrongPass123' });
    expect(sixth.status).toBe(401);
    expect(state.user.failed_attempts).toBe(0);
    expect(state.user.locked_until).toBeInstanceOf(Date);
    const seventh = await request(app).post('/api/v1/auth/login').set('X-Requested-With', 'LekkaClose')
      .send({ email: 'teammate@example.com', password: 'WrongPass123' });
    expect(seventh.status).toBe(423);
  });
});

describe('public query uploads', () => {
  beforeEach(() => {
    state.query = {
      id: '88888888-8888-4888-8888-888888888888', org_id: orgId, client_id: clientId, period_id: periodId,
      yyyymm: '2026-11', client_name: 'Client Example', status: 'sent', answer: null,
      exception_ids_json: JSON.stringify([exceptionId]),
    };
  });

  it('stores only a correctly typed file against the query-derived client, firm, and period', async () => {
    const response = await request(buildApp()).post(`/api/v1/q/${queryToken}/upload`).set('X-Requested-With', 'LekkaClose')
      .attach('file', Buffer.from('%PDF-1.7\nprivate evidence'), { filename: 'evidence.pdf', contentType: 'application/pdf' });
    expect(response.status).toBe(201);
    expect(response.body.document).toMatchObject({ filename: 'evidence.pdf', kind: 'client_upload', status: 'received' });
    expect(db.storagePutPrivate).toHaveBeenCalledWith(expect.stringContaining(`${orgId}/${clientId}/2026-11/`), expect.any(Buffer), 'application/pdf');
    const inserts = db.run.mock.calls.find(([sql]) => String(sql).includes('INSERT INTO lc_documents'));
    expect(inserts?.[1]).toEqual(expect.arrayContaining([orgId, clientId, periodId]));
    expect(db.run.mock.calls.some(([sql, params]) => String(sql).includes('UPDATE lc_queries SET status=') && params?.includes(state.query.id))).toBe(true);
    expect(db.run.mock.calls.some(([sql, params]) => String(sql).includes('UPDATE lc_exceptions SET note=') && params?.includes(exceptionId) && params?.includes(periodId))).toBe(true);
  });

  it('rejects an extension/MIME mismatch before persisting or updating any response', async () => {
    const response = await request(buildApp()).post(`/api/v1/q/${queryToken}/upload`).set('X-Requested-With', 'LekkaClose')
      .attach('file', Buffer.from('%PDF-1.7\nnot a csv'), { filename: 'evidence.csv', contentType: 'text/csv' });
    expect(response.status).toBe(415);
    expect(db.run).not.toHaveBeenCalled();
    expect(db.storagePutPrivate).not.toHaveBeenCalled();
  });
});

describe('client portal role boundaries', () => {
  it('denies client accounts staff checklist, reconciliation, bank, status, rules, settings, and query actions', async () => {
    state.auth = { user_id: userId, email: 'client@example.com', name: 'Portal User', is_platform_admin: 0, org_id: orgId, role: 'client', client_id: clientId };
    const app = buildApp();
    const endpoints: Array<[string, string, Record<string, unknown>]> = [
      ['post', `/clients/${clientId}/periods/2026-11/checklist`, { id: 'documents', done: true }],
      ['post', `/clients/${clientId}/periods/2026-11/transition`, { status: 'prepared' }],
      ['post', `/clients/${clientId}/periods/2026-11/reconcile`, {}],
      ['post', `/clients/${clientId}/periods/2026-11/recon/decide`, { ids: [exceptionId], action: 'accept' }],
      ['post', `/clients/${clientId}/periods/2026-11/bank/categorise`, { ids: [exceptionId], ledger: 'Bank' }],
      ['post', '/rules', { pattern: 'UPI', ledger: 'Bank' }],
      ['post', '/settings', {}],
      ['post', `/queries/${exceptionId}/remind`, {}],
      ['post', `/queries/${exceptionId}/close`, {}],
      ['post', `/exceptions/${exceptionId}/resolve`, { note: 'Resolved' }],
    ];
    for (const [method, path, body] of endpoints) {
      const response = await (request(app) as any)[method](`/api/v1${path}`).set('Cookie', 'lc_session=portal-session')
        .set('X-Requested-With', 'LekkaClose').send(body);
      expect(response.status, path).toBe(403);
    }
  });
});

describe('reconciliation and bank-rule API integration', () => {
  beforeEach(() => {
    state.auth = { user_id: userId, email: 'partner@example.com', name: 'Firm Partner', is_platform_admin: 0, org_id: orgId, role: 'partner', client_id: null };
  });

  it('runs the reconciliation engine with firm settings and persists scoped payload updates', async () => {
    state.settings = { settings_json: JSON.stringify({ amountTolerancePaise: 50, percentTolerance: 0.01, dateWindowDays: 5 }) };
    state.reconRows = [
      { id: 'book-row', payload: JSON.stringify({ sourceKind: 'purchases', invoiceNo: 'INV/25-26/0042', supplier: 'Example Supplier', gstin: '29ABCDE1234F1Z5', date: '2026-11-02', booksPaise: 100000, status: 'books_only', decided: false }) },
      { id: 'gstr-row', payload: JSON.stringify({ sourceKind: 'gstr2b', invoiceNo: '42', supplier: 'Example Supplier', gstin: '29ABCDE1234F1Z5', date: '2026-11-02', gstr2bPaise: 100000, status: 'gstr2b_only', decided: false }) },
    ];
    const response = await request(buildApp()).post(`/api/v1/clients/${clientId}/periods/2026-11/reconcile`)
      .set('Cookie', 'lc_session=partner-session').set('X-Requested-With', 'LekkaClose').send({});
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ matched: 1, exceptions: 0 });
    const updates = db.run.mock.calls.filter(([sql]) => String(sql).includes("UPDATE lc_rows SET payload=?") && String(sql).includes("kind='recon'"));
    expect(updates).toHaveLength(2);
    expect(JSON.parse(updates[0]![1]![0])).toMatchObject({ status: 'exact', pairedSourceId: 'gstr-row' });
  });

  it('applies a new bank rule to existing firm rows and uses enabled rules on later imports', async () => {
    state.bankRows = [{ id: 'old-bank-row', payload: JSON.stringify({ narration: 'UPI SWIGGY', counterparty: 'SWIGGY', debitPaise: 12500, creditPaise: 0, ledger: '', status: 'unexplained' }) }];
    const app = buildApp();
    const created = await request(app).post('/api/v1/rules').set('Cookie', 'lc_session=partner-session')
      .set('X-Requested-With', 'LekkaClose').send({ pattern: 'swiggy', ledger: 'Meals', direction: 'debit' });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ hits: 1, matchedExisting: 1 });
    const existingUpdate = db.run.mock.calls.find(([sql, params]) => String(sql).includes("UPDATE lc_rows SET payload=?") && params?.includes('old-bank-row'));
    expect(JSON.parse(existingUpdate?.[1]?.[0])).toMatchObject({ ledger: 'Meals', status: 'categorised' });

    const inserted = await request(app).post('/api/v1/imports').set('Cookie', 'lc_session=partner-session')
      .set('X-Requested-With', 'LekkaClose').field('clientId', clientId).field('kind', 'bank').field('period', '2026-11')
      .attach('file', Buffer.from('date,narration,counterparty,debit,credit\n2026-11-03,UPI SWIGGY,SWIGGY,25.00,0.00'), { filename: 'bank.csv', contentType: 'text/csv' });
    expect(inserted.status).toBe(201);
    const newRow = db.run.mock.calls.find(([sql, params]) => String(sql).includes('INSERT INTO lc_rows') && params?.[4] === 'bank');
    expect(JSON.parse(newRow?.[1]?.[5])).toMatchObject({ ledger: 'Meals', status: 'categorised' });
  });
});
