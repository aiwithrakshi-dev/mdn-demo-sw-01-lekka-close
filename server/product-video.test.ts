// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { productVideo } from '../client/src/features/product-video-data';

type Timeline = {
  duration: number;
  audioDuration: number;
  chapters: { id: string; title: string; text: string; start: number; end: number }[];
};

type NarrationChapter = { id: string; title: string; text: string };

const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const timeline = JSON.parse(read('docs/product-video/feature-tour-timeline.json')) as Timeline;
const narration = JSON.parse(read('docs/product-video/feature-tour-narration.json')) as NarrationChapter[];

function closeEnough(actual: number, expected: number, tolerance = 0.000001) {
  return Math.abs(actual - expected) <= tolerance;
}

describe('complete feature-tour delivery contract', () => {
  it('keeps the walkthrough immediately after the existing hero', () => {
    const landing = read('client/src/features/Public.tsx');
    expect(landing).toMatch(/<LandingLedger\/>\s*<\/section>\s*<ProductWalkthrough\/>/);
    expect(landing.indexOf('<ProductWalkthrough/>')).toBeLessThan(landing.indexOf('className="public-scroll-cue"'));
  });

  it('connects immutable managed media and a captured poster without temporary signed URLs', () => {
    expect(productVideo.src).toMatch(/^\/manus-storage\/public\/.*\.mp4$/);
    expect(productVideo.poster).toMatch(/^\/manus-storage\/public\/.*\.webp$/);
    expect(JSON.stringify(productVideo)).not.toMatch(/X-Amz-|[?&]token=|127\.0\.0\.1|product-walkthrough\.mp4/);
  });

  it('uses native accessible controls without autoplay or eager media download', () => {
    const component = read('client/src/features/ProductWalkthrough.tsx');
    const tag = component.match(/<video[\s\S]*?>/)?.[0] ?? '';
    expect(tag).toContain('src={productVideo.src}');
    expect(tag).toContain('controls');
    expect(tag).toContain('playsInline');
    expect(tag).toContain('preload="none"');
    expect(tag).toContain('aria-label=');
    expect(tag).not.toMatch(/autoPlay|autoplay/);
  });

  it('loads metadata only after explicit chapter or retry interaction', () => {
    const component = read('client/src/features/ProductWalkthrough.tsx');
    expect(component).toContain("video.preload = 'metadata'");
    expect(component).toContain('pendingSeekRef.current = time');
    expect(component).toContain('onLoadedMetadata={handleLoadedMetadata}');
    expect(component).toContain('role="group" aria-label="Complete feature tour chapters"');
    expect(component).toContain('aria-current=');
    expect(component).not.toContain('aria-label={`Play from');
    expect(component).not.toContain('aria-label={`${chapter.title}');
  });

  it('uses the requested same-origin English captions and chapter tracks', () => {
    expect(productVideo.captions).toBe('/captions/lekka-close-feature-tour.en.vtt');
    expect(productVideo.chapters).toBe('/captions/lekka-close-feature-tour.chapters.vtt');
    for (const path of [productVideo.captions, productVideo.chapters]) {
      const track = read(`client/public${path}`);
      expect(track.startsWith('WEBVTT\n')).toBe(true);
      expect(track).toMatch(/\d{2}:\d{2}:\d{2}\.\d{3} --> \d{2}:\d{2}:\d{2}\.\d{3}/);
      expect(track).not.toMatch(/\/q\/[A-Za-z0-9_-]{16,}/);
    }
    const chapterTrack = read(`client/public${productVideo.chapters}`);
    expect((chapterTrack.match(/--> /g) ?? [])).toHaveLength(30);
    expect(chapterTrack).toContain('Welcome and demo boundaries');
    expect(chapterTrack).toContain('mydesignnexus and WhatsApp contact');
  });

  it('matches all thirty chapter ids, titles, frame-quantized starts, and final duration', () => {
    expect(timeline.chapters).toHaveLength(30);
    expect(narration).toHaveLength(30);
    expect(productVideo.chapterItems).toHaveLength(30);
    expect(productVideo.chapterItems.map(chapter => chapter.id)).toEqual(timeline.chapters.map(chapter => chapter.id));
    expect(productVideo.chapterItems.map(chapter => chapter.title)).toEqual(timeline.chapters.map(chapter => chapter.title));
    expect(productVideo.chapterItems.map(chapter => chapter.time)).toEqual(timeline.chapters.map(chapter => chapter.start));
    expect(productVideo.chapterItems.map(chapter => chapter.end)).toEqual(timeline.chapters.map(chapter => chapter.end));
    expect(productVideo.chapterItems[0]?.time).toBe(0);
    expect(productVideo.chapterItems.at(-1)?.end).toBe(timeline.duration);
    expect(closeEnough(timeline.duration, 401.566666667)).toBe(true);
    expect(productVideo.durationSeconds).toBe(timeline.duration);
    expect(productVideo.durationLabel.toLowerCase()).toContain('6 min 42 s');
  });

  it('preserves every narration chapter as the full transcript and states safe demo boundaries', () => {
    const expectedTranscript = narration.map(chapter => chapter.text).join('\n\n');
    expect(productVideo.transcript).toBe(expectedTranscript);
    expect(productVideo.transcript.length).toBeGreaterThan(6000);
    expect(productVideo.transcript).toMatch(/drafts for professional review/i);
    expect(productVideo.transcript).toMatch(/never files returns/i);
    expect(productVideo.transcript).toMatch(/no real client messages/i);
    expect(productVideo.transcript).toMatch(/delivery.*simulated/i);
    expect(productVideo.transcript).toMatch(/not evidence of executed automation/i);
    expect(productVideo.transcript).toMatch(/without uploading or changing a document/i);
  });

  it('keeps large binaries out of the committed client public directory and exposes recovery', () => {
    expect(fileURLToPath(root)).toContain('lekkaclose');
    const component = read('client/src/features/ProductWalkthrough.tsx');
    expect(component).toContain('onError={() => setVideoError(true)}');
    expect(component).toContain('Retry load');
    expect(component).toContain('download');
    expect(component).toContain('Read the complete transcript');
    expect(productVideo.src).not.toMatch(/^\/(?:video|media|assets)\//);
  });
});
