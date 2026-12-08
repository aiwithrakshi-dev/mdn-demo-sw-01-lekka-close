#!/usr/bin/env python3
# Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
"""Demo-only HTTP smoke checks. Creates login sessions, but does not mutate financial rows."""
import json
import os
import urllib.error
import urllib.request
import http.cookiejar
from pathlib import Path

BASE = os.environ.get('LEKKA_TEST_URL', 'http://127.0.0.1:3000').rstrip('/')
ACCOUNTS = {
    'admin@lekka.demo': 'admin',
    'partner@sahyadri.demo': 'partner',
    'manager@sahyadri.demo': 'manager',
    'associate@sahyadri.demo': 'associate',
    'partner@kaveriledger.demo': 'partner',
    'owner@annapoorna.demo': 'client',
    'owner@hoysalasilks.demo': 'client',
}
results = []

def record(name, passed, detail):
    results.append({'check': name, 'passed': passed, 'detail': detail})
    print(('PASS ' if passed else 'FAIL ') + name + ': ' + str(detail), flush=True)

def request(opener, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, headers={
        'X-Requested-With': 'LekkaClose', 'Content-Type': 'application/json',
    })
    try:
        response = opener.open(req, timeout=30)
    except urllib.error.HTTPError as error:
        response = error
    raw = response.read()
    try:
        payload = json.loads(raw)
    except json.JSONDecodeError:
        payload = {'nonJson': raw[:100].decode(errors='replace')}
    return response.status, payload

sessions = {}
workspaces = {}
for email, expected_role in ACCOUNTS.items():
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    status, data = request(opener, '/api/v1/auth/login', {'email': email, 'password': 'Demo@12345'})
    role = data.get('user', {}).get('role')
    record('login ' + email, status == 200 and role == expected_role, {'http': status, 'role': role})
    if status != 200:
        continue
    sessions[email] = opener
    status, data = request(opener, '/api/v1/workspace?period=2026-11')
    if expected_role == 'admin':
        record('admin has no firm workspace', status == 403, status)
    else:
        workspaces[email] = data
        ids = [client['id'] for client in data.get('clients', [])]
        expected_count = 32 if email == 'partner@sahyadri.demo' else 18 if email == 'partner@kaveriledger.demo' else 1 if expected_role == 'client' else None
        passed = status == 200 and (expected_count is None or len(ids) == expected_count)
        if expected_role == 'client':
            passed = passed and not data.get('activities') and not data.get('rules')
        record('workspace ' + email, passed, {'http': status, 'clients': len(ids)})

sahyadri = workspaces.get('partner@sahyadri.demo', {})
kaveri = workspaces.get('partner@kaveriledger.demo', {})
if sahyadri.get('clients') and kaveri.get('clients'):
    target = kaveri['clients'][0]['id']
    status, _ = request(sessions['partner@sahyadri.demo'], f'/api/v1/clients/{target}/periods/2026-11')
    record('cross-firm period denied', status == 404, status)
    target = '10000000-0000-4000-8000-000000000002'
    status, _ = request(sessions['owner@annapoorna.demo'], f'/api/v1/clients/{target}/periods/2026-11')
    record('cross-client portal period denied', status == 404, status)
    own = '10000000-0000-4000-8000-000000000001'
    status, _ = request(sessions['owner@annapoorna.demo'], f'/api/v1/clients/{own}/periods/2026-11/reconcile', {})
    record('portal reconciliation mutation denied', status == 403, status)

opener = urllib.request.build_opener()
status, health = request(opener, '/health/ready')
record('readiness', status == 200 and health.get('status') == 'ready', {'http': status, **health})
status, data = request(opener, '/manus-routes.json')
record('route manifest', status == 200 and bool(data.get('routes')), {'http': status, 'routes': len(data.get('routes', []))})
output = Path(__file__).resolve().parents[1] / 'docs/evidence/api-smoke.json'
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text(json.dumps({'target': 'local application origin' if BASE.startswith('http://127.0.0.1') else BASE, 'results': results}, indent=2) + '\n')
raise SystemExit(0 if all(item['passed'] for item in results) else 1)
