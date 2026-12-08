#!/usr/bin/env python3
# Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus.
"""Add the requested wordmark to the approved, already-redacted real screen recording.

No new UI is generated. Never substitute raw administration footage for this master.
The original movie stays intact; picture alone is re-encoded and existing audio/subtitles
are copied. Run after assemble-product-video.py and the privacy review/manifest update.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
DELIVERABLES = Path('/home/ubuntu/deliverables')
APPROVED_MASTER_SHA256 = '263836c8bee99ae30b6b0aa10b925cd0df95b854f234619a724969bd45161653'
WATERMARK = 'mydesignnexus'
CREDIT = 'Designed and developed by https://www.mydesignnexus.in/'
FONT = Path('/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf')


def run(*args):
    return subprocess.run(args, check=True, capture_output=True).stdout


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def probe(path):
    return json.loads(run('ffprobe', '-v', 'error', '-show_streams', '-show_chapters',
                          '-show_format', '-of', 'json', str(path)))


def content_hash(path, kind):
    # Compare elementary audio bytes and decoded caption text, not MP4 container bytes.
    if kind == 'audio':
        data = run('ffmpeg', '-v', 'error', '-i', str(path), '-map', '0:a:0',
                   '-c:a', 'copy', '-f', 'adts', '-')
    else:
        data = run('ffmpeg', '-v', 'error', '-i', str(path), '-map', '0:s:0', '-f', 'srt', '-')
    return hashlib.sha256(data).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input', type=Path, default=DELIVERABLES / 'Lekka-Close-Product-Walkthrough.mp4')
    parser.add_argument('--output', type=Path, default=DELIVERABLES / 'Lekka-Close-Product-Walkthrough-mydesignnexus.mp4')
    args = parser.parse_args()
    source, target = args.input.resolve(), args.output.resolve()
    if source == target:
        raise ValueError('Keep the original privacy-redacted master unchanged.')
    if digest(source) != APPROVED_MASTER_SHA256:
        raise ValueError('Input is not the inspected privacy-redacted master. Review a new master before updating this allowlist.')
    if not FONT.is_file():
        raise FileNotFoundError(FONT)
    original = probe(source)
    target.parent.mkdir(parents=True, exist_ok=True)
    # Top-centre header whitespace: away from ledger figures, captions and native controls.
    effect = (f'drawtext=fontfile={FONT}:text={WATERMARK}:fontsize=20:'
              'fontcolor=0x5B606A:box=1:boxcolor=0xF6F5F1:boxborderw=4:'
              'x=(w-tw)/2:y=8')
    print('Rendering the requested wordmark onto the verified redacted master.', flush=True)
    subprocess.run([
        'ffmpeg', '-y', '-v', 'warning', '-nostats', '-stats_period', '10',
        '-i', str(source), '-map', '0:v:0', '-map', '0:a:0', '-map', '0:s:0',
        '-map_metadata', '0', '-map_chapters', '0', '-vf', effect,
        '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-threads', '4',
        '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-c:s', 'copy',
        '-metadata', f'artist={WATERMARK}', '-metadata', f'comment={CREDIT}',
        '-movflags', '+faststart', '-progress', 'pipe:1', str(target)
    ], check=True)
    updated = probe(target)
    video_before = next(s for s in original['streams'] if s['codec_type'] == 'video')
    video_after = next(s for s in updated['streams'] if s['codec_type'] == 'video')
    for key in ['width', 'height', 'avg_frame_rate', 'nb_frames']:
        assert video_before[key] == video_after[key], (key, video_before[key], video_after[key])
    assert original['chapters'] == updated['chapters'], 'Embedded chapter timing changed.'
    assert original['format']['duration'] == updated['format']['duration'], 'Movie timing changed.'
    comparisons = {}
    for kind in ['audio', 'captions']:
        before, after = content_hash(source, kind), content_hash(target, kind)
        assert before == after, f'{kind} content changed.'
        comparisons[kind] = {'sha256': after, 'unchanged': True}
    # A full decode checks picture/audio integrity without publishing any intermediate clip.
    subprocess.run(['ffmpeg', '-v', 'error', '-i', str(target), '-map', '0:v:0',
                    '-map', '0:a:0', '-f', 'null', '-'], check=True)
    poster = target.with_name(target.stem + '-poster.webp')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', '4', '-i', str(target),
                    '-frames:v', '1', '-c:v', 'libwebp', '-quality', '90', str(poster)], check=True)
    evidence = {
        'watermark': WATERMARK, 'credit': CREDIT,
        'source': {'filename': source.name, 'sha256': digest(source), 'privacyRedacted': True},
        'durationSeconds': float(updated['format']['duration']),
        'width': video_after['width'], 'height': video_after['height'],
        'fps': video_after['avg_frame_rate'], 'frameCount': int(video_after['nb_frames']),
        'chapterCount': len(updated['chapters']), 'chapterTimingUnchanged': True,
        'streamsPreserved': comparisons, 'fullDecode': 'passed',
        'position': 'top-centre header whitespace, y=8, 20px local Noto Sans',
        'files': [{'filename': p.name, 'bytes': p.stat().st_size, 'sha256': digest(p)} for p in [target, poster]],
    }
    out = ROOT / 'docs/product-video/branded-manifest.json'
    out.write_text(json.dumps(evidence, indent=2) + '\n')
    print(json.dumps(evidence, indent=2), flush=True)


if __name__ == '__main__':
    main()
