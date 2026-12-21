#!/usr/bin/env bash
set -euo pipefail

repo_root=$(cd "$(dirname "$0")/.." && pwd)
validator="$repo_root/scripts/validate-coordinate-evidence.sh"
target="//tests/rattlelab/coordinate:coordinate_test"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

hash=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
write_bep() {
  local path=$1 exit_code=$2 exit_name=$3 overall=$4 target_success=$5 test_status=$6 theorem_success=$7
  jq -n -c \
    --arg target "$target" --arg name "$exit_name" --arg test_status "$test_status" \
    --argjson code "$exit_code" --argjson overall "$overall" \
    --argjson target_success "$target_success" --argjson theorem_success "$theorem_success" '
    {id:{buildFinished:{}},finished:{overallSuccess:$overall,exitCode:(
      (if $code == -1 then {} else {code:$code} end)
      + (if $name == "" then {} else {name:$name} end))}},
    {id:{targetCompleted:{label:$target}},completed:{success:$target_success}},
    {id:{testResult:{label:$target}},testResult:{status:$test_status}},
    {action:{type:"RattleTheorem",success:$theorem_success}},
    {action:{type:"RattleVerdict",success:true}}' > "$path"
}
expect_rejected() {
  local label=$1 file=$2 expected=$3 actual=${4:-$3}
  if "$validator" "$file" "$target" "$expected" "$actual" >/dev/null 2>&1; then
    echo "FAIL $label: invalid evidence was accepted" >&2
    exit 1
  fi
  echo "PASS $label rejected"
}

write_bep "$tmp/success-name.jsonl" -1 SUCCESS true true PASSED true
"$validator" "$tmp/success-name.jsonl" "$target" "$hash" "$hash" "$hash"
echo "PASS SUCCESS representation accepted"

write_bep "$tmp/success-code.jsonl" 0 "" true true PASSED true
"$validator" "$tmp/success-code.jsonl" "$target" "$hash" "$hash" "$hash"
echo "PASS numeric 0 representation accepted"

write_bep "$tmp/failed-build.jsonl" 1 FAILED false false FAILED false
expect_rejected "failed build and test" "$tmp/failed-build.jsonl" "$hash"

write_bep "$tmp/missing-test.jsonl" -1 SUCCESS true true PASSED true
jq -c 'select(.id.testResult == null)' "$tmp/missing-test.jsonl" > "$tmp/missing-test-only.jsonl"
expect_rejected "missing runtime test evidence" "$tmp/missing-test-only.jsonl" "$hash"

write_bep "$tmp/failed-theorem.jsonl" -1 SUCCESS true true PASSED false
expect_rejected "failed theorem action" "$tmp/failed-theorem.jsonl" "$hash"

expect_rejected "changed compiler hash" "$tmp/success-name.jsonl" "$hash" \
  "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"

printf '{not-json}\n' > "$tmp/malformed.jsonl"
expect_rejected "malformed BEP" "$tmp/malformed.jsonl" "$hash"
expect_rejected "missing BEP" "$tmp/missing.jsonl" "$hash"

write_bep "$tmp/contradictory.jsonl" 1 SUCCESS true true PASSED true
expect_rejected "contradictory exit status" "$tmp/contradictory.jsonl" "$hash"

echo "All coordinate runtime evidence regression scenarios passed"
