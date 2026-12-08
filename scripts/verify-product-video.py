#!/usr/bin/env python3
# Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
"""Verify the complete feature-tour embed on a stable Preview.

This is a check-only verifier: it performs no app login, financial mutation,
message send, upload, reset, job execution, or visibility change.
"""
import argparse
import json
from pathlib import Path
import re
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / 'docs/evidence'
EVIDENCE.mkdir(parents=True, exist_ok=True)
OUT = Path('/home/ubuntu/video-work')
EXPECTED_DURATION = 401.566666667
EXPECTED_CHAPTERS = 30
EXPECTED_FIRST_SEEK = 126.9
EXPECTED_LAST_SEEK = 383.066666667


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', required=True)
    args = parser.parse_args()
    base = args.base.rstrip('/')
    checks = []

    def check(name, passed, detail=None):
        checks.append({'name': name, 'passed': bool(passed), 'detail': detail})
        print(('PASS ' if passed else 'FAIL ') + name, flush=True)
        if not passed:
            raise AssertionError(name)

    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path='/usr/bin/chromium', headless=True, args=['--no-sandbox', '--disable-dev-shm-usage'])
            context = browser.new_context(viewport={'width': 1440, 'height': 1000}, reduced_motion='reduce')
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.goto(base + '/', wait_until='domcontentloaded')
            page.locator('.product-walkthrough').wait_for()
            video = page.locator('.product-walkthrough video')
            initial = video.evaluate('(v)=>({paused:v.paused,preload:v.preload,autoplay:v.autoplay,controls:v.controls,playsInline:v.playsInline,src:v.getAttribute("src"),poster:v.getAttribute("poster"),state:v.readyState,tracks:[...v.querySelectorAll("track")].map(t=>({kind:t.kind,src:t.src}))})')
            check('Video is the first section immediately after hero', page.locator('.public-hero').evaluate('(el)=>el.nextElementSibling.matches(".product-walkthrough")'))
            check('Native controls, inline play, no autoplay and no eager media preload', initial['controls'] and initial['playsInline'] and initial['paused'] and not initial['autoplay'] and initial['preload'] == 'none', initial)
            check('Real video and poster use managed project storage', initial['src'].startswith('/manus-storage/public/') and initial['poster'].startswith('/manus-storage/public/'))
            check('Requested same-origin captions and chapters are wired', any(t['src'].endswith('/captions/lekka-close-feature-tour.en.vtt') and t['kind'] == 'captions' for t in initial['tracks']) and any(t['src'].endswith('/captions/lekka-close-feature-tour.chapters.vtt') and t['kind'] == 'chapters' for t in initial['tracks']), initial['tracks'])
            check('All thirty chapter controls present', page.locator('.product-walkthrough-chapters button').count() == EXPECTED_CHAPTERS)
            poster = context.request.get(base + initial['poster'])
            check('Managed real-frame poster loads', poster.ok and poster.headers.get('content-type', '').startswith('image/'))

            chapter = page.locator('.product-walkthrough-chapters button').nth(10)
            chapter.click()
            page.wait_for_function('(()=>{const v=document.querySelector(".product-walkthrough video");return v.readyState>=2 && v.currentTime>=126 && !v.paused})()', timeout=45000)
            state = video.evaluate('(v)=>({duration:v.duration,time:v.currentTime,paused:v.paused,width:v.videoWidth,height:v.videoHeight,muted:v.muted,error:v.error?.code??null})')
            check('First-use chapter click loads, seeks and plays the actual MP4', EXPECTED_FIRST_SEEK <= state['time'] < EXPECTED_FIRST_SEEK + 20 and not state['paused'] and state['error'] is None, state)
            check('Decoded video is 1440×810, approximately 6 minutes 42 seconds', state['width'] == 1440 and state['height'] == 810 and abs(state['duration'] - EXPECTED_DURATION) < .3, state)
            page.wait_for_function('document.querySelector(".product-walkthrough video").textTracks[0]?.cues?.length > 100', timeout=20000)
            tracks = video.evaluate('(v)=>[...v.textTracks].map(t=>({kind:t.kind,language:t.language,mode:t.mode,cues:t.cues?.length??0}))')
            check('English captions are loaded and enabled', any(t['kind'] == 'captions' and t['language'] == 'en' and t['mode'] == 'showing' and t['cues'] > 100 for t in tracks), tracks)
            video.scroll_into_view_if_needed()
            video.hover()
            page.screenshot(path=str(OUT / 'player-desktop-playing.png'))
            video.evaluate('(v)=>v.pause()')
            video.focus()
            page.keyboard.press('Space')
            page.wait_for_timeout(350)
            keyboard_play = not video.evaluate('(v)=>v.paused')
            check('Native video responds to keyboard play', keyboard_play)
            video.evaluate('(v)=>v.pause()')
            fullscreen = video.evaluate('async(v)=>{await v.requestFullscreen();const entered=document.fullscreenElement===v;await document.exitFullscreen();return {entered,exited:document.fullscreenElement===null}}')
            check('Native video enters and exits fullscreen', fullscreen['entered'] and fullscreen['exited'], fullscreen)

            range_response = context.request.get(base + initial['src'], headers={'Range': 'bytes=0-1023'})
            check('Managed media supports byte-range requests for seeking', range_response.status == 206 and range_response.headers.get('content-range', '').startswith('bytes 0-1023/'), {'status': range_response.status, 'contentType': range_response.headers.get('content-type'), 'range': range_response.headers.get('content-range')})
            check('Media is served as video/mp4', range_response.headers.get('content-type', '').split(';')[0] == 'video/mp4')
            check('Initial range body has exactly 1024 bytes', len(range_response.body()) == 1024)
            page.locator('.product-walkthrough-chapters button').last.click()
            page.wait_for_function(f'document.querySelector(".product-walkthrough video").currentTime >= {EXPECTED_LAST_SEEK}', timeout=20000)
            check('Late chapter seeking works', video.evaluate(f'(v)=>v.currentTime >= {EXPECTED_LAST_SEEK}'))
            video.evaluate('(v)=>{v.currentTime=v.duration-.5;return v.play()}')
            page.wait_for_function('document.querySelector(".product-walkthrough video").ended', timeout=30000)
            check('Video decodes cleanly through the end', video.evaluate('(v)=>v.ended && !v.error'))
            page.get_by_text('Read the complete transcript', exact=True).click()
            transcript = page.locator('.product-walkthrough-transcript p').inner_text()
            check('Full 30-chapter transcript is available without playing media', len(transcript) > 6000 and 'never files returns' in transcript and 'no real client messages' in transcript)

            axe_paths = list((ROOT / 'node_modules/.pnpm').glob('axe-core@*/node_modules/axe-core/axe.min.js'))
            if axe_paths:
                page.add_script_tag(path=str(axe_paths[0]))
                audit = page.evaluate('async()=>{const r=await axe.run({include:[[".product-walkthrough"]]});return r.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>({target:n.target,failureSummary:n.failureSummary}))}))}')
                check('Video section has zero serious/critical axe findings', not any(item['impact'] in ['serious', 'critical'] for item in audit), audit)

            page.evaluate('document.documentElement.classList.add("dark")')
            dark = page.locator('.product-walkthrough').evaluate('(el)=>({background:getComputedStyle(el).backgroundColor,text:getComputedStyle(el.querySelector("h2")).color,overflow:document.documentElement.scrollWidth>innerWidth})')
            check('Inserted section adopts dark tokens without horizontal overflow', dark['background'] != 'rgb(255, 255, 255)' and not dark['overflow'], dark)
            page.locator('.product-walkthrough').scroll_into_view_if_needed()
            page.screenshot(path=str(OUT / 'player-desktop-dark.png'))
            page.evaluate('document.documentElement.classList.remove("dark")')
            page.set_viewport_size({'width': 360, 'height': 800})
            page.goto(base + '/', wait_until='domcontentloaded')
            page.locator('.product-walkthrough').wait_for()
            page.locator('.product-walkthrough').scroll_into_view_if_needed()
            mobile = page.evaluate('({width:innerWidth,scroll:document.documentElement.scrollWidth,video:document.querySelector(".product-walkthrough video").getBoundingClientRect().toJSON(),buttons:[...document.querySelectorAll(".product-walkthrough-chapters button")].map(b=>({height:b.getBoundingClientRect().height,whiteSpace:getComputedStyle(b.querySelector("span")).whiteSpace}))})')
            check('360px layout has no horizontal overflow, wrapping chapter text, and readable touch targets', mobile['scroll'] <= mobile['width'] and mobile['video']['width'] <= 360 and min(item['height'] for item in mobile['buttons']) >= 44 and all(item['whiteSpace'] == 'normal' for item in mobile['buttons']), mobile)
            footer_targets = page.locator('.product-walkthrough-footer a, .product-walkthrough-transcript summary').evaluate_all('(items)=>items.map(el=>({label:el.textContent.trim(),height:el.getBoundingClientRect().height}))')
            check('Mobile transcript and footer actions meet 44px touch height', all(item['height'] >= 44 for item in footer_targets), footer_targets)
            page.screenshot(path=str(OUT / 'player-mobile.png'), full_page=False)
            check('No JavaScript page errors during normal playback', not errors, errors)

            context.close()
            context = browser.new_context(viewport={'width': 360, 'height': 800}, reduced_motion='reduce')
            page = context.new_page()
            page.route(re.compile(r'.*\.mp4(?:\?.*)?$'), lambda route: route.abort())
            page.goto(base + '/', wait_until='domcontentloaded')
            page.locator('.product-walkthrough').wait_for()
            video = page.locator('.product-walkthrough video')
            page.locator('.product-walkthrough-chapters button').first.click()
            page.get_by_role('alert').filter(has_text='The recording could not be loaded.').wait_for(timeout=15000)
            check('Failed media shows retry and download recovery', page.get_by_role('button', name='Retry load').is_visible() and page.get_by_role('alert').get_by_text('Download MP4').is_visible())
            recovery = page.locator('.product-walkthrough-error').evaluate('(el)=>{const box=el.getBoundingClientRect();return [...el.querySelectorAll("button,a")].map(action=>{const r=action.getBoundingClientRect();return {height:r.height,fullyInside:r.top>=box.top && r.bottom<=box.bottom}})}')
            check('Mobile recovery actions are fully visible and at least 44px high', all(action['fullyInside'] and action['height'] >= 44 for action in recovery), recovery)
            page.screenshot(path=str(OUT / 'player-mobile-error.png'))
            page.unroute(re.compile(r'.*\.mp4(?:\?.*)?$'))
            page.get_by_role('button', name='Retry load').click()
            page.wait_for_function('document.querySelector(".product-walkthrough video").readyState >= 1', timeout=45000)
            check('Retry successfully reloads real media metadata', video.evaluate('(v)=>v.readyState>=1 && !v.error'))
            browser.close()
    finally:
        (EVIDENCE / 'product-video-browser.json').write_text(json.dumps({'checks': checks, 'passed': sum(c['passed'] for c in checks), 'failed': sum(not c['passed'] for c in checks)}, indent=2) + '\n')
    print(f'Completed {len(checks)} actual browser/media checks.', flush=True)


if __name__ == '__main__':
    main()
