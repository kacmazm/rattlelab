#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 5 ]]; then
  echo "usage: $0 TEST_BEP_JSONL TARGET EXPECTED_SHA256 BEFORE_SHA256 AFTER_SHA256" >&2
  exit 64
fi

events=$1
target=$2
expected_sha256=$3
before_sha256=$4
after_sha256=$5

for hash in "$expected_sha256" "$before_sha256" "$after_sha256"; do
  [[ "$hash" =~ ^[[:xdigit:]]{64}$ ]] || {
    echo "compiler SHA-256 evidence is malformed" >&2
    exit 1
  }
done
[[ "$expected_sha256" == "$before_sha256" && "$before_sha256" == "$after_sha256" ]] || {
  echo "compiler SHA-256 changed or differs from the pinned artifact" >&2
  exit 1
}

jq -e -s --arg target "$target" '
  ([.[] | select(.id.buildFinished != null)] | length) == 1
  and ([.[] | select(.id.buildFinished != null) | .finished.exitCode.code] == [0])
  and any(.[];
    .id.targetCompleted.label == $target and .completed.success == true)
  and any(.[];
    .id.testResult.label == $target and .testResult.status == "PASSED")
  and ([.[] | select(.action? != null and (.action.type // "" | startswith("Rattle")))
        | select(.action.success != true)] | length) == 0
' "$events" >/dev/null || {
  echo "Bazel evidence lacks successful command, target, runtime test, or Rattle actions" >&2
  exit 1
}

echo "coordinate runtime evidence validated: command, target, test, Rattle action statuses, and compiler integrity"
