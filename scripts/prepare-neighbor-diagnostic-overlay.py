#!/usr/bin/env python3
"""Apply a temporary batch of source-supported proofs and typed probes."""

from __future__ import annotations

import difflib
import hashlib
import sys
from pathlib import Path


def fields() -> list[str]:
    names = ["returns-then-not-is_in_bounds"]
    names += [f"returns-then-not-is_in_bounds-clause-unnamed-{i}" for i in range(2, 17)]
    names += ["returns-then-not-eq"]
    names += [f"returns-then-not-eq-clause-unnamed-{i}" for i in range(2, 17)]
    names += [f"returns-clause-unnamed-{i}" for i in range(2, 17)]
    if len(names) != 47 or len(set(names)) != 47:
        raise AssertionError("neighbor needs inventory must contain 47 unique fields")
    return names


def projection_probe(projections: tuple[str, ...]) -> str:
    # A heterogeneous record asks the checker to elaborate every valid
    # projection while forcing one intentional probe type mismatch.
    members = "; ".join(f"p{i:02d} = known.{name}" for i, name in enumerate(projections, 1))
    return f"{{! record {{ {members} }} !}}"


def proof_for(name: str) -> str | None:
    if name in {
        "returns-then-not-is_in_bounds",
        "returns-then-not-eq",
        "returns-clause-unnamed-2",
    }:
        return "λ known. grind (length-replicate 4 (option-Option-make-None {𝓁} coordinate-Coordinate-Value))"
    if name in {
        "returns-then-not-is_in_bounds-clause-unnamed-2",
        "returns-then-not-eq-clause-unnamed-2",
    }:
        return "λ known _ . refl"

    branch = None
    index_by_field: dict[str, int] = {}
    for prefix in ("returns-then-not-is_in_bounds", "returns-then-not-eq"):
        for i in range(3, 7):
            index_by_field[f"{prefix}-clause-unnamed-{i}"] = i - 3
        for i in range(11, 17):
            index_by_field[f"{prefix}-clause-unnamed-{i}"] = {
                11: 0, 12: 0, 13: 0, 14: 1, 15: 1, 16: 2,
            }[i]
    if name in index_by_field:
        index = index_by_field[name]
        if "clause-unnamed-" in name and int(name.rsplit("-", 1)[1]) >= 11:
            # The uniqueness goals take two populated-slot witnesses. One
            # impossible SlotMatches premise suffices for contradiction.
            left_value = {11: "up", 12: "up", 13: "up", 14: "right", 15: "right", 16: "down"}[int(name.rsplit("-", 1)[1])]
            return (
                f"λ known {left_value} other first second same. "
                f"neighbor-none-slot-contradiction {index} (omega only) {left_value} first"
            )
        return (
            f"λ known neighbor matches. "
            f"neighbor-none-slot-contradiction {index} (omega only) neighbor matches"
        )

    # Recover the full typed context at one completeness goal per branch and
    # at one normal-return soundness goal. The other 19 fields remain holes.
    probes = {
        "returns-then-not-is_in_bounds-clause-unnamed-7": (
            "before", "if-not-is_in_bounds", "this-call", "args", "target",
            "target-width", "ranges", "dimensions", "is_in_bounds",
            "args.self.now", "args.self.now.dimensions", "args.self.now.occupied",
            "args.origin", "args.origin.row", "args.origin.col",
        ),
        "returns-then-not-eq-clause-unnamed-7": (
            "before", "if-not-eq", "is_obstacle", "eq", "if-not-is_in_bounds",
            "this-call", "args", "target", "target-width", "ranges", "dimensions", "is_in_bounds",
            "args.self.now", "args.self.now.dimensions", "args.self.now.occupied",
            "args.origin", "args.origin.row", "args.origin.col",
        ),
        "returns-clause-unnamed-3": (
            "before", "ranges-match-checked_sub-2", "match-checked_sub-2",
            "ranges-match-checked_add-2", "checked_sub-2", "match-checked_add",
            "ranges-match-checked_add", "checked_add-2", "match-checked_add-2",
            "ranges-match-checked_sub", "checked_add", "match-checked_sub", "checked_sub",
            "if-not-eq", "is_obstacle", "eq", "if-not-is_in_bounds", "this-call", "args",
            "target", "target-width", "ranges", "dimensions", "is_in_bounds",
            "args.self.now", "args.self.now.dimensions", "args.self.now.occupied",
            "args.origin", "args.origin.row", "args.origin.col",
            "match-checked_sub-2.down", "match-checked_sub-2.left",
            "match-checked_add.right", "match-checked_add-2.down", "match-checked_sub.up",
        ),
    }
    if name in probes:
        return f"λ known. {projection_probe(probes[name])}"
    return None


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

    source_proofs = {name: proof_for(name) for name in fields()}
    probe_names = {
        "returns-then-not-is_in_bounds-clause-unnamed-7",
        "returns-then-not-eq-clause-unnamed-7",
        "returns-clause-unnamed-3",
    }
    if sum(value is not None and name not in probe_names for name, value in source_proofs.items()) != 25:
        raise AssertionError("expected 25 independent proof candidates")
    if sum(name in probe_names for name in fields()) != 3:
        raise AssertionError("expected three typed context probes")
    if sum(value is None for value in source_proofs.values()) != 19:
        raise AssertionError("expected 19 diagnostic holes")

    lines = [
        f"  {name} = {source_proofs[name]};"
        if source_proofs[name] is not None
        else f"  {name} = λ known. ?diag_{name.replace('-', '_')};"
        for name in fields()
    ]
    replacement = "\n".join(lines) + "\n" + existing
    overlaid = original[:start] + record_body.replace(existing, replacement, 1) + original[end:]

    imports = (
        "from Rattle.core.specs.Lemmas.Lists use at_replicate\n"
        "from native.List use length-replicate\n"
        "from std.List use [], ◌∷◌\n"
        "from std.Option use none, none-ne-some, some, some-injective\n"
    )
    import_anchor = "from std.Path use ap, refl, ◌∙◌, ◌≡◌\n"
    if overlaid.count(import_anchor) != 1:
        raise SystemExit("expected exactly one leading std.Path import")
    overlaid = overlaid.replace(import_anchor, import_anchor + imports, 1)

    helper_anchor = "pub from Rattle.core.specs.Lemmas.Auto use auto as default_tactic\n"
    helper = """

-- Runner-overlay-only contradiction lemma for a Some value at a repeated None slot.
neighbor-none-slot-contradiction :
    {A P : Type 0} (index : ℕ) → index < 4 → (value : A)
    → get_elem? (replicate 4 (none {A = A})) index ≡ some (some value) → P
neighbor-none-slot-contradiction index within value found =
    absurd (none-ne-some value
      (some-injective (none {A = A}) (some value)
        (sym (at_replicate 4 index (none {A = A}) within) ∙ found)))
"""
    if overlaid.count(helper_anchor) != 1:
        raise SystemExit("expected exactly one default-tactic declaration")
    overlaid = overlaid.replace(helper_anchor, helper_anchor + helper, 1)

    proof_path.write_text(overlaid, encoding="utf-8")
    diff = "".join(difflib.unified_diff(
        original.splitlines(keepends=True),
        overlaid.splitlines(keepends=True),
        fromfile="a/proofs/Lib.antt",
        tofile="b/proofs/Lib.antt (runner-only batch diagnostic overlay)",
    ))
    Path(diff_path).write_text(diff, encoding="utf-8")
    print("diagnostic_mode=batch_proofs_and_typed_context_recovery")
    print("formal_verification=not_performed")
    print(f"diagnostic_goal_count={len(fields())}")
    print("proof_candidate_count=25")
    print("diagnostic_hole_count=19")
    print("typed_context_probe_count=3")
    print("typed_context_probe_fields=" + ",".join(sorted(probe_names)))
    print(f"production_copy_sha256={sha256(original_bytes)}")
    print(f"runner_overlay_sha256={sha256(overlaid.encode('utf-8'))}")
    print(f"diagnostic_diff={diff_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
