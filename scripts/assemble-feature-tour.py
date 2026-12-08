#!/usr/bin/env python3
# Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
"""Prepare and assemble the genuine 30-chapter Lekka Close feature tour.

Preparation uses the actual native ASR word timestamps; it never invents
word timings.  Assembly consumes only the new per-chapter captures in
/home/ubuntu/video-work/contact-update and fails closed when capture evidence
or media is missing.

Usage:
    python3 scripts/assemble-feature-tour.py --prepare
    python3 scripts/assemble-feature-tour.py --assemble

Final assembly requires complete, privacy-checked genuine capture evidence.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import re
import shlex
import subprocess
import sys
import time
from pathlib import Path
from typing import Any, Iterable


ROOT = Path(__file__).resolve().parents[1]
WORK = Path(os.environ.get("FEATURE_TOUR_WORK_DIR", "/home/ubuntu/video-work/contact-update"))
DELIVERY = Path("/home/ubuntu/deliverables")
NARRATION_PATH = ROOT / "docs/product-video/feature-tour-narration.json"
WAV_PATH = WORK / "feature-tour-narration.wav"
TIMELINE_PATH = WORK / "feature-tour-timeline.json"
DOCS_TIMELINE_PATH = ROOT / "docs/product-video/feature-tour-timeline.json"
EVIDENCE_PATH = WORK / "feature-capture-evidence.json"
FINAL = DELIVERY / "Lekka-Close-Complete-Feature-Tour-mydesignnexus.mp4"
VTT = DELIVERY / "Lekka-Close-Complete-Feature-Tour.en.vtt"
SRT = DELIVERY / "Lekka-Close-Complete-Feature-Tour.en.srt"
CHAPTER_VTT = DELIVERY / "Lekka-Close-Complete-Feature-Tour.chapters.vtt"
POSTER = DELIVERY / "Lekka-Close-Complete-Feature-Tour-mydesignnexus-poster.webp"
MANIFEST_PATH = ROOT / "docs/product-video/feature-tour-manifest.json"

FPS = 30
SPEECH_LEAD = 0.5
SPEECH_HOLD = 0.7
BOUNDARY_SAFETY = 0.12
FFMPEG_THREADS = 4


def log(message: str) -> None:
    print(message, flush=True)


def run_checked(command: list[str], label: str, progress: bool = False) -> None:
    """Run a command and report short progress rather than going silent."""
    if not progress:
        subprocess.run(command, check=True)
        return

    progress_command = list(command)
    progress_command[1:1] = ["-progress", "pipe:1", "-nostats"]
    log(label)
    process = subprocess.Popen(
        progress_command,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        bufsize=1,
    )
    assert process.stdout is not None
    assert process.stderr is not None
    last_report = 0.0
    last_progress = "starting"
    for line in process.stdout:
        line = line.strip()
        if line.startswith("out_time="):
            last_progress = line.split("=", 1)[1]
        elif line == "progress=end":
            last_progress = "done"
        now = time.monotonic()
        if now - last_report >= 2.0 or line == "progress=end":
            log(f"  {label}: {last_progress}")
            last_report = now
    stderr = process.stderr.read()
    return_code = process.wait()
    if return_code:
        detail = stderr.strip()[-4000:]
        raise RuntimeError(f"{label} failed (exit {return_code}){(': ' + detail) if detail else ''}")


def ffprobe(path: Path, count_frames: bool = False) -> dict[str, Any]:
    command = ["ffprobe", "-v", "error"]
    if count_frames:
        command += ["-count_frames"]
    command += ["-show_streams", "-show_format", "-show_chapters", "-of", "json", str(path)]
    try:
        return json.loads(subprocess.check_output(command, text=True))
    except subprocess.CalledProcessError as exc:
        raise RuntimeError(f"ffprobe failed for {path}: {exc}") from exc


def media_duration(path: Path) -> float:
    data = ffprobe(path)
    try:
        return float(data["format"]["duration"])
    except (KeyError, TypeError, ValueError) as exc:
        raise RuntimeError(f"No usable duration in ffprobe output for {path}") from exc


def stamp(seconds: float, comma: bool = False) -> str:
    """Format a WebVTT/SRT timestamp, rounding only at the file boundary."""
    total = max(0, int(round(float(seconds) * 1000)))
    hours, total = divmod(total, 3_600_000)
    minutes, total = divmod(total, 60_000)
    secs, millis = divmod(total, 1000)
    return f"{hours:02}:{minutes:02}:{secs:02}{',' if comma else '.'}{millis:03}"


def frame_ceil(seconds: float) -> int:
    return max(1, int(math.ceil(float(seconds) * FPS - 1e-9)))


def frame_count(seconds: float) -> int:
    """Recover the integer frame count from a duration already quantized to 30 fps."""
    return max(1, int(round(float(seconds) * FPS)))


def frame_seconds(frames: int) -> float:
    # Nine decimals keeps 30 fps frame arithmetic stable in JSON while still
    # producing compact, human-readable timeline values.
    return round(frames / FPS, 9)


def canonical_tokens(text: str) -> list[str]:
    """Normalize narration/ASR words while retaining meaningful spoken order.

    Native ASR may spell Lekka as Lekha and may emit G S T R two B as separate
    words.  These are the only intentional spelling/segmentation equivalences;
    punctuation and case are otherwise ignored for boundary matching.
    """
    raw = re.findall(r"[A-Za-z0-9]+", str(text).lower())
    raw = [
        {
            "two": "2",
            "three": "3",
            "one": "1",
            "four": "4",
            "five": "5",
            "six": "6",
            "seven": "7",
            "eight": "8",
            "nine": "9",
            "zero": "0",
        }.get(token, token)
        for token in raw
    ]
    collapsed: list[str] = []
    index = 0
    while index < len(raw):
        if index + 3 < len(raw) and raw[index : index + 4] == ["g", "s", "t", "r"]:
            collapsed.append("gstr")
            index += 4
            continue
        if index + 2 < len(raw) and raw[index] == "gstr" and raw[index + 2] == "b" and raw[index + 1] in {"2", "3"}:
            collapsed.append(f"gstr{raw[index + 1]}b")
            index += 3
            continue
        token = raw[index]
        if token == "lekha":
            token = "lekka"
        elif token == "cube":
            # Native ASR rendered the chapter-16 phrase "review queue" as
            # "review cube"; keep this narrow, observed homophone explicit.
            token = "queue"
        collapsed.append(token)
        index += 1
    return collapsed


def canonical_display(text: str) -> str:
    """Canonicalize caption text without changing its ASR cue timing."""
    value = str(text).strip()
    value = re.sub(r"\b[Ll]ekha\b", "Lekka", value)
    value = re.sub(r"\bAnnapurna\b", "Annapoorna", value, flags=re.I)
    value = re.sub(r"\bMalna\b", "Malnad", value, flags=re.I)
    value = re.sub(r"\bcube\b", "queue", value, flags=re.I)
    value = re.sub(r"\bG\s*S\s*T\s*R\s*(?:2|two)\s*B\b", "GSTR-2B", value, flags=re.I)
    value = re.sub(r"\bGSTR\s*(?:2|two)\s*B\b", "GSTR-2B", value, flags=re.I)
    value = re.sub(r"\bGSTR\s*2B\b", "GSTR-2B", value, flags=re.I)
    value = re.sub(r"\bG\s*S\s*T\s*R\s*(?:3|three)\s*B\b", "GSTR-3B", value, flags=re.I)
    value = re.sub(r"\bGSTR\s*(?:3|three)\s*B\b", "GSTR-3B", value, flags=re.I)
    value = re.sub(r"\bGSTR\s*3B\b", "GSTR-3B", value, flags=re.I)
    value = re.sub(r"\bGSTR2B\b", "GSTR-2B", value, flags=re.I)
    value = re.sub(r"\bGSTR3B\b", "GSTR-3B", value, flags=re.I)
    return value


def collapse_token_stream(tokens: list[str], word_indices: list[int]) -> tuple[list[str], list[int]]:
    """Collapse G S T R / GSTR two B across ASR word boundaries."""
    collapsed: list[str] = []
    collapsed_indices: list[int] = []
    index = 0
    while index < len(tokens):
        if index + 3 < len(tokens) and tokens[index : index + 4] == ["g", "s", "t", "r"]:
            collapsed.append("gstr")
            collapsed_indices.append(word_indices[index])
            index += 4
            continue
        if (
            index + 2 < len(tokens)
            and tokens[index] == "gstr"
            and tokens[index + 2] == "b"
            and tokens[index + 1] in {"2", "3"}
        ):
            collapsed.append(f"gstr{tokens[index + 1]}b")
            collapsed_indices.append(word_indices[index])
            index += 3
            continue
        collapsed.append(tokens[index])
        collapsed_indices.append(word_indices[index])
        index += 1
    return collapsed, collapsed_indices


def load_transcript() -> tuple[Path, dict[str, Any]]:
    candidates = sorted(WORK.glob("feature-tour-narration_transcription_*.json"))
    if not candidates:
        raise RuntimeError(
            f"No native ASR transcription found in {WORK}; transcribe the actual narration before --prepare."
        )
    path = candidates[-1]
    try:
        transcript = json.loads(path.read_text())
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"Invalid ASR JSON: {path}") from exc
    words = transcript.get("words")
    if not isinstance(words, list) or not words:
        raise RuntimeError(f"ASR JSON must contain a non-empty words array: {path}")
    previous_end = -1.0
    for index, word in enumerate(words):
        try:
            start = float(word["start"])
            end = float(word["end"])
            text = str(word["text"]).strip()
        except (KeyError, TypeError, ValueError) as exc:
            raise RuntimeError(f"Malformed ASR word {index} in {path}") from exc
        if not text or start < 0 or end <= start or start < previous_end - 0.25:
            raise RuntimeError(f"Invalid/non-monotonic ASR word timing at index {index} in {path}")
        previous_end = max(previous_end, end)
    return path, transcript


def find_unique_prefix(words: list[dict[str, Any]], chapter_text: str) -> tuple[int, int]:
    """Return (word index, prefix length), failing closed on ambiguity."""
    chapter_words = canonical_tokens(chapter_text)
    if len(chapter_words) < 4:
        raise RuntimeError(f"Chapter narration is too short for a 4-word alignment prefix: {chapter_text!r}")
    asr_tokens: list[str] = []
    token_to_word: list[int] = []
    for word_index, word in enumerate(words):
        tokens = canonical_tokens(word["text"])
        for token in tokens:
            asr_tokens.append(token)
            token_to_word.append(word_index)
    asr_tokens, token_to_word = collapse_token_stream(asr_tokens, token_to_word)
    matches_by_length: dict[int, list[int]] = {}
    for length in range(min(6, len(chapter_words)), 3, -1):
        prefix = chapter_words[:length]
        hits = [
            position
            for position in range(0, len(asr_tokens) - length + 1)
            if asr_tokens[position : position + length] == prefix
        ]
        if hits:
            matches_by_length[length] = hits
    unique = [(length, hits[0]) for length, hits in matches_by_length.items() if len(hits) == 1]
    if not unique:
        details = ", ".join(f"{length} words={len(hits)} matches" for length, hits in matches_by_length.items()) or "no matches"
        raise RuntimeError(f"Cannot uniquely align chapter prefix {chapter_words[:6]!r}: {details}")
    chosen_length, token_position = max(unique)
    word_index = token_to_word[token_position]
    # A longer prefix must not quietly disagree with a shorter unique prefix.
    for length, hits in matches_by_length.items():
        if len(hits) == 1 and token_to_word[hits[0]] != word_index:
            raise RuntimeError(f"Conflicting unique ASR prefix matches for {chapter_text!r}")
    return word_index, chosen_length


def validate_story(story: Any) -> list[dict[str, Any]]:
    if not isinstance(story, list) or len(story) != 30:
        raise RuntimeError("feature-tour-narration.json must contain exactly 30 ordered chapters")
    required = {"id", "title", "role", "path", "text"}
    result: list[dict[str, Any]] = []
    seen: set[str] = set()
    for index, chapter in enumerate(story, 1):
        if not isinstance(chapter, dict) or not required.issubset(chapter):
            raise RuntimeError(f"Chapter {index} is missing one of {sorted(required)}")
        chapter = dict(chapter)
        if chapter["id"] in seen:
            raise RuntimeError(f"Duplicate chapter id: {chapter['id']}")
        seen.add(chapter["id"])
        result.append(chapter)
    return result


def prepare() -> dict[str, Any]:
    if not NARRATION_PATH.exists():
        raise RuntimeError(f"Missing narration manifest: {NARRATION_PATH}")
    if not WAV_PATH.exists():
        raise RuntimeError(f"Missing final narration WAV: {WAV_PATH}")
    story = validate_story(json.loads(NARRATION_PATH.read_text()))
    transcript_path, transcript = load_transcript()
    words = transcript["words"]
    audio_duration = media_duration(WAV_PATH)
    declared_duration = transcript.get("duration")
    if declared_duration is not None and abs(float(declared_duration) - audio_duration) > 0.25:
        raise RuntimeError(
            f"ASR duration {declared_duration} disagrees with WAV duration {audio_duration:.3f}s"
        )

    matches: list[int] = []
    prefix_lengths: list[int] = []
    for chapter in story:
        word_index, prefix_length = find_unique_prefix(words, chapter["text"])
        matches.append(word_index)
        prefix_lengths.append(prefix_length)
    if any(current <= previous for previous, current in zip(matches, matches[1:])):
        raise RuntimeError(f"Chapter ASR prefixes are not strictly ordered: {matches}")

    chapters: list[dict[str, Any]] = []
    boundary_margins: list[float] = []
    for index, original in enumerate(story):
        chapter = dict(original)
        start_word_index = matches[index]
        source_start = float(words[start_word_index]["start"])
        if index + 1 < len(story):
            next_start = float(words[matches[index + 1]]["start"])
            last_word_end = float(words[matches[index + 1] - 1]["end"])
            available_gap = next_start - last_word_end
            if available_gap < -0.005:
                raise RuntimeError(
                    f"Overlapping ASR chapter boundary between {story[index]['id']} and {story[index + 1]['id']}"
                )
            margin = min(BOUNDARY_SAFETY, max(0.0, available_gap))
            source_end = next_start - margin
            boundary_margins.append(round(margin, 3))
        else:
            source_end = audio_duration
            boundary_margins.append(0.0)
        if source_end <= source_start:
            raise RuntimeError(f"Non-positive source range for chapter {chapter['id']}")
        if source_end > audio_duration + 0.01:
            raise RuntimeError(f"Chapter source range exceeds narration for {chapter['id']}")
        hold = 3.0 if index == len(story) - 1 else SPEECH_HOLD
        chapter_frames = frame_ceil((source_end - source_start) + SPEECH_LEAD + hold)
        chapter["sourceStart"] = round(source_start, 3)
        chapter["sourceEnd"] = round(source_end, 3)
        chapter["speechLead"] = SPEECH_LEAD
        chapter["speechHold"] = hold
        chapter["duration"] = frame_seconds(chapter_frames)
        chapter["start"] = 0.0  # assigned from the cumulative 30 fps frame timeline below
        chapter["end"] = 0.0
        chapter["_matchWordIndex"] = start_word_index
        chapter["_prefixWords"] = prefix_lengths[index]
        chapters.append(chapter)

    cursor_frames = 0
    for chapter in chapters:
        chapter["start"] = frame_seconds(cursor_frames)
        cursor_frames += frame_count(chapter["duration"])
        chapter["end"] = frame_seconds(cursor_frames)

    # Internal alignment helpers are useful in the manifest but are not part of
    # the public timeline fields.  Remove them before writing both timeline copies.
    alignment_matches = [
        {
            "id": chapter["id"],
            "wordIndex": chapter.pop("_matchWordIndex"),
            "prefixWords": chapter.pop("_prefixWords"),
            "onset": chapter["sourceStart"],
            "sourceEnd": chapter["sourceEnd"],
            "safeBoundaryMargin": boundary_margins[index],
        }
        for index, chapter in enumerate(chapters)
    ]
    timeline: dict[str, Any] = {
        "version": 1,
        "title": "Lekka Close — Complete Feature Tour",
        "frameRate": FPS,
        "audioDuration": round(audio_duration, 3),
        "duration": chapters[-1]["end"],
        "speechLead": SPEECH_LEAD,
        "speechHold": SPEECH_HOLD,
        "boundaryMethod": "unique first 4–6 canonical ASR words; next onset minus up to 0.12s",
        "narration": str(WAV_PATH),
        "transcription": str(transcript_path),
        "alignmentEvidence": {
            "wordCount": len(words),
            "matches": alignment_matches,
            "noInventedWordTimings": True,
        },
        "chapters": chapters,
    }
    WORK.mkdir(parents=True, exist_ok=True)
    ROOT.joinpath("docs/product-video").mkdir(parents=True, exist_ok=True)
    TIMELINE_PATH.write_text(json.dumps(timeline, indent=2, ensure_ascii=False) + "\n")
    DOCS_TIMELINE_PATH.write_text(json.dumps(timeline, indent=2, ensure_ascii=False) + "\n")
    write_captions(timeline, words)
    log(json.dumps({
        "prepared": True,
        "duration": timeline["duration"],
        "audioDuration": timeline["audioDuration"],
        "chapters": len(chapters),
        "captions": count_caption_cues(timeline, words),
        "timeline": str(TIMELINE_PATH),
    }, indent=2))
    return timeline


def chapter_word_groups(timeline: dict[str, Any], words: list[dict[str, Any]]) -> list[dict[str, Any]]:
    chapters = timeline["chapters"]
    groups: list[dict[str, Any]] = []
    for chapter_index, chapter in enumerate(chapters):
        start = float(chapter["sourceStart"])
        end = float(chapter["sourceEnd"])
        chapter_words = [
            word for word in words
            if float(word["start"]) >= start - 0.002
            and (float(word["start"]) < end - 0.002 or chapter_index == len(chapters) - 1)
            and float(word["end"]) > start
        ]
        for offset in range(0, len(chapter_words), 8):
            raw_group = chapter_words[offset : offset + 8]
            if not raw_group:
                continue
            raw_text = " ".join(str(word["text"]).strip() for word in raw_group)
            text = canonical_display(raw_text)
            # Keep each cue readable while retaining exact first/last ASR word timing.
            lines: list[str] = []
            current = ""
            for token in text.split():
                candidate = token if not current else f"{current} {token}"
                if len(candidate) > 48 and current:
                    lines.append(current)
                    current = token
                else:
                    current = candidate
            if current:
                lines.append(current)
            if len(lines) > 2:
                midpoint = math.ceil(len(lines) / 2)
                lines = [" ".join(lines[:midpoint]), " ".join(lines[midpoint:])]
            source_a = float(raw_group[0]["start"])
            source_b = float(raw_group[-1]["end"])
            if source_b <= source_a:
                raise RuntimeError(f"Non-positive caption range in chapter {chapter['id']}")
            absolute_a = float(chapter["start"]) + float(chapter["speechLead"]) + (source_a - start)
            absolute_b = float(chapter["start"]) + float(chapter["speechLead"]) + (source_b - start)
            if absolute_b > float(chapter["end"]) + 0.01:
                raise RuntimeError(f"Caption exceeds chapter timeline in {chapter['id']}")
            groups.append({
                "chapter": chapter["id"],
                "start": absolute_a,
                "end": absolute_b,
                "text": "\n".join(lines),
            })
    return groups


def count_caption_cues(timeline: dict[str, Any], words: list[dict[str, Any]]) -> int:
    return len(chapter_word_groups(timeline, words))


def write_captions(timeline: dict[str, Any], words: list[dict[str, Any]]) -> None:
    DELIVERY.mkdir(parents=True, exist_ok=True)
    groups = chapter_word_groups(timeline, words)
    vtt_lines = ["WEBVTT", ""]
    srt_lines: list[str] = []
    for index, cue in enumerate(groups, 1):
        vtt_lines += [str(index), f"{stamp(cue['start'])} --> {stamp(cue['end'])}", cue["text"], ""]
        srt_lines += [str(index), f"{stamp(cue['start'], comma=True)} --> {stamp(cue['end'], comma=True)}", cue["text"], ""]
    DELIVERY.joinpath(VTT.name).write_text("\n".join(vtt_lines).rstrip() + "\n")
    DELIVERY.joinpath(SRT.name).write_text("\n".join(srt_lines).rstrip() + "\n")

    chapter_lines = ["WEBVTT", ""]
    for chapter in timeline["chapters"]:
        chapter_lines += [
            f"{stamp(chapter['start'])} --> {stamp(chapter['end'])}",
            canonical_display(str(chapter["title"])),
            "",
        ]
    CHAPTER_VTT.write_text("\n".join(chapter_lines).rstrip() + "\n")


def collect_values(value: Any, key: str) -> list[Any]:
    found: list[Any] = []
    if isinstance(value, dict):
        for name, child in value.items():
            if name == key:
                found.append(child)
            found.extend(collect_values(child, key))
    elif isinstance(value, list):
        for child in value:
            found.extend(collect_values(child, key))
    return found


def numeric_evidence(values: Iterable[Any], key: str) -> list[float]:
    numbers: list[float] = []
    for value in values:
        if isinstance(value, bool):
            numbers.append(float(value))
        elif isinstance(value, (int, float)):
            numbers.append(float(value))
        elif isinstance(value, list) and key in {"blockedBusinessWrites", "pageErrors"}:
            numbers.append(float(len(value)))
        else:
            raise RuntimeError(f"Evidence field {key} must be numeric, got {value!r}")
    return numbers


def require_capture_evidence() -> dict[str, Any]:
    if not EVIDENCE_PATH.exists():
        raise RuntimeError(f"Missing privacy/business-write evidence: {EVIDENCE_PATH}")
    try:
        evidence = json.loads(EVIDENCE_PATH.read_text())
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"Invalid capture evidence JSON: {EVIDENCE_PATH}") from exc
    if evidence.get("rehearsal") is not False:
        raise RuntimeError("Assembly requires a real, non-rehearsal capture")
    expected = timeline_from_disk()["chapters"]
    clips = evidence.get("clips", [])
    if [clip.get("id") for clip in clips] != [chapter["id"] for chapter in expected]:
        raise RuntimeError("Capture evidence must contain all thirty new scenes in order")
    if any(clip.get("privacyChecked") is not True for clip in clips):
        raise RuntimeError("Every captured scene must have a successful privacy check")
    masked_values = numeric_evidence(collect_values(evidence, "privateRowsMaskedBeforeCapture"), "privateRowsMaskedBeforeCapture")
    no_private_values = collect_values(evidence, "noPrivateRows")
    explicit_no_private = any(value is True for value in no_private_values)
    if not explicit_no_private and not masked_values:
        raise RuntimeError("Capture evidence must state admin privateRowsMaskedBeforeCapture>=1 or explicit noPrivateRows=true")
    if not explicit_no_private and max(masked_values) < 1:
        raise RuntimeError("Capture evidence reports fewer than one admin private row masked before capture")
    for key in ("blockedBusinessWrites", "pageErrors"):
        values = numeric_evidence(collect_values(evidence, key), key)
        if not values:
            raise RuntimeError(f"Capture evidence must explicitly report {key}=0")
        if any(value != 0 for value in values):
            raise RuntimeError(f"Capture evidence reports non-zero {key}: {values}")
    return evidence


def timeline_from_disk() -> dict[str, Any]:
    if not TIMELINE_PATH.exists():
        raise RuntimeError(f"Missing prepared timeline: {TIMELINE_PATH}; run --prepare first")
    try:
        timeline = json.loads(TIMELINE_PATH.read_text())
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"Invalid timeline JSON: {TIMELINE_PATH}") from exc
    if timeline.get("frameRate") != FPS or len(timeline.get("chapters", [])) != 30:
        raise RuntimeError("Prepared timeline must contain exactly 30 chapters at 30 fps")
    for chapter in timeline["chapters"]:
        for field in ("id", "sourceStart", "sourceEnd", "speechLead", "duration", "start", "end"):
            if field not in chapter:
                raise RuntimeError(f"Timeline chapter {chapter.get('id')} lacks {field}")
    return timeline


def concat_quote(path: Path) -> str:
    return "'" + str(path).replace("'", "'\\''") + "'"


def encode_chapters(timeline: dict[str, Any]) -> list[Path]:
    cuts: list[Path] = []
    font = Path("/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf")
    if not font.exists():
        raise RuntimeError(f"Required font for persistent provider strip is missing: {font}")
    for chapter in timeline["chapters"]:
        source = WORK / f"{chapter['id']}.mp4"
        if not source.exists():
            raise RuntimeError(f"Missing actual new capture: {source}")
        actual = media_duration(source)
        requested = float(chapter["duration"])
        if actual + 0.001 < requested:
            raise RuntimeError(
                f"Capture is short ({actual:.3f}s < {requested:.3f}s): {source.name}; do not loop or time-stretch"
            )
        output = WORK / f"{chapter['id']}-cut.mp4"
        frames = frame_count(requested)
        # The source recorder reserves y=0..23 for this strip.  Paint only that
        # opaque paper band, then the 18px wordmark at y=3; nothing below y=24
        # is covered by the provider mark.
        video_filter = (
            "scale=1440:810:force_original_aspect_ratio=decrease,"
            "pad=1440:810:(ow-iw)/2:(oh-ih)/2:color=0xF6F5F1,"
            "fps=30,format=yuv420p,"
            "drawbox=x=0:y=0:w=iw:h=24:t=fill:color=0xF6F5F1,"
            f"drawtext=fontfile={font}:text='mydesignnexus':fontsize=18:"
            "fontcolor=0x5B606A:x=(w-text_w)/2:y=3"
        )
        command = [
            "ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-threads", str(FFMPEG_THREADS),
            "-i", str(source), "-an", "-vf", video_filter, "-frames:v", str(frames),
            "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-g", "60",
            "-threads", str(FFMPEG_THREADS), "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(output),
        ]
        run_checked(command, f"Encoding actual capture {chapter['id']} ({frames} frames)", progress=True)
        encoded_duration = media_duration(output)
        if abs(encoded_duration - requested) > (1.0 / FPS) + 0.02:
            raise RuntimeError(f"Encoded chapter duration mismatch for {chapter['id']}: {encoded_duration:.3f}s")
        cuts.append(output)
    return cuts


def write_ffmetadata(timeline: dict[str, Any]) -> Path:
    metadata = WORK / "feature-tour-chapters.ffmetadata"
    lines = [
        ";FFMETADATA1",
        "title= Lekka Close — Complete Feature Tour",
        "artist=mydesignnexus",
        "publisher=mydesignnexus",
        "provider=mydesignnexus",
        "comment=Genuine narrated feature tour using captured Lekka Close screens and fictional demo records.",
    ]
    for chapter in timeline["chapters"]:
        lines += [
            "[CHAPTER]",
            "TIMEBASE=1/1000",
            f"START={round(float(chapter['start']) * 1000)}",
            f"END={round(float(chapter['end']) * 1000)}",
            f"title={str(chapter['title']).replace(chr(10), ' ')}",
        ]
    metadata.write_text("\n".join(lines) + "\n")
    return metadata


def assemble(timeline: dict[str, Any]) -> None:
    evidence = require_capture_evidence()
    DELIVERY.mkdir(parents=True, exist_ok=True)
    cuts = encode_chapters(timeline)
    concat = WORK / "feature-tour-video-concat.txt"
    concat.write_text("\n".join(f"file {concat_quote(path)}" for path in cuts) + "\n")
    metadata = write_ffmetadata(timeline)
    chapter_count = len(timeline["chapters"])
    audio_filters = [f"[1:a]asplit={chapter_count}" + "".join(f"[a{index}]" for index in range(chapter_count))]
    for index, chapter in enumerate(timeline["chapters"]):
        duration = float(chapter["duration"])
        source_start = float(chapter["sourceStart"])
        source_end = float(chapter["sourceEnd"])
        lead_ms = round(float(chapter["speechLead"]) * 1000)
        audio_filters.append(
            f"[a{index}]atrim=start={source_start}:end={source_end},asetpts=PTS-STARTPTS,"
            f"adelay={lead_ms}:all=1,apad,atrim=duration={duration},asetpts=PTS-STARTPTS[c{index}]"
        )
    audio_filters.append(
        "".join(f"[c{index}]" for index in range(chapter_count))
        + f"concat=n={chapter_count}:v=0:a=1,loudnorm=I=-16:TP=-1.5:LRA=11:print_format=none[audio]"
    )
    command = [
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-threads", str(FFMPEG_THREADS),
        "-f", "concat", "-safe", "0", "-i", str(concat),
        "-i", str(WAV_PATH), "-i", str(SRT), "-i", str(metadata),
        "-filter_complex", ";".join(audio_filters),
        "-map", "0:v:0", "-map", "[audio]", "-map", "2:s:0",
        "-map_metadata", "3", "-map_chapters", "3",
        "-metadata", "provider=mydesignnexus", "-metadata", "publisher=mydesignnexus",
        "-metadata", "artist=mydesignnexus", "-metadata:s:s:0", "language=eng",
        "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-c:s", "mov_text",
        "-t", str(timeline["duration"]), "-movflags", "+faststart", str(FINAL),
    ]
    run_checked(command, "Muxing captured video, narrated audio, matching SRT, and chapters", progress=True)
    run_checked([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-threads", str(FFMPEG_THREADS),
        "-ss", "2", "-i", str(FINAL), "-frames:v", "1", "-c:v", "libwebp", "-quality", "88", str(POSTER),
    ], "Extracting an actual-frame poster", progress=True)
    log("Running full final decode verification")
    run_checked([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-threads", str(FFMPEG_THREADS),
        "-i", str(FINAL), "-f", "null", "-",
    ], "Full decode", progress=True)
    write_manifest(timeline, evidence, cuts)
    log(f"Final playable feature tour: {FINAL}")


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def video_frames(data: dict[str, Any]) -> int | None:
    for stream in data.get("streams", []):
        if stream.get("codec_type") == "video":
            value = stream.get("nb_read_frames") or stream.get("nb_frames")
            try:
                return int(value) if value is not None else None
            except (TypeError, ValueError):
                return None
    return None


def write_manifest(timeline: dict[str, Any], evidence: dict[str, Any], cuts: list[Path]) -> None:
    final_probe = ffprobe(FINAL, count_frames=True)
    streams = final_probe.get("streams", [])
    video = next((stream for stream in streams if stream.get("codec_type") == "video"), {})
    if (video.get("width"), video.get("height"), video.get("codec_name")) != (1440, 810, "h264"):
        raise RuntimeError("Final video must be genuine 1440×810 H.264 screen footage")
    expected_frames = sum(frame_count(chapter["duration"]) for chapter in timeline["chapters"])
    if video_frames(final_probe) != expected_frames:
        raise RuntimeError("Final frame count does not match the measured chapter timeline")
    if not any(stream.get("codec_type") == "audio" and stream.get("codec_name") == "aac" for stream in streams):
        raise RuntimeError("Final narration audio track is missing")
    if not any(stream.get("codec_name") == "mov_text" for stream in streams):
        raise RuntimeError("Final timed subtitle track is missing")
    embedded = final_probe.get("chapters", [])
    if len(embedded) != len(timeline["chapters"]):
        raise RuntimeError("Final MP4 does not contain all thirty embedded chapters")
    for actual, expected in zip(embedded, timeline["chapters"]):
        if abs(float(actual["start_time"]) - expected["start"]) > 0.002 or actual.get("tags", {}).get("title") != expected["title"]:
            raise RuntimeError("Final embedded chapter metadata differs from the actual timeline")
    if abs(float(final_probe["format"]["duration"]) - timeline["duration"]) > 0.05:
        raise RuntimeError("Final duration differs from the complete narration timeline")
    probe_path = WORK / "feature-tour-probe.json"
    probe_path.write_text(json.dumps(final_probe, indent=2) + "\n")
    output_files = [FINAL, POSTER, VTT, SRT, CHAPTER_VTT]
    manifest = {
        "version": 1,
        "title": timeline["title"],
        "provider": "mydesignnexus",
        "final": str(FINAL),
        "poster": str(POSTER),
        "probe": str(probe_path),
        "hashes": {str(path): sha256(path) for path in output_files},
        "frames": {
            "frameRate": FPS,
            "finalVideoFrames": video_frames(final_probe),
            "chapterFrames": {chapter["id"]: frame_count(chapter["duration"]) for chapter in timeline["chapters"]},
        },
        "durations": {
            "timeline": timeline["duration"],
            "audioSource": timeline["audioDuration"],
            "finalProbe": final_probe.get("format", {}).get("duration"),
            "chapters": {chapter["id"]: chapter["duration"] for chapter in timeline["chapters"]},
        },
        "chapters": [
            {key: chapter[key] for key in ("id", "title", "role", "path", "sourceStart", "sourceEnd", "speechLead", "speechHold", "duration", "start", "end")}
            for chapter in timeline["chapters"]
        ],
        "alignmentEvidence": timeline.get("alignmentEvidence", {}),
        "captureEvidence": {
            "path": str(EVIDENCE_PATH),
            "adminPrivateRowsPolicySatisfied": True,
            "blockedBusinessWrites": sum(numeric_evidence(collect_values(evidence, "blockedBusinessWrites"), "blockedBusinessWrites")),
            "pageErrors": sum(numeric_evidence(collect_values(evidence, "pageErrors"), "pageErrors")),
        },
        "captionFiles": [str(VTT), str(SRT), str(CHAPTER_VTT)],
        "chapterCutHashes": {str(path): sha256(path) for path in cuts},
        "fullDecode": {"passed": True, "method": "ffmpeg -loglevel error -i final -f null -"},
    }
    MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
    log(f"Manifest and probe written: {MANIFEST_PATH}, {probe_path}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group(required=True)
    modes.add_argument("--prepare", action="store_true", help="Align actual ASR words and write timeline/captions")
    modes.add_argument("--assemble", action="store_true", help="Assemble verified new captures; never loops or time-stretches")
    args = parser.parse_args()
    if args.prepare:
        prepare()
        return 0
    timeline = timeline_from_disk()
    assemble(timeline)
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (RuntimeError, subprocess.CalledProcessError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr, flush=True)
        raise SystemExit(1) from exc
