#!/usr/bin/env python3
# Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus.
"""Verify only the requested attribution; the standing brief authorises browser checks.

No business writes, financial transitions, token disclosure or admin screenshots.
The three known demo sign-ins create ordinary session/audit records only.
"""
import argparse
import json
from pathlib import Path
import re
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / 'docs/evidence'


def contrast(a, b):
    def luminance(css):
        channels = [float(n) / 255 for n in re.findall(r'[\d.]+', css)[:3]]
        linear = [n / 12.92 if n <= .04045 else ((n + .055) / 1.055) ** 2.4 for n in channels]
        return sum(n * weight for n, weight in zip(linear, [.2126, .7152, .0722]))
    light, dark = sorted([luminance(a), luminance(b)], reverse=True)
    return (light + .05) / (dark + .05)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', default='http://127.0.0.1:3000')
    args = parser.parse_args()
    base = args.base.rstrip('/')
    cases, errors, blocked = [], [], []
    blocked_telemetry = []
    axe_results = []
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path='/usr/bin/chromium', headless=True,
                                                  args=['--no-sandbox', '--disable-dev-shm-usage'])
            groups = [
                ('public', None, ['/', '/login', '/branding-check-not-found', '/q/invalid-branding-check']),
                ('firm', 'partner@sahyadri.demo', ['/app']),
                ('portal', 'owner@annapoorna.demo', ['/portal']),
                ('admin', 'admin@lekka.demo', ['/admin/organizations']),
            ]
            for family, email, routes in groups:
                context = browser.new_context(viewport={'width': 1440, 'height': 900}, reduced_motion='reduce')

                def guard(route):
                    request = route.request
                    path = urlparse(request.url).path
                    if request.method == 'POST' and path == '/__manus__/logs':
                        # Generated Preview instrumentation is not a business mutation.
                        # Keep it blocked without reporting it as a financial write.
                        blocked_telemetry.append(path)
                        route.abort()
                    elif request.method not in ['GET', 'HEAD', 'OPTIONS'] and path != '/api/v1/auth/login':
                        blocked.append({'method': request.method, 'path': path})
                        route.abort()
                    else:
                        route.continue_()

                context.route('**/*', guard)
                if email:
                    response = context.request.post(base + '/api/v1/auth/login',
                                                    data={'email': email, 'password': 'Demo@12345'},
                                                    headers={'X-Requested-With': 'LekkaClose'})
                    assert response.status == 200, f'{family} demo sign-in failed: HTTP {response.status}'
                page = context.new_page()
                page.on('pageerror', lambda error: errors.append(str(error)))
                for route_path in routes:
                    page.goto(base + route_path, wait_until='domcontentloaded')
                    page.locator('.public-root, .app-frame, main').first.wait_for()
                    page.locator('.skeleton').first.wait_for(state='hidden', timeout=20000)
                    if family == 'firm':
                        # Shell/session and workspace requests settle separately; the real
                        # dashboard appears only after its data and mount effects are ready.
                        page.locator('.kpi-card').first.wait_for()
                    assert page.locator('.project-watermark').count() == 1
                    assert page.locator('.project-attribution').count() == 1
                    assert page.locator('.project-attribution-provider').count() == 1
                    assert page.locator('.project-attribution-contact').count() == 1
                    if email:
                        assert urlparse(page.url).path != '/login', f'{family} unexpectedly redirected to login'
                    for width in [360, 768, 1280, 1920]:
                        page.set_viewport_size({'width': width, 'height': 900})
                        for theme in ['light', 'dark']:
                            page.evaluate('(dark)=>document.documentElement.classList.toggle("dark",dark)', theme == 'dark')
                            page.evaluate('window.scrollTo(0,0)')
                            page.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
                            mark = page.locator('.project-watermark')
                            assert mark.inner_text() == 'mydesignnexus'
                            assert mark.get_attribute('aria-hidden') == 'true'
                            mark_box = mark.bounding_box()
                            assert mark_box and mark_box['y'] == 0 and mark_box['height'] == 24
                            assert mark.evaluate('(el)=>getComputedStyle(el).pointerEvents') == 'none'
                            for header in page.locator('.topbar, .portal-nav, .public-nav, .sidebar').all():
                                box = header.bounding_box()
                                if box and box['x'] >= 0 and box['width'] > 0:
                                    assert box['y'] >= 24, f'{family} header intersects attribution strip'
                            provider = page.locator('.project-attribution-provider')
                            provider.click(trial=True, timeout=10000)
                            assert provider.get_attribute('href') == 'https://www.mydesignnexus.in/'
                            assert provider.get_attribute('target') == '_blank'
                            assert set(provider.get_attribute('rel').split()) >= {'noopener', 'noreferrer'}
                            assert 'opens in a new tab' in provider.get_attribute('aria-label')
                            provider_box = provider.bounding_box()
                            assert provider_box and provider_box['height'] >= 44 and provider_box['x'] >= 0 and provider_box['x'] + provider_box['width'] <= width
                            provider_hit = provider.evaluate('(el)=>{const r=el.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {reachable:hit?.closest("a")===el,rect:r.toJSON(),hitTag:hit?.tagName,hitClass:hit?.className}}')
                            if not provider_hit['reachable']:
                                page.screenshot(path='/home/ubuntu/video-work/branding-layout-failure.png')
                            assert provider_hit['reachable'], {'family': family, 'width': width, 'theme': theme, 'hit': provider_hit}

                            contact = page.locator('.project-attribution-contact')
                            contact.click(trial=True, timeout=10000)
                            assert contact.get_attribute('href') == 'https://wa.me/918861241984'
                            assert contact.get_attribute('target') == '_blank'
                            assert set(contact.get_attribute('rel').split()) >= {'noopener', 'noreferrer'}
                            assert contact.inner_text().strip() == 'Contact us on WhatsApp: +91 8861 241984'
                            contact_label = contact.get_attribute('aria-label')
                            assert 'Contact us on WhatsApp' in contact_label
                            assert '+91 8861 241984' in contact_label
                            assert 'opens in a new tab' in contact_label
                            contact_box = contact.bounding_box()
                            assert contact_box and contact_box['height'] >= 44 and contact_box['x'] >= 0 and contact_box['x'] + contact_box['width'] <= width
                            contact_hit = contact.evaluate('(el)=>{const r=el.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {reachable:hit?.closest("a")===el,rect:r.toJSON(),hitTag:hit?.tagName,hitClass:hit?.className}}')
                            assert contact_hit['reachable'], {'family': family, 'width': width, 'theme': theme, 'hit': contact_hit}
                            for sticky in page.locator('.topbar, .portal-nav').all():
                                rect = sticky.bounding_box()
                                if rect and rect['y'] + rect['height'] > 24:
                                    assert rect['y'] >= 24, f'{family} sticky header intersects watermark after scrolling'
                            nav = page.locator('.bottom-nav')
                            if width == 360 and nav.count() and nav.is_visible():
                                assert contact_box['y'] + contact_box['height'] <= nav.bounding_box()['y'], 'Credit hidden by mobile navigation'
                            page.keyboard.press('Tab')
                            provider.focus()
                            assert provider.evaluate('(el)=>document.activeElement===el && el.matches(":focus-visible") && getComputedStyle(el).outlineStyle!=="none"')
                            contact.focus()
                            assert contact.evaluate('(el)=>document.activeElement===el && el.matches(":focus-visible") && getComputedStyle(el).outlineStyle!=="none"')
                            page.mouse.move(0, 0)
                            colors = provider.evaluate('(el)=>({link:getComputedStyle(el).color,text:getComputedStyle(el.parentElement).color,bg:getComputedStyle(el.parentElement).backgroundColor})')
                            contact_colors = contact.evaluate('(el)=>({link:getComputedStyle(el).color,text:getComputedStyle(el.parentElement).color,bg:getComputedStyle(el.parentElement).backgroundColor})')
                            ratios = {
                                'provider': contrast(colors['link'], colors['bg']),
                                'contact': contrast(contact_colors['link'], contact_colors['bg']),
                                'credit': contrast(colors['text'], colors['bg']),
                            }
                            assert min(ratios.values()) >= 4.5, ratios
                            cases.append({'family': family, 'route': route_path, 'width': width, 'theme': theme,
                                          'passed': True, 'contrast': ratios})
                    axe_paths = list((ROOT / 'node_modules/.pnpm').glob('axe-core@*/node_modules/axe-core/axe.min.js'))
                    if axe_paths:
                        page.add_script_tag(path=str(axe_paths[0]))
                        violations = page.evaluate('async()=>{const result=await axe.run({include:[[".project-attribution"]]});return result.violations.map(v=>({id:v.id,impact:v.impact}))}')
                        assert not any(v['impact'] in ['serious', 'critical'] for v in violations), violations
                        axe_results.append({'family': family, 'route': route_path, 'violations': violations})
                    print(f'PASS {family} {route_path}: requested branding, four widths, two themes, provider/contact links, focus, contrast and clearance.', flush=True)
                    if family == 'public' and route_path == '/login':
                        # Capture only the new component, never administration rows or user records.
                        page.locator('.project-attribution').screenshot(path=str(EVIDENCE / 'branding-credit-dark.png'))
                context.close()
            browser.close()
        assert not errors, errors
        assert not blocked, blocked
    finally:
        EVIDENCE.mkdir(parents=True, exist_ok=True)
        (EVIDENCE / 'project-branding-browser.json').write_text(json.dumps({
            'scope': 'Requested attribution only, not full original production acceptance',
            'cases': cases, 'passed': len(cases), 'expected': 56,
            'pageErrors': errors, 'blockedBusinessWrites': blocked, 'scopedAxe': axe_results,
            'blockedPreviewTelemetryPosts': len(blocked_telemetry),
            'demoSignIns': 3, 'financialMutations': 0,
        }, indent=2) + '\n')
    assert len(cases) == 56
    print('Completed 56 route-family/theme/width attribution cases; no business mutations.', flush=True)


if __name__ == '__main__':
    main()
