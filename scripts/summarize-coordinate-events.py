#!/usr/bin/env python3
"""Summarize theorem and verdict action outcomes/timings from Bazel BEP JSONL."""

from __future__ import annotations

import json
import sys
from datetime import datetime
from pathlib import Path


def timestamp(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def main() -> int:
    if len(sys.argv) != 2:
        print("usage: summarize-coordinate-events.py BUILD_BEP_JSONL", file=sys.stderr)
        return 64
    actions = []
    for line in Path(sys.argv[1]).read_text(encoding="utf-8").splitlines():
        event = json.loads(line)
        action = event.get("action")
        if action and action.get("type") in {"RattleTheorem", "RattleVerdict"}:
            start, end = action.get("startTime"), action.get("endTime")
            duration = (timestamp(end) - timestamp(start)).total_seconds() if start and end else None
            actions.append({
                "type": action["type"],
                "label": action.get("label"),
                "success": action.get("success") is True,
                "duration_seconds": duration,
            })
    theorem = [action for action in actions if action["type"] == "RattleTheorem"]
    verdict = [action for action in actions if action["type"] == "RattleVerdict"]
    print(json.dumps({
        "theorem_action_count": len(theorem),
        "theorem_success_count": sum(action["success"] for action in theorem),
        "theorem_total_seconds": round(sum(action["duration_seconds"] or 0 for action in theorem), 3),
        "theorem_max_action_seconds": round(max((action["duration_seconds"] or 0 for action in theorem), default=0), 3),
        "verdict_action_count": len(verdict),
        "verdict_success_count": sum(action["success"] for action in verdict),
        "actions": actions,
    }, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
