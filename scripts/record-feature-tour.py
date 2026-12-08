#!/usr/bin/env python3
# Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus.
"""Capture actual Chromium pixels; align local-only actions to measured speech.

Prepare the timeline with assemble-feature-tour.py first. Rehearse before recording.
No financial mutations, real messages, invitations, uploads, resets or token pages.
"""
import argparse
import importlib.util
import json
import os
from pathlib import Path
import re
import subprocess
import time
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
WORK = Path('/home/ubuntu/video-work/contact-update')
BASE = os.environ.get('VIDEO_BASE_URL', 'http://127.0.0.1:3000')
CLIENT = '10000000-0000-4000-8000-000000000001'
PERIOD = f'/app/clients/{CLIENT}/periods/2026-11'
SIZE = {'width': 1440, 'height': 810}
DISPLAY = ':96'
SPEC = importlib.util.spec_from_file_location('original_capture', ROOT / 'scripts/record-product-video.py')
CAPTURE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CAPTURE)
CAPTURE.OUT = WORK
CAPTURE.DISPLAY = DISPLAY
EVIDENCE = {'source': 'Actual headed Chromium pixels via Xvfb/FFmpeg x11grab',
            'viewport': SIZE, 'fps': 30, 'blockedBusinessWrites': [], 'pageErrors': [],
            'telemetryBlocked': 0, 'clips': [], 'actions': []}
WORDS = []
REHEARSE = False
START = 0.0
SHOT = None


def norm(value):
    return re.sub(r'[^a-z0-9]', '', value.lower())


def guard(route):
    path = urlsplit(route.request.url).path
    if path == '/__manus__/logs' and route.request.method == 'POST':
        EVIDENCE['telemetryBlocked'] += 1
        route.abort()
    elif path.startswith('/api/v1/') and route.request.method not in ('GET', 'HEAD', 'OPTIONS'):
        EVIDENCE['blockedBusinessWrites'].append({'path': path, 'method': route.request.method})
        route.abort()
        raise RuntimeError('Business mutation blocked: ' + path)
    else:
        route.continue_()


def ready(page, path):
    page.goto(BASE + path, wait_until='domcontentloaded')
    page.locator('h1').first.wait_for(timeout=25000)
    page.wait_for_function("() => ![...document.querySelectorAll('.skeleton')].some(x => x.getBoundingClientRect().height && getComputedStyle(x).visibility !== 'hidden')", timeout=25000)
    if path == '/app':
        page.locator('.kpi-card').first.wait_for()
    if path.startswith('/app/settings/'):
        page.locator('.settings-panel h3').first.wait_for()
    if path.startswith('/admin/'):
        page.locator('.checklist-item').first.wait_for()
    page.evaluate('document.fonts.ready')
    page.evaluate("document.documentElement.classList.remove('dark'); window.scrollTo(0, 0)")
    page.wait_for_timeout(450)
    page.mouse.move(1415, 790)


def click(locator):
    locator.scroll_into_view_if_needed()
    box = locator.bounding_box()
    if box is None:
        raise RuntimeError('Control has no visible bounds')
    locator.page.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2, steps=8)
    locator.click()
    locator.page.wait_for_timeout(170)


def phrase_time(phrase):
    selected = [w for w in WORDS if SHOT['sourceStart'] <= w['start'] < SHOT['sourceEnd']]
    combined = ''
    spans = []
    for word in selected:
        spans.append((len(combined), word['start']))
        combined += norm(word['text'])
    offset = combined.find(norm(phrase))
    if offset < 0:
        raise RuntimeError(f'Actual speech phrase not found in {SHOT["id"]}: {phrase}')
    start = next(stamp for index, stamp in reversed(spans) if index <= offset)
    return float(start) - SHOT['sourceStart'] + SHOT.get('speechLead', .5)


def at(page, phrase, action):
    target = max(0, phrase_time(phrase) - .25)
    if not REHEARSE:
        remaining = target - (time.monotonic() - START)
        if remaining > 0:
            page.wait_for_timeout(round(remaining * 1000))
    actual = time.monotonic() - START
    action()
    EVIDENCE['actions'].append({'chapter': SHOT['id'], 'spokenPhrase': phrase,
                                'plannedSeconds': round(target, 3),
                                'actualSeconds': round(actual, 3),
                                'localOnly': True})


def privacy_mask(page):
    private_rows = page.locator('.checklist-item').filter(has_text='Firm workspace')
    count = private_rows.count()
    private_rows.evaluate_all("rows => rows.forEach(row => { row.style.filter='blur(28px)'; row.style.pointerEvents='none'; row.dataset.videoPrivacy='redacted'; })")
    if count:
        page.locator('h1').evaluate("h => { const note=document.createElement('p'); note.textContent='Private workspace identities are redacted for this recording.'; h.parentElement.appendChild(note); }")
    return {'privateRowsMaskedBeforeCapture': count, 'noPrivateRows': count == 0}


def actions(page, shot):
    sid = shot['id']
    if sid == '02-sign-in':
        at(page, 'Choose a role', lambda: click(page.get_by_role('button', name='Partner', exact=True)))
    elif sid == '03-sign-up':
        def onboarding():
            ready(page, '/app/onboarding')
            for _ in range(3):
                click(page.get_by_role('button', name=re.compile('^Continue')))
            page.get_by_role('heading', name='Create your first client workspace.').wait_for()
        at(page, 'guided setup', onboarding)
    elif sid == '05-dashboard':
        def month():
            page.get_by_label('Working period').select_option('2026-12')
            page.wait_for_timeout(650)
            page.get_by_label('Working period').select_option('2026-11')
        at(page, 'Change the working month', month)
    elif sid == '06-clients':
        def search_client():
            control = page.get_by_label('Search clients')
            click(control)
            control.fill('Annapoorna')
            page.get_by_role('link', name=re.compile('^Annapoorna Provision Stores')).first.wait_for()
        at(page, 'Search for', search_client)
    elif sid == '07-client-detail':
        at(page, 'Choose a period', lambda: page.locator('main').evaluate('(x) => window.scrollBy(0,260)'))
    elif sid == '09-documents':
        at(page, 'row counts', lambda: page.evaluate('window.scrollBy(0,220)'))
    elif sid == '10-imports':
        at(page, 'Sample downloads', lambda: page.evaluate('window.scrollBy(0,230)'))
    elif sid == '11-reconciliation':
        at(page, 'Select exact matches', lambda: click(page.get_by_role('button', name=re.compile('^Exact match'))))
        at(page, 'then differences', lambda: click(page.get_by_role('button', name=re.compile('^With differences'))))
        def search_recon():
            click(page.get_by_role('button', name=re.compile('^All invoices')))
            control = page.get_by_label('Search reconciliation')
            click(control)
            control.fill('Malnad')
        at(page, 'Search for', search_recon)
        at(page, 'Selecting a row', lambda: click(page.get_by_role('checkbox', name=re.compile('^Select invoice')).first))
        assert page.get_by_role('button', name='Accept selected', exact=True).is_visible()
    elif sid == '12-bank':
        at(page, 'Select unexplained entries', lambda: click(page.get_by_role('button', name=re.compile('^Unexplained'))))
    elif sid == '13-rules':
        at(page, 'Open the rule form', lambda: click(page.get_by_role('button', name='Create rule', exact=True)))
        at(page, 'we close the form', lambda: page.keyboard.press('Escape'))
    elif sid == '15-worksheet':
        at(page, 'Open a figure', lambda: click(page.get_by_role('button', name='Trace Taxable supplies igstPaise', exact=True)))
        page.get_by_role('dialog').wait_for()
    elif sid == '16-review':
        at(page, 'Select another item', lambda: click(page.locator('.exception-item').nth(1)))
    elif sid == '17-queries':
        at(page, 'Open a new draft', lambda: click(page.get_by_role('button', name='New client query', exact=True)))
        page.get_by_role('dialog').wait_for()
    elif sid == '20-portal-documents':
        at(page, 'Previously shared documents', lambda: page.evaluate('window.scrollBy(0,300)'))
    elif sid == '21-calendar':
        at(page, 'Switch to the list', lambda: click(page.get_by_role('button', name='List', exact=True)))
    elif sid == '23-activity':
        def history():
            control = page.get_by_label('Search audit activity')
            click(control)
            control.fill('Annapoorna')
        at(page, 'Search the history', history)
    elif sid == '26-team':
        at(page, 'Open the invitation form', lambda: click(page.get_by_role('button', name='Invite member', exact=True)))
        page.get_by_role('dialog').wait_for()
    elif sid == '27-account':
        at(page, 'Workspace data settings', lambda: ready(page, '/app/settings/data'))
    elif sid == '28-design':
        at(page, 'Switch themes', lambda: click(page.get_by_role('button', name='Switch theme', exact=True)))
    elif sid == '30-contact':
        # Closing credit/phone are present before narration starts, not revealed late.
        assert page.get_by_role('link', name=re.compile('Contact us on WhatsApp')).is_visible()


def main():
    global WORDS, REHEARSE, START, SHOT
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--rehearse', action='store_true')
    parser.add_argument('--only', help='Rehearse one chapter while fixing a confirmed capture defect')
    parser.add_argument('--from-chapter', type=int, default=1)
    parser.add_argument('--resume', action='store_true', help='Reuse only a verified prefix of new captures after a repaired recording failure')
    args = parser.parse_args()
    REHEARSE = args.rehearse
    if (args.only or args.from_chapter != 1) and not REHEARSE:
        raise RuntimeError('Final capture must include all chapters')
    timeline = json.loads((WORK / 'feature-tour-timeline.json').read_text())
    prefix = 0
    if args.resume:
        if REHEARSE:
            raise RuntimeError('Resume applies only to genuine capture evidence')
        previous = json.loads((WORK / 'feature-capture-evidence.json').read_text())
        clips = previous.get('clips', [])
        if previous.get('rehearsal') is not False or previous.get('blockedBusinessWrites') != [] or previous.get('pageErrors') != []:
            raise RuntimeError('Cannot reuse failed privacy/business/error evidence')
        if not clips or [c['id'] for c in clips] != [c['id'] for c in timeline['chapters'][:len(clips)]]:
            raise RuntimeError('Resume evidence must be an ordered prefix of this new tour')
        for clip, chapter in zip(clips, timeline['chapters']):
            source = WORK / f'{clip["id"]}.mp4'
            if clip.get('privacyChecked') is not True or source.stat().st_size != clip['bytes'] or clip['actualSeconds'] < chapter['duration'] or clip['targetSeconds'] != chapter['duration']:
                raise RuntimeError('Cannot reuse an incomplete or altered new capture')
        EVIDENCE.update(previous)
        prefix = len(clips)
        EVIDENCE['resumedAfterVerifiedNewChapters'] = prefix
        print(f'Resuming after {prefix} verified new scenes; final evidence must still contain all thirty.', flush=True)
    transcript = sorted(WORK.glob('feature-tour-narration_transcription_*.json'))[-1]
    WORDS = json.loads(transcript.read_text())['words']
    EVIDENCE['rehearsal'] = REHEARSE
    xvfb = None
    try:
        if not REHEARSE:
            xvfb = subprocess.Popen(['Xvfb', DISPLAY, '-screen', '0', '1440x810x24', '-nolisten', 'tcp'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            time.sleep(1)
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=REHEARSE,
                env={**os.environ, 'DISPLAY': DISPLAY},
                args=['--no-sandbox', '--disable-dev-shm-usage', '--kiosk', '--window-position=0,0', '--window-size=1440,810'])
            context = browser.new_context(viewport=SIZE, reduced_motion='reduce', color_scheme='light')
            context.route('**/*', guard)
            page = context.new_page()
            page.set_default_timeout(15000)
            page.on('pageerror', lambda error: EVIDENCE['pageErrors'].append(str(error)))
            if not REHEARSE:
                session = context.new_cdp_session(page)
                window = session.send('Browser.getWindowForTarget')
                session.send('Browser.setWindowBounds', {'windowId': window['windowId'], 'bounds': {'windowState': 'fullscreen'}})
            active_role = 'public'
            for shot in timeline['chapters']:
                if int(shot['id'][:2]) <= prefix:
                    continue
                if args.only and shot['id'] != args.only:
                    continue
                if int(shot['id'][:2]) < args.from_chapter:
                    continue
                SHOT = shot
                role = 'partner' if shot['id'] == '03-sign-up' else shot['role']
                if role != 'public' and role != active_role:
                    email = {'partner': 'partner@sahyadri.demo', 'client': 'owner@annapoorna.demo', 'admin': 'admin@lekka.demo'}[role]
                    response = context.request.post(BASE + '/api/v1/auth/login', data={'email': email, 'password': 'Demo@12345'}, headers={'X-Requested-With': 'LekkaClose'})
                    if response.status != 200:
                        raise RuntimeError(f'Demo authentication failed: HTTP {response.status}')
                    active_role = role
                path = shot['path'].replace('PERIOD', PERIOD)
                ready(page, path)
                mask = privacy_mask(page) if role == 'admin' else {}
                if shot['id'] == '30-contact':
                    page.locator('.project-attribution').scroll_into_view_if_needed()
                    page.wait_for_timeout(400)
                CAPTURE.privacy_check(page)
                print(('Rehearsing ' if REHEARSE else 'Recording ') + shot['id'], flush=True)
                if not REHEARSE:
                    page.screenshot(path=str(WORK / f'{shot["id"]}-start.png'))
                    CAPTURE.record_start(shot['id'])
                START = time.monotonic()
                actions(page, shot)
                remaining = shot['duration'] + .8 - (time.monotonic() - START)
                if remaining > 0 and not REHEARSE:
                    page.wait_for_timeout(round(remaining * 1000))
                CAPTURE.record_stop()
                CAPTURE.privacy_check(page)
                item = {'id': shot['id'], 'path': path, 'targetSeconds': shot['duration'], 'privacyChecked': True, **mask}
                if not REHEARSE:
                    page.screenshot(path=str(WORK / f'{shot["id"]}-end.png'))
                    source = WORK / f'{shot["id"]}.mp4'
                    info = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration,size', '-of', 'json', str(source)]))['format']
                    item.update(actualSeconds=float(info['duration']), bytes=int(info['size']))
                    if item['actualSeconds'] < shot['duration']:
                        raise RuntimeError('Recorded scene is too short: ' + shot['id'])
                EVIDENCE['clips'].append(item)
                if page.get_by_role('dialog').count():
                    page.keyboard.press('Escape')
            browser.close()
        if EVIDENCE['blockedBusinessWrites'] or EVIDENCE['pageErrors']:
            raise RuntimeError('Capture failed mutation or JavaScript-error safeguards')
        print('All selected real scenes completed; zero business writes or page errors.', flush=True)
    finally:
        CAPTURE.record_stop()
        if xvfb:
            xvfb.terminate()
            xvfb.wait(timeout=10)
        name = 'feature-rehearsal-evidence.json' if REHEARSE else 'feature-capture-evidence.json'
        (WORK / name).write_text(json.dumps(EVIDENCE, indent=2) + '\n')


if __name__ == '__main__':
    main()
