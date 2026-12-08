#!/usr/bin/env python3
# Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
"""Prepare narration-aligned chapters/captions, then assemble genuine captured clips.

python3 scripts/assemble-product-video.py --prepare
python3 scripts/assemble-product-video.py
Media stays outside Git; managed public storage owns browser delivery.
"""
import argparse
import json
import math
import os
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
WORK = Path(os.environ.get('VIDEO_WORK_DIR', '/home/ubuntu/video-work'))
DELIVERY = Path('/home/ubuntu/deliverables')
DELIVERY.mkdir(parents=True, exist_ok=True)
STORY_PATH = ROOT / 'docs/product-video/narration.json'


def probe(path):
    return json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', str(path)]))


def normalized(text):
    return re.sub(r'[^a-z0-9 ]', '', text.lower()).strip()


def stamp(seconds, comma=False):
    total = round(seconds * 1000)
    hours, total = divmod(total, 3600000)
    minutes, total = divmod(total, 60000)
    seconds, millis = divmod(total, 1000)
    return f'{hours:02}:{minutes:02}:{seconds:02}{"," if comma else "."}{millis:03}'


def prepare():
    story = json.loads(STORY_PATH.read_text() if STORY_PATH.exists() else (WORK / 'story.json').read_text())
    transcripts = sorted(WORK.glob('lekka-product-narration_transcription_*.json'))
    if not transcripts:
        raise RuntimeError('Transcribe the actual narration once before assembling.')
    transcript = json.loads(transcripts[-1].read_text())
    segments = transcript['segments']
    duration = float(probe(WORK / 'lekka-product-narration.wav')['format']['duration'])
    for index, shot in enumerate(story):
        if index == 0:
            shot['start'] = 0
            continue
        prefix = ' '.join(normalized(shot['text']).split()[:4])
        found = next((s for s in segments if normalized(s['text']).startswith(prefix)), None)
        if found is None:
            raise RuntimeError(f'Cannot align narration paragraph: {prefix}')
        shot['start'] = round(float(found['start']), 3)
    source_starts = [shot['start'] for shot in story]
    chapter_pause = 1.5
    for index, shot in enumerate(story):
        shot['sourceStart'] = source_starts[index]
        shot['sourceEnd'] = source_starts[index + 1] if index + 1 < len(story) else duration
        shot['pauseAfter'] = chapter_pause if index + 1 < len(story) else 3
        shot['start'] = round(source_starts[index] + index * chapter_pause, 3)
        shot['duration'] = round(shot['sourceEnd'] - shot['sourceStart'] + shot['pauseAfter'], 3)
        shot['end'] = round(shot['start'] + shot['duration'], 3)
    timeline = {'duration': story[-1]['end'], 'audioDuration': duration, 'outroHold': 3, 'chapterPause': chapter_pause, 'chapters': story}
    (WORK / 'timeline.json').write_text(json.dumps(timeline, indent=2) + '\n')
    caption_lines = ['WEBVTT', '']
    srt_lines = []
    replacements = [('Lekha', 'Lekka'), ('GSTR2B', 'GSTR-2B'), ('GSTR3B', 'GSTR-3B')]
    counter = 0
    for segment in segments:
        text = segment['text'].strip()
        for before, after in replacements:
            text = text.replace(before, after)
        words = text.split()
        groups = [words[i:i+11] for i in range(0, len(words), 11)]
        start, end = float(segment['start']), float(segment['end'])
        chapter_index = max(i for i, source_start in enumerate(source_starts) if source_start <= start + .001)
        offset = chapter_index * chapter_pause
        timed_words = [word for word in transcript['words'] if start - .002 <= float(word['start']) < end - .002]
        total = sum(len(g) for g in groups)
        used = 0
        for group in groups:
            first_word = used
            a = start + (end - start) * used / total + offset
            used += len(group)
            b = start + (end - start) * used / total + offset
            if len(timed_words) == total:
                a = float(timed_words[first_word]['start']) + offset
                b = min(end, float(timed_words[used - 1]['end']) + .1) + offset
            counter += 1
            line = ' '.join(group)
            caption_lines += [str(counter), f'{stamp(a)} --> {stamp(b)}', line, '']
            srt_lines += [str(counter), f'{stamp(a, True)} --> {stamp(b, True)}', line, '']
    (DELIVERY / 'Lekka-Close-Product-Walkthrough.en.vtt').write_text('\n'.join(caption_lines).rstrip() + '\n')
    (DELIVERY / 'Lekka-Close-Product-Walkthrough.en.srt').write_text('\n'.join(srt_lines).rstrip() + '\n')
    chapter_lines = ['WEBVTT', '']
    for shot in story:
        chapter_lines += [f'{stamp(shot["start"])} --> {stamp(shot["end"])}', shot['title'], '']
    (DELIVERY / 'Lekka-Close-Product-Walkthrough.chapters.vtt').write_text('\n'.join(chapter_lines).rstrip() + '\n')
    print(json.dumps({'duration': timeline['duration'], 'captions': counter, 'chapters': [{'id': x['id'], 'start': x['start'], 'duration': x['duration']} for x in story]}, indent=2), flush=True)
    return timeline


def assemble(timeline, reuse_cuts=False):
    clips = []
    for shot in timeline['chapters']:
        source = WORK / f'{shot["id"]}.mp4'
        if not source.exists():
            raise RuntimeError(f'Missing actual screen capture: {source.name}')
        actual = float(probe(source)['format']['duration'])
        if actual + .05 < shot['duration']:
            raise RuntimeError(f'Capture is too short; recapture {source.name}, do not silently loop it.')
        output = WORK / f'{shot["id"]}-cut.mp4'
        if reuse_cuts and shot['id'] != '11-administration' and output.exists() and output.stat().st_mtime >= source.stat().st_mtime:
            clips.append(output)
            print(f'Reusing already-verified unchanged screen chapter {shot["id"]}', flush=True)
            continue
        filters = 'fps=30,format=yuv420p'
        if shot['id'] == '11-administration':
            # Genuine footage is preserved; only the unrelated non-demo organisation row is redacted.
            filters = 'split[main][private];[private]crop=1376:84:32:499,boxblur=luma_radius=32:luma_power=4:chroma_radius=16:chroma_power=4[redacted];[main][redacted]overlay=32:499,fps=30,format=yuv420p'
        print(f'Encoding actual screen chapter {shot["id"]}', flush=True)
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(source), '-t', str(shot['duration']), '-an', '-vf', filters, '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-g', '60', '-movflags', '+faststart', str(output)], check=True)
        clips.append(output)
    concat = WORK / 'video-concat.txt'
    concat.write_text(''.join(f"file '{path}'\n" for path in clips))
    metadata = WORK / 'chapters.ffmetadata'
    metadata.write_text(';FFMETADATA1\ntitle=Lekka Close — Product walkthrough\ncomment=Actual screen recording of fictional demo data. Drafts only; no filing.\n' + ''.join(f'[CHAPTER]\nTIMEBASE=1/1000\nSTART={round(s["start"]*1000)}\nEND={round(s["end"]*1000)}\ntitle={s["title"]}\n' for s in timeline['chapters']))
    final = DELIVERY / 'Lekka-Close-Product-Walkthrough.mp4'
    print('Muxing the recorded UI, narration, optional captions and chapters', flush=True)
    count = len(timeline['chapters'])
    audio_filters = [f'[1:a]asplit={count}' + ''.join(f'[a{i}]' for i in range(count))]
    for index, shot in enumerate(timeline['chapters']):
        audio_filters.append(f'[a{index}]atrim=start={shot["sourceStart"]}:end={shot["sourceEnd"]},asetpts=PTS-STARTPTS,apad=pad_dur={shot["pauseAfter"]}[c{index}]')
    audio_filters.append(''.join(f'[c{i}]' for i in range(count)) + f'concat=n={count}:v=0:a=1,loudnorm=I=-16:TP=-1.5:LRA=11[audio]')
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(concat), '-i', str(WORK / 'lekka-product-narration.wav'), '-i', str(DELIVERY / 'Lekka-Close-Product-Walkthrough.en.srt'), '-i', str(metadata), '-filter_complex', ';'.join(audio_filters), '-map', '0:v:0', '-map', '[audio]', '-map', '2:s:0', '-map_metadata', '3', '-map_chapters', '3', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-c:s', 'mov_text', '-metadata:s:s:0', 'language=eng', '-t', str(timeline['duration']), '-movflags', '+faststart', str(final)], check=True)
    poster = DELIVERY / 'Lekka-Close-Product-Walkthrough-poster.webp'
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-ss', '2', '-i', str(final), '-frames:v', '1', '-c:v', 'libwebp', '-quality', '88', str(poster)], check=True)
    (WORK / 'final-probe.json').write_text(json.dumps(probe(final), indent=2) + '\n')
    print(f'Final playable screen recording: {final}', flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--prepare', action='store_true')
    parser.add_argument('--reuse-cuts', action='store_true', help='Reuse verified unchanged chapters; always rerender the privacy-redacted admin chapter.')
    args = parser.parse_args()
    timeline = prepare()
    if not args.prepare:
        assemble(timeline, reuse_cuts=args.reuse_cuts)


if __name__ == '__main__':
    main()
