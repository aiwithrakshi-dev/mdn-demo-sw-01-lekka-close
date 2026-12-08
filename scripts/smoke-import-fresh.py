# Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
"""Finite synthetic demo import check; never use against a real-data tenant."""
import http.cookiejar
import json
from pathlib import Path
import time
import requests

ROOT = Path(__file__).resolve().parents[1]
BASE = 'http://127.0.0.1:3000/api/v1'
HEADERS = {'X-Requested-With': 'LekkaClose'}
session = requests.Session()
jar = http.cookiejar.MozillaCookieJar('/tmp/lekka-sahyadri-partner.cookies')
jar.load(ignore_discard=True, ignore_expires=True)
session.cookies.update(jar)
results = []

def check(name, passed, details):
    results.append({'check': name, 'passed': bool(passed), 'details': details})
    print(('PASS ' if passed else 'FAIL ') + name + ': ' + str(details), flush=True)
    if not passed:
        raise AssertionError(name)

try:
    workspace = session.get(BASE + '/workspace?period=2026-11', timeout=30).json()
    if not workspace.get('firm', {}).get('isDemo') or workspace['firm']['name'] != 'Sahyadri and Co., Chartered Accountants':
        raise RuntimeError('Expected the authorized Sahyadri demo workspace')
    sample = session.get(BASE + '/samples/purchases', timeout=20)
    sample.raise_for_status()
    text = sample.text.replace('INV/25-26/0042', 'QA-' + str(time.time_ns()))
    payload = {'clientId': '10000000-0000-4000-8000-000000000001', 'period': '2026-11', 'kind': 'purchases'}
    def upload(content):
        r = session.post(BASE + '/imports', headers=HEADERS, data=payload,
                         files={'file': ('fresh-purchase-qa.csv', content.encode(), 'text/csv')}, timeout=40)
        return r.status_code, r.json()
    status, first = upload(text)
    check('fresh synthetic purchase inserts one row', status == 201 and first.get('imported') == 1 and first.get('errors') == [],
          {'http': status, 'imported': first.get('imported'), 'skipped': first.get('skipped')})
    status, second = upload(text)
    check('identical purchase replay inserts zero', status == 201 and second.get('imported') == 0 and second.get('skipped') == 1,
          {'http': status, 'imported': second.get('imported'), 'skipped': second.get('skipped')})
    malformed = '\r\n'.join(text.splitlines()) + '\r\nInvalid Supplier,BAD,QA-BAD,2026-11-01,100.00,18.00\r\n'
    status, bad = upload(malformed)
    check('invalid GSTIN gives row-level error', status == 201 and bad.get('imported') == 0 and len(bad.get('errors', [])) == 1 and bad['errors'][0]['row'] == 3,
          {'http': status, 'errors': bad.get('errors')})
    status, invalid_csv = upload('supplier_name,invoice_no\n\"unterminated,QA-INVALID')
    check('malformed CSV returns actionable400', status == 400 and invalid_csv.get('error', {}).get('code') == 'INVALID_CSV', {'http': status, 'code': invalid_csv.get('error', {}).get('code')})
finally:
    (ROOT / 'docs/evidence/fresh-import.json').write_text(json.dumps({'scope': 'synthetic Sahyadri demo purchase rows only', 'results': results}, indent=2) + '\n')
