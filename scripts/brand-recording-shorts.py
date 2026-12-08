#!/usr/bin/env python3
# Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus.
"""Brand the two historical delivered recordings, preserving original pixels/actions.

Originals come from the immutable prior checkpoint, not a previously branded output.
No browser or business mutation is performed. New narration is never cut short.
"""
import hashlib
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
WORK = Path('/home/ubuntu/video-work/contact-update')
DELIVERY = Path('/home/ubuntu/deliverables')
HISTORICAL_COMMIT = 'f529086498d2b85639315fdcbfbae85f2317dc91'
FONT = '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf'
SOURCES = [
    ('landing-scroll-walkthrough', 'landing-short.wav', 'Lekka-Close-Landing-Walkthrough-mydesignnexus'),
    ('matching-decision', 'matching-short.wav', 'Lekka-Close-Matching-Demonstration-mydesignnexus'),
]


def probe(path):
    return json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', str(path)]))


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    WORK.mkdir(parents=True, exist_ok=True)
    credit = WORK / 'short-provider-credit.txt'
    contact = WORK / 'short-whatsapp-contact.txt'
    credit.write_text('Designed and developed by https://www.mydesignnexus.in/')
    contact.write_text('Contact us on WhatsApp: +91 8861 241984')
    entries = []
    for name, audio_name, stem in SOURCES:
        original = WORK / f'historical-{name}.mp4'
        original.write_bytes(subprocess.check_output(['git', 'show', f'{HISTORICAL_COMMIT}:docs/recordings/{name}.mp4'], cwd=ROOT))
        audio = WORK / audio_name
        source_info, audio_info = probe(original), probe(audio)
        source_duration = float(source_info['format']['duration'])
        speech_duration = float(audio_info['format']['duration'])
        duration = max(source_duration, speech_duration + .7)
        hold = max(0, duration - source_duration)
        target = DELIVERY / f'{stem}.mp4'
        timing_map = []
        timing_effects = []
        if name == 'landing-scroll-walkthrough':
            transcript = json.loads(sorted(WORK.glob('short-narrations_transcription_*.json'))[-1].read_text())
            words = transcript['words']
            def onset(value):
                return next(w['start'] for w in words if w['text'].lower().strip('.,') == value)
            # Source scene joins were reviewed in the actual historical footage.
            source_points = [0, 1, 4, 8, source_duration]
            output_points = [0, onset('month-end') - .45, onset('these') - .45,
                             onset('drafts') - .45, duration]
            expression = 'T'
            for index in reversed(range(len(source_points) - 1)):
                a, b = source_points[index:index + 2]
                x, y = output_points[index:index + 2]
                speed = (y - x) / (b - a)
                expression = f'if(lt(T,{b:.9f}),(T-{a:.9f})*{speed:.9f}+{x:.9f},{expression})'
            timing_effects = [f"setpts='({expression})/TB'"]
            timing_map = [{'source': a, 'output': b} for a, b in zip(source_points, output_points)]
            hold = 0
        effects = timing_effects + [f'tpad=stop_mode=clone:stop_duration={hold:.6f}',
                   'pad=iw:ih+104:0:48:color=0xF6F5F1',
                   f'drawtext=fontfile={FONT}:text=mydesignnexus:fontsize=20:fontcolor=0x15171C:x=(w-tw)/2:y=3',
                   f'drawtext=fontfile={FONT}:textfile={credit}:fontsize=14:fontcolor=0x5B606A:x=(w-tw)/2:y=28',
                   f'drawtext=fontfile={FONT}:textfile={contact}:fontsize=20:fontcolor=0x1F3C88:x=(w-tw)/2:y=h-37',
                   'fps=30,format=yuv420p']
        print(f'Branding and narrating {name}; preserving every original action.', flush=True)
        subprocess.run(['ffmpeg', '-v', 'warning', '-y', '-i', str(original), '-i', str(audio),
                        '-vf', ','.join(effects), '-af', 'apad,loudnorm=I=-16:TP=-1.5:LRA=11',
                        '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'libx264', '-preset', 'fast',
                        '-crf', '20', '-threads', '4', '-c:a', 'aac', '-b:a', '128k',
                        '-t', f'{duration:.6f}', '-metadata', 'artist=mydesignnexus',
                        '-metadata', 'comment=Designed and developed by https://www.mydesignnexus.in/ | Contact us on WhatsApp +91 8861 241984',
                        '-movflags', '+faststart', str(target)], check=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-i', str(target), '-f', 'null', '-'], check=True)
        final = probe(target)
        entries.append({'source': name + '.mp4', 'historicalCheckpoint': HISTORICAL_COMMIT,
                        'sourceSha256': sha(original), 'sourceDuration': source_duration,
                        'speechDuration': speech_duration, 'closingFrameHold': hold,
                        'filename': target.name, 'bytes': target.stat().st_size,
                        'sha256': sha(target), 'duration': float(final['format']['duration']),
                        'originalActionsUnchanged': True, 'fullDecode': 'passed',
                        'speechAlignedSourceTimingMap': timing_map,
                        'watermark': 'mydesignnexus', 'contact': '+91 8861 241984'})
    (ROOT / 'docs/product-video/short-recordings-manifest.json').write_text(json.dumps(entries, indent=2) + '\n')
    print(json.dumps(entries, indent=2), flush=True)


if __name__ == '__main__':
    main()
