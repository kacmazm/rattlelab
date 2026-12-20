#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 4 ]]; then
  echo "usage: $0 BUILD_BEP_JSONL TARGET EXPECTED_SHA256 COMPILER_SHA256" >&2
  exit 64
fi

events=$1
target=$2
expected_sha256=$3
actual_sha256=$4

for hash in "$expected_sha256" "$actual_sha256"; do
  [[ "$hash" =~ ^[[:xdigit:]]{64}$ ]] || {
    echo "compiler SHA-256 evidence is malformed" >&2
    exit 1
  }
done
[[ "$expected_sha256" == "$actual_sha256" ]] || {
  echo "compiler SHA-256 differs from the pinned artifact" >&2
  exit 1
}

jq -e -s --arg target "$target" '
  ([.[] | select(.id.buildFinished != null)] | length) == 1
  and ([.[] | select(.id.buildFinished != null) | .finished.exitCode.code] == [0])
  and any(.[];
    .id.targetCompleted.label == $target and .completed.success == true)
  and ([.[] | select(.action? != null and (.action.type // "" | startswith("Rattle")))
        | select(.action.success != true)] | length) == 0
  and any(.[]; .action.type? == "RattleTheorem" and .action.success == true)
' "$events" >/dev/null || {
  echo "Bazel build evidence lacks success, target completion, or a checked Rattle theorem" >&2
  exit 1
}

echo "coordinate build evidence validated: command, target, theorem actions, and compiler integrity"
