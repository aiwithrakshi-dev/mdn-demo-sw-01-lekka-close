#!/usr/bin/env python3
# Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
"""Apply the repository's project-credit comment without changing runtime code.

The default operation updates eligible Git-tracked source files and writes the
paths/counts-only coverage manifest. Use --check in CI to assert full coverage
without writing files, or --dry-run to inspect the planned file changes.
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
from pathlib import Path

PROJECT_URL = "https://www.mydesignnexus.in/"
PROJECT_NAME = "mydesignnexus"
BANNER_TEXT = (
    "Project credit: Designed and developed by "
    f"{PROJECT_URL} | {PROJECT_NAME}"
)
BANNER_MARKER = BANNER_TEXT
SUPPORTED_SUFFIXES = {
    ".ts",
    ".tsx",
    ".js",
    ".jsx",
    ".mjs",
    ".cjs",
    ".css",
    ".py",
    ".sh",
    ".bash",
    ".zsh",
    ".fish",
    ".html",
}
GENERATED_OR_VENDOR_PREFIXES = (
    "dist/",
    "build/",
    "coverage/",
    ".next/",
    ".webdev/",
    "node_modules/",
    "client/public/__manus__/",
)
MANIFEST_RELATIVE_PATH = Path("docs/evidence/source-attribution.json")


def tracked_paths(root: Path) -> list[str]:
    result = subprocess.run(
        ["git", "ls-files", "-z"],
        cwd=root,
        check=True,
        stdout=subprocess.PIPE,
    )
    return [path for path in result.stdout.decode("utf-8").split("\0") if path]


def is_supported(path: str) -> bool:
    candidate = Path(path)
    return candidate.name == "Dockerfile" or candidate.suffix.lower() in SUPPORTED_SUFFIXES


def exclusion_reason(path: str) -> str | None:
    normalized = path.replace("\\", "/")
    if normalized.startswith(GENERATED_OR_VENDOR_PREFIXES):
        return "generated-or-vendored"
    if normalized.endswith(".sql") and (
        normalized.startswith("drizzle/") or "/migrations/" in normalized
    ):
        return "applied-sql-migration"
    if Path(normalized).name.startswith(".env"):
        return "environment-secret"
    return None


def comment_for(path: str) -> str:
    suffix = Path(path).suffix.lower()
    if Path(path).name == "Dockerfile" or suffix in {".py", ".sh", ".bash", ".zsh", ".fish"}:
        return f"# {BANNER_TEXT}"
    if suffix == ".html":
        return f"<!-- {BANNER_TEXT} -->"
    if suffix == ".css":
        return f"/* {BANNER_TEXT} */"
    return f"// {BANNER_TEXT}"


def newline_for(lines: list[str]) -> str:
    for line in lines:
        if line.endswith("\r\n"):
            return "\r\n"
        if line.endswith("\n"):
            return "\n"
    return "\n"


def line_without_newline(line: str) -> str:
    return line.rstrip("\r\n")


def insertion_index(path: str, lines: list[str]) -> int:
    """Return a safe insertion point after syntax/encoding prologues."""
    if not lines:
        return 0
    index = 0
    first = line_without_newline(lines[0]).lstrip("\ufeff")
    if first.startswith("#!"):
        index = 1

    suffix = Path(path).suffix.lower()
    if suffix == ".py":
        # PEP 263 allows the coding cookie on line one or line two (after a
        # shebang). Keep it before the project comment.
        while index < min(len(lines), 2):
            candidate = line_without_newline(lines[index])
            if re.search(r"coding[=:]\s*[-\w.]+", candidate):
                index += 1
            else:
                break
    elif Path(path).name == "Dockerfile":
        # Docker parser directives must remain the first non-blank directives.
        while index < len(lines) and re.match(
            r"^\s*#\s*syntax\s*=", line_without_newline(lines[index]), re.IGNORECASE
        ):
            index += 1
    elif suffix == ".html":
        # Keep <!doctype html> as the first standards-mode declaration.
        for position, line in enumerate(lines[:8]):
            if re.match(r"^\s*<!doctype\b", line_without_newline(line), re.IGNORECASE):
                index = position + 1
                break
    return index


def add_banner(path: str, text: str) -> tuple[str, bool]:
    if BANNER_MARKER in text:
        return text, False
    had_bom = text.startswith("\ufeff")
    body = text[1:] if had_bom else text
    lines = body.splitlines(keepends=True)
    newline = newline_for(lines)
    index = insertion_index(path, lines)
    banner_line = comment_for(path) + newline
    lines[index:index] = [banner_line]
    updated = "".join(lines)
    if not lines:
        updated = banner_line
    return ("\ufeff" if had_bom else "") + updated, True


def read_text(path: Path) -> str:
    with path.open("r", encoding="utf-8", newline="") as source:
        return source.read()


def classify(root: Path) -> tuple[list[str], list[str], dict[str, str]]:
    supported = sorted(path for path in tracked_paths(root) if is_supported(path))
    excluded: list[str] = []
    reasons: dict[str, str] = {}
    for path in supported:
        reason = exclusion_reason(path)
        if reason:
            excluded.append(path)
            reasons[path] = reason
    return supported, excluded, reasons


def write_manifest(
    root: Path,
    supported: list[str],
    excluded: list[str],
    credited: list[str],
    remaining: list[str],
) -> None:
    manifest = {
        "counts": {
            "tracked_supported": len(supported),
            "eligible": len(supported) - len(excluded),
            "credited": len(credited),
            "excluded": len(excluded),
            "remaining_uncredited": len(remaining),
        },
        "paths": {
            "credited": credited,
            "excluded": excluded,
            "remaining_uncredited": remaining,
        },
    }
    destination = root / MANIFEST_RELATIVE_PATH
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )


def run(root: Path, *, check: bool, dry_run: bool, write_manifest_file: bool) -> int:
    supported, excluded, _reasons = classify(root)
    excluded_set = set(excluded)
    eligible = [path for path in supported if path not in excluded_set]
    changed: list[str] = []
    remaining: list[str] = []

    for relative in eligible:
        source = root / relative
        try:
            original = read_text(source)
        except (UnicodeDecodeError, OSError):
            # A supported extension on a binary file is excluded rather than
            # being rewritten; this is intentionally reported as uncovered.
            remaining.append(relative)
            continue
        updated, did_change = add_banner(relative, original)
        if did_change:
            changed.append(relative)
            if not check and not dry_run:
                source.write_text(updated, encoding="utf-8", newline="")
        elif BANNER_MARKER not in updated:
            remaining.append(relative)

    credited = sorted(path for path in eligible if path not in set(remaining))

    # A check reports missing banners but never writes source or evidence.
    if not check and not dry_run:
        write_manifest_file and write_manifest(root, supported, excluded, credited, remaining)

    print(
        json.dumps(
            {
                "tracked_supported": len(supported),
                "eligible": len(eligible),
                "changed": len(changed),
                "excluded": len(excluded),
                "remaining_uncredited": len(remaining),
                "mode": "check" if check else "dry-run" if dry_run else "write",
            },
            sort_keys=True,
        )
    )
    if check and (changed or remaining):
        return 1
    return 0


def self_test() -> int:
    """Exercise comment dialects, protected prologues, and idempotence in memory."""
    cases = {
        "fixture.py": "#!/usr/bin/env python3\n# -*- coding: utf-8 -*-\nprint(1)\n",
        "Dockerfile": "# syntax=docker/dockerfile:1\nFROM node:22\n",
        "fixture.html": "<!doctype html>\n<html></html>\n",
        "fixture.ts": '"use client";\nexport const value = 1;\n',
        "fixture.css": ":root {}\n",
    }
    for path, original in cases.items():
        updated, changed = add_banner(path, original)
        repeated, changed_again = add_banner(path, updated)
        assert changed and not changed_again and repeated == updated
    assert add_banner("fixture.py", cases["fixture.py"])[0].splitlines()[:3] == [
        "#!/usr/bin/env python3",
        "# -*- coding: utf-8 -*-",
        f"# {BANNER_TEXT}",
    ]
    assert add_banner("Dockerfile", cases["Dockerfile"])[0].splitlines()[:2] == [
        "# syntax=docker/dockerfile:1",
        f"# {BANNER_TEXT}",
    ]
    assert add_banner("fixture.html", cases["fixture.html"])[0].splitlines()[:2] == [
        "<!doctype html>",
        f"<!-- {BANNER_TEXT} -->",
    ]
    print("source-banner self-test passed")
    return 0


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--check", action="store_true", help="fail if any eligible file needs a banner")
    parser.add_argument("--dry-run", action="store_true", help="show counts without writing source or manifest")
    parser.add_argument("--self-test", action="store_true", help="run focused in-memory regression checks")
    parser.add_argument(
        "--no-manifest",
        action="store_true",
        help="write source comments but skip the evidence manifest",
    )
    args = parser.parse_args()
    if sum(bool(value) for value in (args.check, args.dry_run, args.self_test)) > 1:
        parser.error("--check, --dry-run, and --self-test are mutually exclusive")
    return args


def main() -> int:
    args = parse_args()
    if args.self_test:
        return self_test()
    return run(
        args.root.resolve(),
        check=args.check,
        dry_run=args.dry_run,
        write_manifest_file=not args.no_manifest,
    )


if __name__ == "__main__":
    raise SystemExit(main())
