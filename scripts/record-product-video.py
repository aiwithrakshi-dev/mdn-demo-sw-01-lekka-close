#!/usr/bin/env python3
# Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
"""Real Lekka Close screencast: Chromium -> Xvfb -> FFmpeg. No generated UI.

Inspect routes first: python3 scripts/record-product-video.py --inspect
Record after timings are prepared: python3 scripts/record-product-video.py
Financial mutations are blocked; only normal demo authentication is performed.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import time
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(os.environ.get('VIDEO_WORK_DIR', '/home/ubuntu/video-work'))
OUT.mkdir(parents=True, exist_ok=True)
BASE = os.environ.get('VIDEO_BASE_URL', 'http://127.0.0.1:3000')
CLIENT = '10000000-0000-4000-8000-000000000001'
PERIOD = f'/app/clients/{CLIENT}/periods/2026-11'
SIZE = {'width': 1440, 'height': 810}
DISPLAY = ':97'
RECORDER = None
REHEARSE = False
START_AT = 1
EVIDENCE = {'source': 'Actual Chromium app screens recorded from Xvfb with FFmpeg x11grab', 'viewport': SIZE, 'fps': 30, 'financialMutations': [], 'consoleErrors': [], 'clips': []}


def login(context, email):
    result = context.request.post(BASE + '/api/v1/auth/login', data={'email': email, 'password': 'Demo@12345'}, headers={'X-Requested-With': 'LekkaClose'})
    if result.status != 200:
        raise RuntimeError(f'Demo authentication failed: HTTP {result.status}')


def safeguard(route):
    request = route.request
    if '/api/v1/' in request.url and request.method not in ('GET', 'HEAD', 'OPTIONS'):
        EVIDENCE['financialMutations'].append({'method': request.method, 'path': request.url.split('/api/v1/')[-1].split('?')[0]})
        route.abort()
        raise RuntimeError('Recording attempted a business mutation; aborted.')
    route.continue_()


def ready(page, path):
    page.goto(BASE + path, wait_until='networkidle')
    page.evaluate('document.fonts.ready')
    page.wait_for_timeout(800)
    page.mouse.move(1405, 780)


def click(page, locator):
    locator.scroll_into_view_if_needed()
    box = locator.bounding_box()
    if not box:
        raise RuntimeError('Recorded control is not visible')
    page.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2, steps=22)
    page.wait_for_timeout(180)
    locator.click()
    page.wait_for_timeout(600)


def wait(page, seconds):
    page.wait_for_timeout(int(seconds * (80 if REHEARSE else 1000)))


def scroll(page, pixels):
    for _ in range(14):
        page.mouse.wheel(0, pixels / 14)
        page.wait_for_timeout(45)
    wait(page, .65)


def record_start(name):
    global RECORDER
    RECORDER = subprocess.Popen(['ffmpeg', '-hide_banner', '-loglevel', 'warning', '-y', '-f', 'x11grab', '-video_size', '1440x810', '-framerate', '30', '-i', DISPLAY, '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(OUT / f'{name}.mp4')], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    time.sleep(.2)


def record_stop():
    global RECORDER
    if RECORDER:
        RECORDER.send_signal(signal.SIGINT)
        _, error = RECORDER.communicate(timeout=30)
        if RECORDER.returncode not in (0, 255):
            raise RuntimeError(error.decode()[-1200:])
        RECORDER = None


def privacy_check(page):
    if any(part in page.url for part in ['/q/', '/reset-password/', '/invite/', '/admin/system']):
        raise RuntimeError('A token-bearing or outbox route must not be recorded.')
    text = page.locator('body').inner_text()
    if re.search(r'/(?:q|reset-password|invite)/[A-Za-z0-9_-]{16,}', text):
        raise RuntimeError('A response/reset token is visible in this scene; do not record.')


def capture(page, name, path, duration, action, prepare=None):
    ready(page, path)
    if prepare:
        prepare(page)
    privacy_check(page)
    page.screenshot(path=str(OUT / f'{name}-start.png'))
    print(f'Recording {name}: {duration:.2f}s target', flush=True)
    if not REHEARSE:
        record_start(name)
    start = time.monotonic()
    wait(page, .8)
    action(page)
    remaining = duration + .6 - (time.monotonic() - start)
    if remaining > 0 and not REHEARSE:
        wait(page, remaining)
    record_stop()
    privacy_check(page)
    page.screenshot(path=str(OUT / f'{name}-end.png'))
    item = {'id': name, 'path': path, 'targetSeconds': duration, 'file': f'{name}.mp4', 'privacyChecked': True}
    if not REHEARSE:
        file = OUT / f'{name}.mp4'
        info = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration,size', '-of', 'json', str(file)]))['format']
        item.update(actualSeconds=float(info['duration']), bytes=int(info['size']), sha256=hashlib.sha256(file.read_bytes()).hexdigest())
        if item['bytes'] == 0 or item['actualSeconds'] + .05 < duration:
            raise RuntimeError('A recorded clip is missing, empty or shorter than its chapter.')
    EVIDENCE['clips'].append(item)


def inspect(page, context):
    routes = {
        'dashboard': '/app', 'clients': '/app/clients', 'client': f'/app/clients/{CLIENT}',
        'checklist': PERIOD, 'documents': PERIOD + '?tab=documents', 'imports': '/app/imports',
        'recon': PERIOD + '?tab=recon', 'bank': PERIOD + '?tab=bank',
        'sales': PERIOD + '?tab=sales', 'worksheet': PERIOD + '?tab=worksheet',
        'review': '/app/review', 'queries': '/app/queries', 'rules': '/app/rules',
        'calendar': '/app/calendar', 'reports': '/app/reports', 'team': '/app/settings/team',
    }
    details = {}
    for name, path in routes.items():
        ready(page, path)
        details[name] = page.evaluate('''() => ({title:document.title,headings:[...document.querySelectorAll('h1,h2,h3')].map(x=>x.innerText),buttons:[...document.querySelectorAll('button')].map(x=>({name:x.getAttribute('aria-label')||x.innerText,title:x.title})),selects:[...document.querySelectorAll('select')].map(x=>({label:x.getAttribute('aria-label'),value:x.value,options:[...x.options].map(o=>({label:o.label,value:o.value})).slice(0,10)})),links:[...document.querySelectorAll('main a')].map(x=>({text:x.innerText,path:x.getAttribute('href')})).slice(0,12)})''')
        if name in ['dashboard', 'recon', 'worksheet', 'bank', 'review']:
            page.screenshot(path=str(OUT / f'inspect-{name}.png'))
        print('Inspected', name, flush=True)
    login(context, 'owner@annapoorna.demo')
    ready(page, '/portal')
    details['portal'] = {'text': page.locator('body').inner_text()[:5500]}
    page.screenshot(path=str(OUT / 'inspect-portal.png'))
    login(context, 'admin@lekka.demo')
    ready(page, '/admin/system')
    details['admin'] = {'text': page.locator('body').inner_text()[:7000]}
    page.screenshot(path=str(OUT / 'inspect-admin.png'))
    (OUT / 'screen-controls.json').write_text(json.dumps(details, indent=2))


def main():
    global REHEARSE, START_AT
    parser = argparse.ArgumentParser()
    parser.add_argument('--inspect', action='store_true')
    parser.add_argument('--rehearse', action='store_true')
    parser.add_argument('--start-at', type=int, default=1, choices=range(1, 12))
    args = parser.parse_args()
    REHEARSE = args.rehearse
    START_AT = args.start_at
    if START_AT != 1 and not REHEARSE:
        raise RuntimeError('Partial starts are for rehearsal only; final capture must include all chapters.')
    xvfb = None
    if not args.inspect and not args.rehearse:
        xvfb = subprocess.Popen(['Xvfb', DISPLAY, '-screen', '0', '1440x810x24', '-nolisten', 'tcp'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(1)
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path='/usr/bin/chromium', headless=args.inspect or args.rehearse, env={**os.environ, 'DISPLAY': DISPLAY}, args=['--no-sandbox', '--disable-dev-shm-usage', '--kiosk', '--window-position=0,0', '--window-size=1440,810'])
            context = browser.new_context(viewport=SIZE, reduced_motion='no-preference', color_scheme='light')
            context.route('**/api/v1/**', safeguard)
            login(context, 'partner@sahyadri.demo')
            page = context.new_page()
            page.set_default_timeout(12000)
            if not args.inspect and not args.rehearse:
                session = context.new_cdp_session(page)
                window = session.send('Browser.getWindowForTarget')
                session.send('Browser.setWindowBounds', {'windowId': window['windowId'], 'bounds': {'windowState': 'fullscreen'}})
            page.on('pageerror', lambda error: EVIDENCE['consoleErrors'].append(str(error)))
            page.on('console', lambda message: EVIDENCE['consoleErrors'].append(message.text) if message.type == 'error' else None)
            if args.inspect:
                inspect(page, context)
            else:
                record_tour(page, context)
            browser.close()
    finally:
        record_stop()
        if xvfb:
            xvfb.terminate()
            xvfb.wait(timeout=10)
        evidence_name = 'rehearsal-evidence.json' if args.rehearse else 'inspection-evidence.json' if args.inspect else 'capture-evidence.json'
        (OUT / evidence_name).write_text(json.dumps(EVIDENCE, indent=2) + '\n')


def record_tour(page, context):
    timeline = json.loads((OUT / 'timeline.json').read_text())
    shots = {shot['id']: shot for shot in timeline['chapters']}

    def scene(name, path, action, prepare=None):
        if int(name[:2]) < START_AT:
            return
        capture(page, name, path, shots[name]['duration'], action, prepare)

    def intro(p):
        p.mouse.move(430, 360, steps=25)
        wait(p, 2)
        p.mouse.move(1230, 350, steps=30)

    def dashboard(p):
        select = p.get_by_label('Working period')
        box = select.bounding_box()
        p.mouse.move(box['x'] + 35, box['y'] + 12, steps=25)
        wait(p, .6)
        select.select_option('2026-12')
        wait(p, 1.1)
        select.select_option('2026-11')
        wait(p, 1.1)
        scroll(p, 370)
        wait(p, 1.2)

    def clients(p):
        wait(p, 2.8)
        search = p.get_by_label('Search clients')
        click(p, search)
        search.fill('Annapoorna')
        wait(p, .5)
        click(p, p.locator(f'a[href="{PERIOD}"]').first)
        p.get_by_role('heading', name='Close checklist', exact=True).wait_for()

    def documents(p):
        wait(p, 1.5)
        click(p, p.get_by_role('link', name='Imports', exact=True))
        p.get_by_role('heading', name='From scattered files to a clear picture').wait_for()
        wait(p, 1.3)
        scroll(p, 320)
        wait(p, 1)
        p.go_back(wait_until='domcontentloaded')
        p.get_by_role('heading', name='Period documents', exact=True).wait_for()

    def reconciliation(p):
        wait(p, 1.3)
        click(p, p.get_by_role('button', name=re.compile('^Exact match')))
        wait(p, .5)
        click(p, p.get_by_role('button', name=re.compile('^With differences')))
        wait(p, .6)
        click(p, p.get_by_role('button', name=re.compile('^In books, not in 2B')))
        wait(p, .6)
        click(p, p.get_by_role('button', name=re.compile('^All invoices')))
        search = p.get_by_label('Search reconciliation')
        click(p, search)
        search.fill('Malnad')
        scroll(p, 420)
        wait(p, 1.8)

    def bank(p):
        wait(p, 1.4)
        scroll(p, 230)
        click(p, p.get_by_role('button', name=re.compile('^Unexplained')))
        wait(p, 1.9)
        click(p, p.get_by_role('link', name='Bank rules', exact=True))
        p.get_by_role('heading', name='Make the routine take care of itself').wait_for()
        wait(p, 1)

    def worksheet(p):
        wait(p, 2.2)
        click(p, p.get_by_role('tab', name='ITC & 3B draft', exact=True))
        p.get_by_role('heading', name='Draft GSTR-3B worksheet', exact=True).wait_for()
        wait(p, 1.3)
        scroll(p, 280)
        wait(p, .7)
        click(p, p.get_by_role('button', name='Trace Taxable supplies igstPaise', exact=True))
        p.get_by_role('dialog').wait_for()
        wait(p, 2.4)
        p.keyboard.press('Escape')

    def review_queries(p):
        wait(p, 2.3)
        click(p, p.locator('a[href="/app/queries"]').first)
        p.get_by_role('heading', name='Good conversations. Clear accounts.').wait_for()
        search = p.get_by_label('Search client queries')
        click(p, search)
        search.fill('Annapoorna')
        wait(p, 2)
        scroll(p, 170)

    def portal(p):
        wait(p, 1.8)
        click(p, p.locator('a[href="/portal/queries"]').first)
        wait(p, 1.6)
        click(p, p.locator('a[href="/portal/documents"]').first)
        wait(p, 1.6)

    def practice(p):
        wait(p, 1.1)
        click(p, p.get_by_role('link', name='Reports', exact=True))
        p.get_by_role('heading', name='The bigger picture, without the guesswork').wait_for()
        wait(p, 1.7)
        p.goto(BASE + '/app/activity', wait_until='domcontentloaded')
        p.get_by_role('heading', name='The story behind every decision').wait_for()
        wait(p, 1.1)
        click(p, p.get_by_role('link', name='Settings', exact=True))
        click(p, p.get_by_role('link', name='Team & permissions', exact=True))
        wait(p, 1.2)
        click(p, p.get_by_role('link', name='Compliance defaults', exact=True))
        wait(p, 1.2)

    scene('01-introduction', '/app', intro)
    scene('02-dashboard', '/app', dashboard)
    scene('03-clients', '/app/clients', clients)
    scene('04-documents', PERIOD + '?tab=documents', documents)
    scene('05-reconciliation', PERIOD + '?tab=recon', reconciliation)
    scene('06-bank', PERIOD + '?tab=bank', bank)
    scene('07-worksheet', PERIOD + '?tab=sales', worksheet)
    scene('08-review-queries', '/app/review', review_queries)
    login(context, 'owner@annapoorna.demo')
    scene('09-portal', '/portal', portal)
    login(context, 'partner@sahyadri.demo')
    scene('10-practice', '/app/calendar', practice)
    login(context, 'admin@lekka.demo')

    def administration(p):
        # Never open System/outbox on camera: its demo messages contain response tokens.
        wait(p, 2.2)
        p.mouse.move(730, 420, steps=28)
        wait(p, 2.6)
        p.mouse.move(330, 130, steps=28)
        wait(p, 3)

    scene('11-administration', '/admin/organizations', administration)
    if EVIDENCE['financialMutations'] or EVIDENCE['consoleErrors']:
        raise RuntimeError('Capture evidence contains blocked mutations or browser errors; review before publishing.')
    print('Read-only rehearsal complete.' if REHEARSE else 'Complete fresh screen capture saved. No financial mutations performed.', flush=True)


if __name__ == '__main__':
    main()
