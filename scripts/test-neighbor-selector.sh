#!/usr/bin/env bash
set -euo pipefail

repo_root=$(cd "$(dirname "$0")/.." && pwd)
selector='neighbor-impl-Grid-walkable_neighbors'
source_file="$repo_root/engines/rattle/src/neighbor.rt"
crate_root="$repo_root/engines/rattle/src/lib.rt"
proof_file="$repo_root/engines/rattle/proofs/Lib.antt"
workflow="$repo_root/.github/workflows/rattlelab-neighbor-dev.yml"
spec_file="$repo_root/engines/rattle/specs/Lib.antt"

grep -Eq '^mod neighbor;' "$crate_root"
grep -Eq '^impl Grid \{' "$source_file"
grep -Eq 'pub fn walkable_neighbors\(' "$source_file"
grep -Fq "pub $selector {𝓁} : needs.$selector-needs {𝓁}" "$proof_file"
grep -Fq "$selector = record" "$proof_file"
grep -Fq "run_trial walkable-neighbors focused $selector" "$workflow"
grep -Fq 'only_args+=(--only "$prefix")' "$workflow"
grep -Fq 'state="$work/dev-state"' "$workflow"
grep -Eq '^abbrev pub WalkableAt : \(width height : ℕ\) →' "$spec_file"
grep -Eq '^abbrev pub SlotMatches : \{A : Type 0\} →' "$spec_file"
grep -Fq 'from std.Option use Option, some as Some' "$spec_file"
grep -Fq 'from Prim.Native.Nat use ℕ, ◌*◌, ◌+◌, ◌<◌, ◌≤◌' "$spec_file"
grep -Fq '→ result ≡ [ None, None, None, None ]' "$source_file"
grep -Fq 'use crate::{Coordinate, Grid};' "$source_file"
if grep -Eq '^abbrev pub [[:alnum:]_]+ \(' "$spec_file"; then
  echo 'FAIL neighbor AnTT abbrev has a direct binder before its type signature' >&2
  exit 1
fi

printf 'PASS neighbor selector and AnTT declaration preflight checks: %s\n' "$selector"
