#!/usr/bin/env python3
"""Redact credentials from diagnostic files before a workflow uploads them."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Any

REDACTED = "[REDACTED]"
SENSITIVE_KEYS = ("token", "authorization", "secret", "password", "credential")
PATTERNS = (
    re.compile(r"github_pat_[A-Za-z0-9_]{20,}"),
    re.compile(r"\bgh[pousr]_[A-Za-z0-9]{20,}\b"),
    re.compile(
        r"(?i)(GH_TOKEN|GITHUB_TOKEN|ACTIONS_RUNTIME_TOKEN|"
        r"RATTLE_ARTIFACT_TOKEN|RATTLE_VAULT_TOKEN|ACTIONS_ARTIFACT_TOKEN)(\s*[:=]\s*)"
        r"(?:Bearer\s+)?([^\s,}\]\"']+)"
    ),
    re.compile(r"(?i)(authorization\s*:\s*Bearer\s+)[^\s,}\]\"']+"),
    re.compile(r"(?i)(x-access-token:)[^@/\s]+"),
    re.compile(
        r"(?i)([\"']?(?:token|authorization|secret|password|credential)"
        r"[\"']?\s*[:=]\s*)(?:Bearer\s+)?(?!\[REDACTED\])"
        r"([\"']?)([^\s,}\]\"']+)([\"']?)"
    ),
)


def redact_text(value: str) -> str:
    value = PATTERNS[0].sub(REDACTED, value)
    value = PATTERNS[1].sub(REDACTED, value)
    for pattern in PATTERNS[2:-1]:
        value = pattern.sub(lambda match: match.group(1) + match.group(2) + REDACTED
                            if pattern is PATTERNS[2]
                            else match.group(1) + REDACTED, value)
    value = PATTERNS[-1].sub(
        lambda match: match.group(1) + match.group(2) + REDACTED + match.group(4),
        value,
    )
    return value


def redact_json(value: Any) -> Any:
    if isinstance(value, dict):
        result = {}
        for key, item in value.items():
            if any(word in key.lower() for word in SENSITIVE_KEYS):
                result[key] = REDACTED
            else:
                result[key] = redact_json(item)
        return result
    if isinstance(value, list):
        return [redact_json(item) for item in value]
    if isinstance(value, str):
        return redact_text(value)
    return value


def sanitize_file(path: Path) -> None:
    text = path.read_text(encoding="utf-8", errors="replace")
    lines = text.splitlines()
    if path.suffix.lower() in {".json", ".jsonl", ".ndjson"}:
        sanitized_lines = []
        parsed_any = False
        for line in lines:
            try:
                value = json.loads(line)
            except json.JSONDecodeError:
                sanitized_lines.append(redact_text(line))
            else:
                parsed_any = True
                sanitized_lines.append(json.dumps(redact_json(value), separators=(",", ":")))
        text = "\n".join(sanitized_lines) + ("\n" if lines else "")
        if not parsed_any:
            text = redact_text(text)
    else:
        text = redact_text(text)
    path.write_text(text, encoding="utf-8")


def main() -> int:
    if len(sys.argv) != 2:
        print("usage: sanitize-diagnostics.py DIRECTORY", file=sys.stderr)
        return 64
    root = Path(sys.argv[1])
    if not root.is_dir():
        print("diagnostics directory is missing", file=sys.stderr)
        return 1
    for path in root.rglob("*"):
        if path.is_file():
            sanitize_file(path)
    print("diagnostic files sanitized")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
