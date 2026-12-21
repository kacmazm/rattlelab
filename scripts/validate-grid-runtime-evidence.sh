#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 6 ]]; then
  echo "usage: $0 TEST_BEP_JSONL BUILD_TARGET TEST_TARGET EXPECTED_SHA256 BEFORE_SHA256 AFTER_SHA256" >&2
  exit 64
fi

events=$1
build_target=$2
test_target=$3
expected_sha256=$4
before_sha256=$5
after_sha256=$6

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
[[ -s "$events" ]] || { echo "Bazel test evidence is missing or empty" >&2; exit 1; }

if ! jq -e -s --arg build_target "$build_target" --arg test_target "$test_target" '
  ([.[] | select(.id.buildFinished != null)]) as $builds
  | ($builds | length) == 1
    and ($builds[0].finished.overallSuccess == true)
    and ($builds[0].finished.exitCode != null)
    and (($builds[0].finished.exitCode | has("code") | not)
         or $builds[0].finished.exitCode.code == 0)
    and (($builds[0].finished.exitCode | has("name") | not)
         or $builds[0].finished.exitCode.name == "SUCCESS")
    and (($builds[0].finished.exitCode.code == 0)
         or ($builds[0].finished.exitCode.name == "SUCCESS"))
    and ([.[] | select(.id.targetCompleted.label? == $test_target)] as $targets
         | ($targets | length) > 0
           and all($targets[]; .completed.success == true))
    and ([.[] | select(.id.testResult.label? == $test_target)] as $tests
         | ($tests | length) > 0
           and all($tests[]; .testResult.status == "PASSED"))
    and ([.[] | select(.action? != null
         and (.action.type // "" | startswith("Rattle")))]) as $rattle_actions
    | ($rattle_actions | length) > 0
      and all($rattle_actions[]; .action.success == true)
      and any($rattle_actions[];
          .action.type == "RattleTheorem"
          and .action.label == ($build_target + ".tests")
          and .action.success == true)
' "$events" >/dev/null; then
  echo "Bazel evidence lacks successful Grid test theorem, runtime test, target completion, or Rattle actions" >&2
  exit 1
fi

echo "grid runtime evidence validated: exact Grid test theorem action, passed test, BEP success, compiler integrity"
