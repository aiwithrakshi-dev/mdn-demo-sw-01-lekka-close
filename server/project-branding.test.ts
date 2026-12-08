// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus.

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PROJECT_BRANDING } from '../shared/branding';
import { APP_NAME } from '../shared/lekka';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');

describe('project-wide requested attribution', () => {
  it('uses the exact provider name and HTTPS destination without renaming the product', () => {
    expect(PROJECT_BRANDING).toEqual({
      watermark: 'mydesignnexus',
      credit: 'Designed and developed by',
      url: 'https://www.mydesignnexus.in/',
      contactLabel: 'Contact us on WhatsApp',
      contactPhone: '+91 8861 241984',
      contactUrl: 'https://wa.me/918861241984',
    });
    expect(APP_NAME).toBe('Lekka Close');
  });

  it('mounts one shared attribution outside routed loading and error content', () => {
    const app = read('client/src/App.tsx');
    expect(app).toContain('</BrowserRouter></ErrorBoundary><ProjectAttribution/></>');
    expect(app.match(/<ProjectAttribution\s*\//g)).toHaveLength(1);
  });

  it('keeps the decorative watermark out of the tab order and provides safe, distinct external links', () => {
    const component = read('client/src/components/ui/ProjectAttribution.tsx');
    expect(component).toContain('className="project-watermark" aria-hidden="true"');
    expect(component).toContain('className="project-attribution-provider"');
    expect(component).toContain('className="project-attribution-contact"');
    expect(component).toContain('href={PROJECT_BRANDING.url}');
    expect(component).toContain('href={PROJECT_BRANDING.contactUrl}');
    expect(component).toContain('target="_blank"');
    expect(component).toContain('rel="noopener noreferrer"');
    expect(component).toContain('opens in a new tab');
    expect(component).toContain('aria-label="Design and development attribution"');
    const accessibleLabel = component.match(/aria-label=\{`([\s\S]*?)`\}/)?.[1];
    expect(accessibleLabel).toContain('${PROJECT_BRANDING.url}');
    expect(component).toContain('${PROJECT_BRANDING.contactLabel}: ${PROJECT_BRANDING.contactPhone}');
    expect(component).toContain('{PROJECT_BRANDING.contactLabel}: {PROJECT_BRANDING.contactPhone}');
    expect(component).toContain('role="note"');
    expect(component).not.toContain('<footer');
  });

  it('uses themed tokens, input-transparent layering and a normal-flow, mobile-safe footer', () => {
    const css = read('client/src/styles/project-branding.css');
    expect(css).toContain('pointer-events: none');
    expect(css).toContain('z-index: 45');
    expect(css).toContain('var(--paper)');
    expect(css).toContain('var(--ink-2)');
    expect(css).toContain('var(--text-label)');
    expect(css).toContain('min-block-size: 2.75rem');
    expect(css).toContain('env(safe-area-inset-bottom)');
    expect(css).toContain('body .topbar,');
    expect(css).toContain('padding-block-start: var(--s6)');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('overflow-wrap: anywhere');
    expect(css).toContain('white-space: normal');
    expect(css.match(/\.project-attribution \{([^}]+)\}/)?.[1]).not.toContain('position: fixed');
  });

  it('brands only the verified redacted video master and preserves narration, chapters and captions', () => {
    const script = read('scripts/watermark-product-video.py');
    expect(script).toContain('263836c8bee99ae30b6b0aa10b925cd0df95b854f234619a724969bd45161653');
    expect(script).toContain("'-c:a', 'copy', '-c:s', 'copy'");
    expect(script).toContain("'-map_chapters', '0'");
    expect(script).toContain("WATERMARK = 'mydesignnexus'");
    expect(script).toContain("original['chapters'] == updated['chapters']");
  });
});
