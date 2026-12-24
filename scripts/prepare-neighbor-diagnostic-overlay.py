#!/usr/bin/env python3
"""Apply temporary, uniquely named AnTT holes to a runner-only proof copy."""

from __future__ import annotations

import difflib
import hashlib
import sys
from pathlib import Path


def diagnostic_fields() -> list[tuple[str, str]]:
    fields: list[tuple[str, str]] = []
    for branch in ("not-is_in_bounds", "not-eq"):
        fields.append((f"returns-then-{branch}", f"diag_{branch.replace('-', '_')}_01"))
        for clause in range(2, 17):
            fields.append((
                f"returns-then-{branch}-clause-unnamed-{clause}",
                f"diag_{branch.replace('-', '_')}_{clause:02d}",
            ))
    for clause in range(2, 17):
        fields.append((f"returns-clause-unnamed-{clause}", f"diag_normal_{clause:02d}"))
    if len(fields) != 47 or len({name for name, _ in fields}) != 47:
        raise AssertionError("diagnostic field inventory must contain 47 unique entries")
    return fields


def context_probes() -> dict[str, str]:
    """Probe one representative generated known record for each branch."""
    return {
        "returns-then-not-is_in_bounds": "known.zzz",
        "returns-then-not-eq": "known.zzz",
        "returns-clause-unnamed-2": "known.zzz",
    }


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def main() -> int:
    if len(sys.argv) != 3:
        print("usage: prepare-neighbor-diagnostic-overlay.py PROOF_FILE DIFF_FILE", file=sys.stderr)
        return 64
    proof_path, diff_path = map(Path, sys.argv[1:])
    original_bytes = proof_path.read_bytes()
    original = original_bytes.decode("utf-8")
    marker = "neighbor-impl-Grid-walkable_neighbors = record {\n"
    if original.count(marker) != 1:
        raise SystemExit("expected exactly one neighbor proof record")
    existing = "  returns = λ known. grind;"
    start = original.index(marker) + len(marker)
    end = original.index("\n}", start)
    record_body = original[start:end]
    if record_body.count(existing) != 1:
        raise SystemExit("expected the existing returns proof exactly once")

    probes = context_probes()
    lines = [
        f"  {field} = λ known. {probes[field]};"
        if field in probes
        else f"  {field} = λ known. ?{hole};"
        for field, hole in diagnostic_fields()
    ]
    replacement = "\n".join(lines) + "\n" + existing
    overlaid = original[:start] + record_body.replace(existing, replacement, 1) + original[end:]
    proof_path.write_text(overlaid, encoding="utf-8")
    diff = "".join(difflib.unified_diff(
        original.splitlines(keepends=True),
        overlaid.splitlines(keepends=True),
        fromfile="a/proofs/Lib.antt",
        tofile="b/proofs/Lib.antt (runner-only diagnostic overlay)",
    ))
    Path(diff_path).write_text(diff, encoding="utf-8")
    print("diagnostic_mode=proof_context_extraction")
    print("formal_verification=not_performed")
    print(f"diagnostic_goal_count={len(diagnostic_fields())}")
    print(f"diagnostic_hole_count={len(diagnostic_fields()) - len(probes)}")
    print(f"known_probe_count={len(probes)}")
    print("known_probe_fields=" + ",".join(probes))
    print(f"production_copy_sha256={sha256(original_bytes)}")
    print(f"runner_overlay_sha256={sha256(overlaid.encode('utf-8'))}")
    print(f"diagnostic_diff={diff_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
