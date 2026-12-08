#!/usr/bin/env python3
# Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
"""Writes only clearly labelled test records inside the seeded Sahyadri demo firm.
No destructive SQL, no data reset, no real messaging, and no filing.
"""
import http.cookiejar
import json
import time
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parents[1]
BASE = 'http://127.0.0.1:3000/api/v1'
HEADERS = {'X-Requested-With': 'LekkaClose'}
results = []

def check(name, passed, detail):
    results.append({'check': name, 'passed': bool(passed), 'detail': detail})
    print(('PASS ' if passed else 'FAIL ') + name + ': ' + str(detail), flush=True)
    if not passed:
        raise RuntimeError(name)

def req(session, method, path, **kwargs):
    response = session.request(method, BASE + path, headers=HEADERS, timeout=40, **kwargs)
    try:
        data = response.json()
    except ValueError:
        data = {}
    return response, data

staff = requests.Session()
jar = http.cookiejar.MozillaCookieJar('/tmp/lekka-sahyadri-partner.cookies')
jar.load(ignore_discard=True, ignore_expires=True)
staff.cookies.update(jar)
public = requests.Session()
try:
    response, workspace = req(staff, 'GET', '/workspace?period=2026-11')
    check('demo firm scope', response.status_code == 200 and workspace.get('firm', {}).get('isDemo') is True,
          {'http': response.status_code, 'clients': len(workspace.get('clients', []))})
    client_id = '10000000-0000-4000-8000-000000000001'
    sample = staff.get(BASE + '/samples/purchases', timeout=20)
    check('real sample download', sample.status_code == 200 and 'supplier_name' in sample.text, sample.status_code)
    payload = {'clientId': client_id, 'period': '2026-11', 'kind': 'purchases'}
    response, imported = req(staff, 'POST', '/imports', data=payload, files={'file': ('purchases-smoke.csv', sample.content, 'text/csv')})
    check('sample purchase import', response.status_code == 201 and not imported.get('errors'),
          {'http': response.status_code, 'imported': imported.get('imported'), 'skipped': imported.get('skipped'), 'errors': imported.get('errors')})
    response, repeated = req(staff, 'POST', '/imports', data=payload, files={'file': ('purchases-smoke.csv', sample.content, 'text/csv')})
    check('same source re-import deduplicates', response.status_code == 201 and repeated.get('imported') == 0 and repeated.get('skipped') == 1,
          {'http': response.status_code, 'imported': repeated.get('imported'), 'skipped': repeated.get('skipped')})

    exception = next(item for item in workspace['exceptions'] if item['clientId'] == client_id)
    response, query = req(staff, 'POST', '/queries', json={
        'clientId': client_id, 'exceptionId': exception['id'], 'language': 'kn', 'channel': 'whatsapp',
        'subject': 'ಪರಿಶೀಲನೆಗಾಗಿ ದಾಖಲೆ ಹಂಚಿಕೊಳ್ಳಿ',
        'body': 'ನಮಸ್ಕಾರ, ಈ ಮಾದರಿ ವ್ಯವಹಾರದ ಪರಿಶೀಲನೆಗಾಗಿ ಬಿಲ್ ಹಂಚಿಕೊಳ್ಳಿ. ಧನ್ಯವಾದಗಳು.',
    })
    check('Kannada query created with simulated link', response.status_code == 201 and bool(query.get('token')) and query.get('language') == 'kn', response.status_code)
    query_path = '/q/' + query['token']
    response, details = req(public, 'GET', query_path)
    check('query token shows only target request', response.status_code == 200 and details.get('query', {}).get('clientId') == client_id, response.status_code)
    file_content = 'invoice,amount\nSMOKE-DEMO,1888.00\n'.encode()
    response, uploaded = req(public, 'POST', query_path + '/upload',
                              data={'answer': 'ಪರಿಶೀಲನೆಗಾಗಿ ಮಾದರಿ ದಾಖಲೆ ಲಗತ್ತಿಸಲಾಗಿದೆ.'},
                              files={'file': ('kannada-smoke-evidence.csv', file_content, 'text/csv')})
    check('token-scoped private attachment upload', response.status_code == 201 and uploaded.get('document', {}).get('status') == 'received', response.status_code)
    document_id = uploaded['document']['id']
    response, answered = req(public, 'GET', query_path)
    check('reply and attachment reflected on query', response.status_code == 200 and answered['query']['status'] == 'answered' and 'ಮಾದರಿ' in answered['query'].get('answer', '') and 'kannada-smoke-evidence.csv' in answered['query'].get('answer', ''), response.status_code)
    response, period = req(staff, 'GET', f'/clients/{client_id}/periods/2026-11')
    linked = next(item for item in period['exceptions'] if item['id'] == exception['id'])
    check('linked exception updated for staff review, not auto-resolved', 'kannada-smoke-evidence.csv' in linked.get('note', '') and linked['status'] != 'resolved', linked['status'])
    response, _ = req(public, 'GET', f'/documents/{document_id}/download')
    check('unauthenticated document download denied', response.status_code == 401, response.status_code)
    response, _ = req(staff, 'GET', f'/documents/{document_id}/download')
    check('scoped staff download authorized', response.status_code == 200, response.status_code)

    email = f'qa-invite-{int(time.time())}@lekka.demo'
    response, invitation = req(staff, 'POST', '/team/invite', json={'name': 'Demo QA Invitee', 'email': email, 'role': 'associate'})
    check('demo invitation created', response.status_code == 201 and invitation.get('inviteUrl', '').startswith('/invite/'), response.status_code)
    invite_path = invitation['inviteUrl']
    response, invite_details = req(public, 'GET', invite_path)
    check('invitation resolves target firm and role', response.status_code == 200 and invite_details.get('role') == 'associate', response.status_code)
    response, accepted = req(public, 'POST', invite_path, json={'name': 'Demo QA Invitee', 'password': 'DemoInvite12345'})
    check('invitation joins target firm', response.status_code == 201 and accepted.get('user', {}).get('orgId') == workspace['firm']['id'], response.status_code)
    response, _ = req(public, 'POST', invite_path, json={'name': 'Demo QA Invitee', 'password': 'DemoInvite12345'})
    check('invitation single-use replay rejected', response.status_code == 404, response.status_code)
    response, reset = req(public, 'POST', '/auth/forgot-password', json={'email': email})
    check('demo reset link prepared', response.status_code == 200 and reset.get('resetUrl', '').startswith('/reset-password/'), response.status_code)
    reset_token = reset['resetUrl'].split('/')[-1]
    response, _ = req(public, 'POST', '/auth/reset-password', json={'token': reset_token, 'password': 'DemoReset12345'})
    check('reset token consumed', response.status_code == 200, response.status_code)
    response, _ = req(public, 'POST', '/auth/reset-password', json={'token': reset_token, 'password': 'DemoReset12345'})
    check('reset token replay rejected', response.status_code == 400, response.status_code)
finally:
    (ROOT / 'docs/evidence/workflow-smoke.json').write_text(json.dumps({'scope': 'Sahyadri demo fixture; synthetic test rows only', 'results': results}, ensure_ascii=False, indent=2) + '\n')
