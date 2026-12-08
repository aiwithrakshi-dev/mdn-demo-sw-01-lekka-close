#!/usr/bin/env python3
# Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
"""Capture real UI video on a finite Xvfb display. No synthetic UI or generated motion.
The reconciliation clip accepts one already-matched seeded demo row; it is not a
proof of the full requested matching signature or 60fps performance.
"""
import os
from pathlib import Path
import signal
import subprocess
import time
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs' / 'recordings'
OUT.mkdir(parents=True, exist_ok=True)
DISPLAY = ':96'
BASE = 'http://127.0.0.1:3000'
env = {**os.environ, 'DISPLAY': DISPLAY}
xvfb = subprocess.Popen(['Xvfb', DISPLAY, '-screen', '0', '1440x900x24', '-nolisten', 'tcp'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
recorder = None

def start_recording(filename):
    global recorder
    recorder = subprocess.Popen([
        'ffmpeg', '-hide_banner', '-loglevel', 'warning', '-y',
        '-f', 'x11grab', '-video_size', '1440x900', '-framerate', '30',
        '-i', DISPLAY, '-an', '-c:v', 'libx264', '-preset', 'veryfast',
        '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(OUT / filename),
    ], stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    time.sleep(0.5)

def stop_recording():
    global recorder
    if recorder:
        recorder.send_signal(signal.SIGINT)
        _, error = recorder.communicate(timeout=20)
        if recorder.returncode not in (0, 255):
            raise RuntimeError(error.decode()[-1000:])
        recorder = None

try:
    time.sleep(1)
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path='/usr/bin/chromium', headless=False, env=env,
            args=['--no-sandbox', '--disable-dev-shm-usage', '--start-fullscreen'],
        )
        context = browser.new_context(viewport={'width': 1440, 'height': 900}, reduced_motion='no-preference')
        page = context.new_page()
        page.goto(BASE + '/', wait_until='networkidle')
        page.get_by_role('heading', name='Close every client’s month before the 11th.').wait_for()
        page.wait_for_timeout(1500)
        print('Recording actual landing scroll walkthrough', flush=True)
        start_recording('landing-scroll-walkthrough.mp4')
        page.wait_for_timeout(2200)
        for amount in (580, 300, 440, 450, 400):
            page.mouse.wheel(0, amount)
            page.wait_for_timeout(1700)
        page.wait_for_timeout(1500)
        stop_recording()

        response = context.request.post(BASE + '/api/v1/auth/login', data={'email': 'partner@sahyadri.demo', 'password': 'Demo@12345'}, headers={'X-Requested-With': 'LekkaClose'})
        if response.status != 200:
            raise RuntimeError('Demo login did not succeed; no financial action attempted.')
        path = '/app/clients/10000000-0000-4000-8000-000000000001/periods/2026-11?tab=recon'
        page.goto(BASE + path, wait_until='networkidle')
        page.get_by_role('heading', name='Purchases, meet GSTR-2B').wait_for()
        page.get_by_role('checkbox', name='Select invoice INV/25-26/0001').wait_for()
        page.wait_for_timeout(1200)
        print('Recording a real seeded reconciliation acceptance', flush=True)
        start_recording('matching-decision.mp4')
        page.wait_for_timeout(1800)
        page.get_by_role('checkbox', name='Select invoice INV/25-26/0001').check()
        page.wait_for_timeout(1800)
        page.get_by_role('button', name='Accept selected').click()
        page.get_by_text('1 reconciliation decisions saved', exact=True).wait_for()
        page.wait_for_timeout(4200)
        stop_recording()
        browser.close()
    print('Recordings saved as silent 1440x900 H.264 MP4 at 30fps.', flush=True)
finally:
    if recorder:
        recorder.send_signal(signal.SIGINT)
        recorder.communicate(timeout=20)
    xvfb.terminate()
    xvfb.wait(timeout=10)
