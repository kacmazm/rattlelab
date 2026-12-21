#!/usr/bin/env bash
set -euo pipefail

repo_root=$(cd "$(dirname "$0")/.." && pwd)
validator="$repo_root/scripts/validate-coordinate-build-evidence.sh"
target="//tests/rattlelab/coordinate:coordinate"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

hash=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
write_bep() {
  local path=$1 exit_code=$2 exit_name=$3 overall=$4 target_success=$5 theorem_success=$6
  jq -n -c \
    --arg target "$target" --arg name "$exit_name" \
    --argjson code "$exit_code" --argjson overall "$overall" \
    --argjson target_success "$target_success" --argjson theorem_success "$theorem_success" '
    {id:{buildFinished:{}},finished:{overallSuccess:$overall,exitCode:(
      (if $code == -1 then {} else {code:$code} end)
      + (if $name == "" then {} else {name:$name} end))}},
    {id:{targetCompleted:{label:$target}},completed:{success:$target_success}},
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

# Bazel 9.3.1 currently emits exitCode.name=SUCCESS with overallSuccess=true.
write_bep "$tmp/success-name.jsonl" -1 SUCCESS true true true
"$validator" "$tmp/success-name.jsonl" "$target" "$hash" "$hash"
echo "PASS SUCCESS representation accepted"

# Older/alternate BEP producers may expose the numeric code instead.
write_bep "$tmp/success-code.jsonl" 0 "" true true true
"$validator" "$tmp/success-code.jsonl" "$target" "$hash" "$hash"
echo "PASS numeric 0 representation accepted"

write_bep "$tmp/failed-build.jsonl" 1 FAILED false false false
expect_rejected "failed build" "$tmp/failed-build.jsonl" "$hash"

write_bep "$tmp/no-theorem.jsonl" -1 SUCCESS true true true
jq -c 'select(.action.type != "RattleTheorem")' "$tmp/no-theorem.jsonl" > "$tmp/no-theorem-only.jsonl"
expect_rejected "missing theorem evidence" "$tmp/no-theorem-only.jsonl" "$hash"

write_bep "$tmp/failed-theorem.jsonl" -1 SUCCESS true true false
expect_rejected "failed theorem action" "$tmp/failed-theorem.jsonl" "$hash"

expect_rejected "changed compiler hash" "$tmp/success-name.jsonl" "$hash" \
  "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"

printf '{not-json}\n' > "$tmp/malformed.jsonl"
expect_rejected "malformed BEP" "$tmp/malformed.jsonl" "$hash"
expect_rejected "missing BEP" "$tmp/missing.jsonl" "$hash"

# Contradictory success fields must never pass.
write_bep "$tmp/contradictory.jsonl" 1 SUCCESS true true true
expect_rejected "contradictory exit status" "$tmp/contradictory.jsonl" "$hash"

# Validate the actual successful Bazel 9.3.1 artifact that exposed the old bug.
actual_bep="$repo_root/research/artifacts/coordinate-validation-50808617775/rattlelab-coordinate-50808617775/bazel-build-events.json"
actual_hash=f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0
"$validator" "$actual_bep" "$target" "$actual_hash" "$actual_hash"
echo "PASS preserved run 50808617775 artifact accepted"

echo "All coordinate build evidence regression scenarios passed"
