# Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
"""Finite, read-only business-data verification; sign-in creates normal demo sessions only."""
import csv
import http.cookiejar
import io
import json
import urllib.error
import urllib.request
from pathlib import Path

BASE = 'http://127.0.0.1:3000'
ROOT = Path(__file__).resolve().parents[1]
RESULTS = []
ACCOUNTS = [
    ('admin@lekka.demo', 'Demo@12345', 'admin'),
    ('partner@sahyadri.demo', 'Demo@12345', 'partner'),
    ('manager@sahyadri.demo', 'Demo@12345', 'manager'),
    ('associate@sahyadri.demo', 'Demo@12345', 'associate'),
    ('partner@kaveriledger.demo', 'Demo@12345', 'partner'),
    ('owner@annapoorna.demo', 'Demo@12345', 'client'),
    ('owner@hoysalasilks.demo', 'Demo@12345', 'client'),
    ('qa-invite-1796298787@lekka.demo', 'DemoReset12345', 'associate'),
]


def call(opener, path, body=None):
    headers = {'X-Requested-With': 'LekkaClose'}
    if body is not None:
        headers['Content-Type'] = 'application/json'
    req = urllib.request.Request(BASE + path, data=json.dumps(body).encode() if body is not None else None, headers=headers)
    try:
        with opener.open(req, timeout=45) as response:
            raw = response.read()
            return response.status, json.loads(raw) if 'application/json' in response.headers.get('Content-Type', '') else raw
    except urllib.error.HTTPError as issue:
        raw = issue.read()
        try:
            data = json.loads(raw)
        except ValueError:
            data = {'body': raw.decode(errors='replace')[:150]}
        return issue.code, data


def check(name, ok, details=None):
    RESULTS.append({'name': name, 'passed': bool(ok), 'details': details})
    print(('PASS' if ok else 'FAIL') + ': ' + name, flush=True)


def main():
    sessions = {}
    workspaces = {}
    for email, password, role in ACCOUNTS:
        opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        status, result = call(opener, '/api/v1/auth/login', {'email': email, 'password': password})
        check('dummy login ' + email, status == 200 and result.get('user', {}).get('role') == role, {'http': status, 'role': result.get('user', {}).get('role')})
        if status != 200:
            continue
        sessions[email] = opener
        if role != 'admin':
            status, workspace = call(opener, '/api/v1/workspace?period=2026-11')
            workspaces[email] = workspace
            check('workspace loads ' + email, status == 200, {'http': status, 'clients': len(workspace.get('clients', []))})
            if role == 'client':
                own_id = result['user']['clientId']
                check('portal isolation ' + email, len(workspace.get('clients', [])) == 1 and all(d['clientId'] == own_id for d in workspace.get('documents', [])) and all(q['clientId'] == own_id for q in workspace.get('queries', [])) and not workspace.get('rules') and not workspace.get('activities'))
                check('portal has samples and reply links ' + email, len(workspace.get('documents', [])) >= 8 and any(q.get('token') and q['status'] == 'sent' for q in workspace.get('queries', [])))

    selections = [('partner@sahyadri.demo', 'Annapoorna Provision Stores'), ('partner@kaveriledger.demo', 'BlueOak Digital Solutions')]
    selected = {}
    for email, client_name in selections:
        workspace = workspaces.get(email, {})
        client = next((c for c in workspace.get('clients', []) if c['name'] == client_name), None)
        check('demo client exists ' + client_name, client is not None)
        if not client:
            continue
        selected[email] = client['id']
        check('firm rules populated ' + email, len(workspace.get('rules', [])) >= 40)
        check('multilingual query states ' + email, {'en', 'kn', 'hi'}.issubset({q['language'] for q in workspace.get('queries', [])}) and {'sent', 'answered', 'closed'}.issubset({q['status'] for q in workspace.get('queries', [])}))
        check('client activity visible ' + client_name, any(a['clientName'] == client_name for a in workspace.get('activities', [])))
        for month in ['2026-11', '2026-12']:
            status, data = call(sessions[email], f'/api/v1/clients/{client["id"]}/periods/{month}')
            check('period loads ' + client_name + ' ' + month, status == 200, status)
            if status != 200:
                continue
            invoice_count = sum(r['invoiceNo'].startswith('DEMO-') for r in data['recon'])
            bank_count = sum('DEMO' in r['narration'] for r in data['bank'])
            docs = [d for d in data['documents'] if d['filename'].startswith('DEMO-')]
            sales = [r for r in data['worksheet']['rows'] if r['section'] == '3.1']
            source_count = sum(len(r['sourceIds']) for r in sales)
            check('populated modules ' + client_name + ' ' + month, invoice_count == 32 and bank_count == 60 and len(docs) == 4 and len(sales) == 5 and source_count == 30 and len(data['exceptions']) >= 8 and len(data['queries']) >= 2, {'invoices': invoice_count, 'bank': bank_count, 'documents': len(docs), 'salesSources': source_count, 'exceptions': len(data['exceptions']), 'queries': len(data['queries'])})
            expected_taxable = sum(150_000 + i * 50_000 for i in range(30))
            expected_igst = sum((150_000 + i * 50_000) * 18 // 100 for i in range(18) if i % 3 == 0)
            expected_half = sum((150_000 + i * 50_000) * 9 // 100 for i in range(18) if i % 3 != 0)
            check('sales hand-check ' + client_name + ' ' + month, sum(r['taxablePaise'] for r in sales) == expected_taxable and sum(r['igstPaise'] for r in sales) == expected_igst and sum(r['cgstPaise'] for r in sales) == expected_half and sum(r['sgstPaise'] for r in sales) == expected_half, {'taxablePaise': expected_taxable, 'igstPaise': expected_igst, 'cgstPaise': expected_half, 'sgstPaise': expected_half})
            for doc in docs:
                code, raw = call(sessions[email], f'/api/v1/documents/{doc["id"]}/download')
                parsed = list(csv.DictReader(io.StringIO(raw.decode('utf-8')))) if code == 200 and isinstance(raw, bytes) else []
                check('private CSV ' + client_name + ' ' + month + ' ' + doc['kind'], code == 200 and len(parsed) == doc['rows'], {'http': code, 'csvRows': len(parsed), 'listedRows': doc['rows']})
            if email == 'partner@sahyadri.demo' and month == '2026-11' and docs:
                own_portal = sessions.get('owner@annapoorna.demo')
                if own_portal:
                    code, _ = call(own_portal, f'/api/v1/documents/{docs[0]["id"]}/download')
                    check('own portal sample download', code == 200, code)
                code, _ = call(urllib.request.build_opener(), f'/api/v1/documents/{docs[0]["id"]}/download')
                check('anonymous sample download denied', code == 401, code)
            for query in data['queries']:
                if query.get('token') and query['subject'].startswith('[Demo]') and query['status'] != 'closed':
                    code, response = call(urllib.request.build_opener(), '/api/v1/q/' + query['token'])
                    check('seeded response link ' + client_name + ' ' + month, code == 200 and response.get('query', {}).get('id') == query['id'], {'http': code, 'language': query['language']})
                    break
        if email == 'partner@kaveriledger.demo':
            code, _ = call(sessions['partner@sahyadri.demo'], f'/api/v1/clients/{client["id"]}/periods/2026-11')
            check('cross-firm sample period denied', code == 404, code)
    if 'admin@lekka.demo' in sessions:
        code, admin = call(sessions['admin@lekka.demo'], '/api/v1/admin')
        jobs = admin.get('jobs', [])
        check('admin simulated jobs and message bodies', code == 200 and len(jobs) == 6 and all('simulated' in j.get('status', '') and 'not executed' in j.get('name', '') for j in jobs) and any(m.get('body', '').startswith('[Seeded demo message') for m in admin.get('outbox', [])), {'http': code, 'jobExamples': len(jobs), 'outbox': len(admin.get('outbox', []))})
    if 'partner@sahyadri.demo' in sessions:
        code, _ = call(sessions['partner@sahyadri.demo'], '/api/v1/admin')
        check('firm user cannot see admin outbox', code == 403, code)
    output = ROOT / 'docs/evidence/app-demo-api.json'
    output.write_text(json.dumps({'target': 'local managed app; shared authorized demo database', 'results': RESULTS}, indent=2) + '\n')
    print(f'{sum(r["passed"] for r in RESULTS)}/{len(RESULTS)} checks passed')
    return 0 if all(r['passed'] for r in RESULTS) else 1


if __name__ == '__main__':
    raise SystemExit(main())
