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

const orgId = '11111111-1111-4111-8111-111111111111';
const otherOrgId = '77777777-7777-4777-8777-777777777777';
const clientId = '22222222-2222-4222-8222-222222222222';
const otherClientId = '88888888-8888-4888-8888-888888888888';
const periodId = '33333333-3333-4333-8333-333333333333';
const userId = '55555555-5555-4555-8555-555555555555';
const otherUserId = '99999999-9999-4999-8999-999999999999';
const sessionCookie = 'lc_session=security-test-session';

const state: {
  user: any;
  auth: any;
  client: any;
  period: any;
} = { user: null, auth: null, client: null, period: null };

function buildApp() {
  const app = express();
  installLekkaApi(app);
  return app;
}

function periodPath(id = clientId) {
  return `/api/v1/clients/${id}/periods/2026-11`;
}

function withSession(testRequest: request.Test) {
  return testRequest.set('Cookie', sessionCookie);
}

beforeEach(() => {
  vi.clearAllMocks();
  state.user = null;
  state.auth = null;
  state.client = { id: clientId, org_id: orgId, trade_name: 'Client Example', status: 'active', frequency: 'Monthly' };
  state.period = {
    id: periodId,
    org_id: orgId,
    client_id: clientId,
    yyyymm: '2026-11',
    status: 'prepared',
    prepared_by: otherUserId,
    reviewed_by: null,
    arn: null,
    checklist_json: '[]',
  };

  db.query.mockImplementation(async (statement: string, params: any[] = []) => {
    if (statement.includes('FROM lc_users WHERE email=?')) return state.user ? [state.user] : [];
    if (statement.includes('FROM lc_sessions s JOIN lc_users')) return state.auth ? [state.auth] : [];
    if (statement.includes('FROM lc_memberships WHERE user_id=?')) return [];
    if (statement.includes('FROM lc_clients WHERE id=? AND org_id=?')) {
      const [id, org] = params;
      return state.client && state.client.id === id && state.client.org_id === org && state.client.status === 'active'
        ? [state.client]
        : [];
    }
    if (statement.includes('FROM lc_periods WHERE client_id=? AND org_id=? AND yyyymm=?')) {
      const [client, org, yyyymm] = params;
      return state.period && state.period.client_id === client && state.period.org_id === org && state.period.yyyymm === yyyymm
        ? [state.period]
        : [];
    }
    if (statement.includes('FROM lc_rows WHERE period_id=? AND kind=\'recon\'')) return [];
    if (statement.includes('FROM lc_rows WHERE period_id=? AND kind=\'bank\'')) return [];
    if (statement.includes('FROM lc_documents WHERE period_id=?')) return [];
    if (statement.includes('FROM lc_exceptions e JOIN lc_clients c WHERE e.period_id=?')) return [];
    if (statement.includes('FROM lc_queries q JOIN lc_clients c WHERE q.period_id=?')) return [];
    return [];
  });

  db.run.mockImplementation(async (statement: string, params: any[] = []) => {
    if (statement.includes('UPDATE lc_users SET failed_attempts=') && state.user) {
      state.user.failed_attempts = params[0];
      state.user.locked_until = params[1];
    }
  });
  db.storagePutPrivate.mockResolvedValue({ key: 'private/security-test-upload.pdf' });
});

describe('API security boundaries', () => {
  it('blocks a correct password after six failed sign-in attempts for the 15-minute lockout', async () => {
    state.user = {
      id: userId,
      email: 'person@example.com',
      name: 'Test User',
      password_hash: await bcrypt.hash('CorrectPass123', 4),
      failed_attempts: 0,
      locked_until: null,
      is_platform_admin: 0,
    };
    const app = buildApp();
    for (let attempt = 0; attempt < 6; attempt++) {
      const response = await request(app).post('/api/v1/auth/login').set('X-Requested-With', 'LekkaClose')
        .send({ email: state.user.email, password: 'WrongPass123' });
      expect(response.status, `failed attempt ${attempt + 1}`).toBe(401);
    }

    expect(state.user.failed_attempts).toBe(0);
    expect(state.user.locked_until).toBeInstanceOf(Date);
    const lockRemainingMs = state.user.locked_until.getTime() - Date.now();
    expect(lockRemainingMs).toBeGreaterThan(14 * 60_000);
    expect(lockRemainingMs).toBeLessThanOrEqual(15 * 60_000);

    const correctPassword = await request(app).post('/api/v1/auth/login').set('X-Requested-With', 'LekkaClose')
      .send({ email: state.user.email, password: 'CorrectPass123' });
    expect(correctPassword.status).toBe(423);
    expect(correctPassword.body.error.code).toBe('ACCOUNT_LOCKED');
    expect(db.run.mock.calls.some(([sql]) => String(sql).includes('INSERT INTO lc_sessions'))).toBe(false);
    expect(db.query.mock.calls.some(([sql]) => String(sql).includes('FROM lc_memberships'))).toBe(false);
  });

  it('rejects a mutation missing X-Requested-With before querying authentication or data', async () => {
    const response = await request(buildApp()).post(`${periodPath()}/transition`).send({ status: 'prepared' });
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('MISSING_REQUEST_HEADER');
    expect(db.query).not.toHaveBeenCalled();
    expect(db.run).not.toHaveBeenCalled();
  });

  it('returns 404 when a firm member reads a client period belonging to another firm', async () => {
    state.auth = {
      user_id: userId, email: 'partner@example.com', name: 'Firm Partner', is_platform_admin: 0,
      org_id: orgId, role: 'partner', client_id: null,
    };
    state.client = { id: otherClientId, org_id: otherOrgId, trade_name: 'Other Firm Client', status: 'active', frequency: 'Monthly' };

    const response = await withSession(request(buildApp()).get(periodPath(otherClientId)));
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
    expect(db.query.mock.calls.some(([sql]) => String(sql).includes('FROM lc_periods WHERE client_id=?'))).toBe(false);
  });

  it('returns 404 when a client portal user reads another client period in the same firm', async () => {
    state.auth = {
      user_id: userId, email: 'client@example.com', name: 'Portal User', is_platform_admin: 0,
      org_id: orgId, role: 'client', client_id: clientId,
    };
    state.client = { id: otherClientId, org_id: orgId, trade_name: 'Another Client', status: 'active', frequency: 'Monthly' };

    const response = await withSession(request(buildApp()).get(periodPath(otherClientId)));
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
    expect(db.query.mock.calls.some(([sql]) => String(sql).includes('FROM lc_periods WHERE client_id=?'))).toBe(false);
  });

  it('blocks staff mutations when a period is ready_to_file', async () => {
    state.auth = {
      user_id: userId, email: 'partner@example.com', name: 'Firm Partner', is_platform_admin: 0,
      org_id: orgId, role: 'partner', client_id: null,
    };
    state.period = { ...state.period, status: 'ready_to_file' };

    const response = await withSession(request(buildApp()).post(`${periodPath()}/checklist`)
      .set('X-Requested-With', 'LekkaClose').send({ id: 'documents', done: true }));
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('PERIOD_LOCKED');
    expect(db.run).not.toHaveBeenCalled();
  });

  it('prevents the manager who prepared a period from reviewing it', async () => {
    state.auth = {
      user_id: userId, email: 'manager@example.com', name: 'Firm Manager', is_platform_admin: 0,
      org_id: orgId, role: 'manager', client_id: null,
    };
    state.period = { ...state.period, status: 'prepared', prepared_by: userId };

    const response = await withSession(request(buildApp()).post(`${periodPath()}/transition`)
      .set('X-Requested-With', 'LekkaClose').send({ status: 'reviewed' }));
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('MAKER_CHECKER');
    expect(db.run).not.toHaveBeenCalled();
  });

  it('blocks a staff import into a ready-to-file period before saving rows or files', async () => {
    state.auth = { user_id: userId, email: 'partner@example.com', name: 'Firm Partner', is_platform_admin: 0, org_id: orgId, role: 'partner', client_id: null };
    state.period = { ...state.period, status: 'ready_to_file' };
    const response = await withSession(request(buildApp()).post('/api/v1/imports'))
      .set('X-Requested-With', 'LekkaClose').field('clientId', clientId).field('kind', 'bank').field('period', '2026-11')
      .attach('file', Buffer.from('date,narration,debit,credit\n2026-11-03,DEMO,25,0'), { filename: 'bank.csv', contentType: 'text/csv' });
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('PERIOD_LOCKED');
    expect(db.run).not.toHaveBeenCalled();
    expect(db.storagePutPrivate).not.toHaveBeenCalled();
  });

  it('prevents an associate from reopening a filed period by marking it prepared', async () => {
    state.auth = { user_id: userId, email: 'associate@example.com', name: 'Associate', is_platform_admin: 0, org_id: orgId, role: 'associate', client_id: null };
    state.client = { ...state.client, owner_user_id: userId };
    state.period = { ...state.period, status: 'filed' };
    const response = await withSession(request(buildApp()).post(`${periodPath()}/transition`))
      .set('X-Requested-With', 'LekkaClose').send({ status: 'prepared' });
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('PERIOD_LOCKED');
    expect(db.run).not.toHaveBeenCalled();
  });

  it('denies associates review resolution and firm-wide rule writes', async () => {
    state.auth = { user_id: userId, email: 'associate@example.com', name: 'Associate', is_platform_admin: 0, org_id: orgId, role: 'associate', client_id: null };
    const app = buildApp();
    const review = await withSession(request(app).post(`/api/v1/exceptions/${periodId}/resolve`))
      .set('X-Requested-With', 'LekkaClose').send({ note: 'Review action' });
    const rule = await withSession(request(app).post('/api/v1/rules'))
      .set('X-Requested-With', 'LekkaClose').send({ pattern: 'SWIGGY', ledger: 'Meals' });
    expect(review.status).toBe(403);
    expect(rule.status).toBe(403);
    expect(db.run).not.toHaveBeenCalled();
  });

  it('does not allow a manager to move a reviewed period to ready_to_file', async () => {
    state.auth = {
      user_id: userId, email: 'manager@example.com', name: 'Firm Manager', is_platform_admin: 0,
      org_id: orgId, role: 'manager', client_id: null,
    };
    state.period = { ...state.period, status: 'reviewed', prepared_by: otherUserId, reviewed_by: otherUserId };

    const response = await withSession(request(buildApp()).post(`${periodPath()}/transition`)
      .set('X-Requested-With', 'LekkaClose').send({ status: 'ready_to_file' }));
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
    expect(db.run).not.toHaveBeenCalled();
  });

  it('requires an ARN before a partner can mark an approved period filed', async () => {
    state.auth = {
      user_id: userId, email: 'partner@example.com', name: 'Firm Partner', is_platform_admin: 0,
      org_id: orgId, role: 'partner', client_id: null,
    };
    state.period = { ...state.period, status: 'ready_to_file', prepared_by: otherUserId, reviewed_by: otherUserId };

    const response = await withSession(request(buildApp()).post(`${periodPath()}/transition`)
      .set('X-Requested-With', 'LekkaClose').send({ status: 'filed' }));
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('ARN_REQUIRED');
    expect(db.run).not.toHaveBeenCalled();
  });
  it('does not disclose a closed query through its still-valid public token', async () => {
    db.query.mockResolvedValueOnce([{ id: periodId, status: 'closed', body: 'private-closed-query', client_id: clientId, org_id: orgId }]);
    const response = await request(buildApp()).get('/api/v1/q/' + 'a'.repeat(32));
    expect(response.status).toBe(404);
    expect(response.text).not.toContain('private-closed-query');
  });

  it('returns an actionable400 for malformed CSV without business writes', async () => {
    state.auth = { user_id: userId, email: 'partner@example.com', name: 'Partner', is_platform_admin: 0, org_id: orgId, role: 'partner', client_id: null };
    const response = await withSession(request(buildApp()).post('/api/v1/imports'))
      .set('X-Requested-With', 'LekkaClose').field('clientId', clientId).field('kind', 'purchases').field('period', '2026-11')
      .attach('file', Buffer.from('supplier,invoice_no\n"unterminated'), { filename: 'bad.csv', contentType: 'text/csv' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_CSV');
    expect(db.run).not.toHaveBeenCalled();
    expect(db.storagePutPrivate).not.toHaveBeenCalled();
  });

});
