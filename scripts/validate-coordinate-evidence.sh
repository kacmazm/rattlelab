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

if ! jq -e -s --arg target "$target" '
  ([.[] | select(.id.buildFinished != null)]) as $builds
  | ($builds | length) == 1
    and ($builds[0].finished != null)
    and ($builds[0].finished.overallSuccess == null or $builds[0].finished.overallSuccess == true)
    and ($builds[0].finished.exitCode != null)
    and (($builds[0].finished.exitCode | has("code") | not)
         or $builds[0].finished.exitCode.code == 0)
    and (($builds[0].finished.exitCode | has("name") | not)
         or $builds[0].finished.exitCode.name == "SUCCESS")
    and ($builds[0].finished.exitCode.code == 0
         or $builds[0].finished.exitCode.name == "SUCCESS")
    and ([.[] | select(.id.targetCompleted.label? == $target)] as $targets
         | ($targets | length) > 0
           and all($targets[]; .completed.success == true))
    and ([.[] | select(.id.testResult.label? == $target)] as $tests
         | ($tests | length) > 0
           and all($tests[]; .testResult.status == "PASSED"))
    and ([.[] | select(.action? != null
         and (.action.type // "" | startswith("Rattle")))]) as $rattle_actions
    | ($rattle_actions | length) > 0
      and all($rattle_actions[]; .action.success == true)
      and any($rattle_actions[]; .action.type == "RattleTheorem" and .action.success == true)
' "$events" >/dev/null; then
  echo "Bazel evidence lacks successful command, target, runtime test, or Rattle actions" >&2
  exit 1
fi

echo "coordinate runtime evidence validated: command, target, test, Rattle action statuses, and compiler integrity"
