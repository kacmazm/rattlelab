#!/usr/bin/env bash
set -euo pipefail

repo_root=$(cd "$(dirname "$0")/.." && pwd)
selector='neighbor-impl-Grid-walkable_neighbors'
source_file="$repo_root/engines/rattle/src/neighbor.rt"
crate_root="$repo_root/engines/rattle/src/lib.rt"
proof_file="$repo_root/engines/rattle/proofs/Lib.antt"
workflow="$repo_root/.github/workflows/rattlelab-neighbor-dev.yml"

grep -Eq '^mod neighbor;' "$crate_root"
grep -Eq '^impl Grid \{' "$source_file"
grep -Eq 'pub fn walkable_neighbors\(' "$source_file"
grep -Fq "pub $selector {𝓁} : needs.$selector-needs {𝓁}" "$proof_file"
grep -Fq "$selector = record" "$proof_file"
grep -Fq "run_trial walkable-neighbors $selector focused" "$workflow"

printf 'PASS neighbor selector is consistent across module, proof record and workflow: %s\n' "$selector"
