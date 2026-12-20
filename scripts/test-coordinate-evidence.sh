#!/usr/bin/env bash
set -euo pipefail

repo_root=$(cd "$(dirname "$0")/.." && pwd)
validator="$repo_root/scripts/validate-coordinate-evidence.sh"
target="//tests/rattlelab/coordinate:coordinate_test"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

hash=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
jq -n -c \
  --arg target "$target" \
  '{id:{buildFinished:{}},finished:{exitCode:{code:0}}},
   {id:{targetCompleted:{label:$target}},completed:{success:true}},
   {id:{testResult:{label:$target}},testResult:{status:"PASSED"}},
   {action:{type:"RattleTheorem",success:true}},
   {action:{type:"RattleVerdict",success:true}}' > "$tmp/success.jsonl"

"$validator" "$tmp/success.jsonl" "$target" "$hash" "$hash" "$hash"
echo "PASS successful coordinate evidence accepted"

jq -n -c \
  --arg target "$target" \
  '{id:{buildFinished:{}},finished:{exitCode:{code:1}}},
   {id:{targetCompleted:{label:$target}},completed:{success:false}},
   {id:{testResult:{label:$target}},testResult:{status:"FAILED"}},
   {action:{type:"RattleTheorem",success:false}},
   {action:{type:"RattleVerdict",success:false}}' > "$tmp/failure.jsonl"
if "$validator" "$tmp/failure.jsonl" "$target" "$hash" "$hash" "$hash"; then
  echo "FAIL unsuccessful coordinate evidence was accepted" >&2
  exit 1
fi
echo "PASS unsuccessful command and proof evidence rejected"

if "$validator" "$tmp/success.jsonl" "$target" "$hash" "$hash" "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"; then
  echo "FAIL changed compiler hash was accepted" >&2
  exit 1
fi
echo "PASS changed compiler hash rejected"

echo "All coordinate evidence regression scenarios passed"
