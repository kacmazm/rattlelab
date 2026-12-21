#!/usr/bin/env bash
set -euo pipefail

repo_root=$(cd "$(dirname "$0")/.." && pwd)
build_validator="$repo_root/scripts/validate-grid-build-evidence.sh"
runtime_validator="$repo_root/scripts/validate-grid-runtime-evidence.sh"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

build_target='//tests/rattlelab/grid:grid'
test_target='//tests/rattlelab/grid:grid_test'
hash=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef

write_bep() {
  local path=$1 code=$2 name=$3 overall=$4 target_success=$5 theorem_success=$6 test_status=$7
  jq -n -c --arg build_target "$build_target" --arg test_target "$test_target" \
    --arg name "$name" --arg test_status "$test_status" \
    --argjson code "$code" --argjson overall "$overall" \
    --argjson target_success "$target_success" --argjson theorem_success "$theorem_success" '
    {id:{buildFinished:{}},finished:{overallSuccess:$overall,exitCode:(
      (if $code == -1 then {} else {code:$code} end)
      + (if $name == "" then {} else {name:$name} end))}},
    {id:{targetCompleted:{label:$build_target}},completed:{success:$target_success}},
    {action:{type:"RattleTheorem",label:$build_target,success:$theorem_success}},
    {action:{type:"RattleTheorem",label:($build_target + ".tests"),success:$theorem_success}},
    {action:{type:"RattleVerdict",label:$build_target,success:$theorem_success}},
    {id:{targetCompleted:{label:$test_target}},completed:{success:$target_success}},
    {id:{testResult:{label:$test_target}},testResult:{status:$test_status}}' > "$path"
}

reject_build() {
  local label=$1 file=$2 actual=${3:-$hash}
  if "$build_validator" "$file" "$build_target" "$hash" "$actual" >/dev/null 2>&1; then
    echo "FAIL $label: invalid Grid build evidence was accepted" >&2
    exit 1
  fi
  echo "PASS Grid build rejects $label"
}

reject_runtime() {
  local label=$1 file=$2 before=${3:-$hash} after=${4:-$hash}
  if "$runtime_validator" "$file" "$build_target" "$test_target" "$hash" "$before" "$after" >/dev/null 2>&1; then
    echo "FAIL $label: invalid Grid runtime evidence was accepted" >&2
    exit 1
  fi
  echo "PASS Grid runtime rejects $label"
}

write_bep "$tmp/success-name.jsonl" -1 SUCCESS true true true PASSED
"$build_validator" "$tmp/success-name.jsonl" "$build_target" "$hash" "$hash"
"$runtime_validator" "$tmp/success-name.jsonl" "$build_target" "$test_target" "$hash" "$hash" "$hash"
echo "PASS SUCCESS representation accepted"

write_bep "$tmp/success-code.jsonl" 0 "" true true true PASSED
"$build_validator" "$tmp/success-code.jsonl" "$build_target" "$hash" "$hash"
"$runtime_validator" "$tmp/success-code.jsonl" "$build_target" "$test_target" "$hash" "$hash" "$hash"
echo "PASS numeric 0 representation accepted"

write_bep "$tmp/failed.jsonl" 1 FAILED false false false FAILED
reject_build "failed command" "$tmp/failed.jsonl"
reject_runtime "failed command or test" "$tmp/failed.jsonl"

write_bep "$tmp/missing-theorem.jsonl" -1 SUCCESS true true true PASSED
jq -c 'select(.action.type != "RattleTheorem")' "$tmp/missing-theorem.jsonl" > "$tmp/missing-theorem-only.jsonl"
reject_build "missing theorem action" "$tmp/missing-theorem-only.jsonl"
reject_runtime "missing theorem action" "$tmp/missing-theorem-only.jsonl"

write_bep "$tmp/wrong-target-theorem.jsonl" -1 SUCCESS true true true PASSED
jq -c 'if .action.type == "RattleTheorem" then .action.label = "//tests/rattlelab/coordinate:coordinate" else . end' \
  "$tmp/wrong-target-theorem.jsonl" > "$tmp/wrong-target-theorem-only.jsonl"
reject_build "coordinate-only theorem evidence" "$tmp/wrong-target-theorem-only.jsonl"

write_bep "$tmp/failed-theorem.jsonl" -1 SUCCESS true true false PASSED
reject_build "failed theorem action" "$tmp/failed-theorem.jsonl"
reject_runtime "failed theorem action" "$tmp/failed-theorem.jsonl"

write_bep "$tmp/missing-test.jsonl" -1 SUCCESS true true true PASSED
jq -c 'select(.id.testResult == null)' "$tmp/missing-test.jsonl" > "$tmp/missing-test-only.jsonl"
reject_runtime "missing runtime test result" "$tmp/missing-test-only.jsonl"

write_bep "$tmp/failed-test.jsonl" -1 SUCCESS true true true FAILED
reject_runtime "failed runtime test" "$tmp/failed-test.jsonl"

reject_build "changed compiler hash" "$tmp/success-name.jsonl" \
  ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff
reject_runtime "changed compiler hash" "$tmp/success-name.jsonl" "$hash" \
  ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff

write_bep "$tmp/contradictory.jsonl" 1 SUCCESS true true true PASSED
reject_build "contradictory BEP exit code" "$tmp/contradictory.jsonl"

printf '{not-json}\n' > "$tmp/malformed.jsonl"
reject_build "malformed BEP" "$tmp/malformed.jsonl"
reject_runtime "malformed BEP" "$tmp/malformed.jsonl"
reject_build "missing BEP" "$tmp/missing.jsonl"
reject_runtime "missing BEP" "$tmp/missing.jsonl"

echo "All Grid evidence validator regression cases passed"
