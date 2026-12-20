#!/usr/bin/env bash
set -euo pipefail

repo_root=$(cd "$(dirname "$0")/.." && pwd)
validator="$repo_root/scripts/validate-coordinate-build-evidence.sh"
target="//tests/rattlelab/coordinate:coordinate"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

hash=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
jq -n -c \
  --arg target "$target" \
  '{id:{buildFinished:{}},finished:{exitCode:{code:0}}},
   {id:{targetCompleted:{label:$target}},completed:{success:true}},
   {action:{type:"RattleTheorem",success:true}},
   {action:{type:"RattleVerdict",success:true}}' > "$tmp/success.jsonl"

"$validator" "$tmp/success.jsonl" "$target" "$hash" "$hash"
echo "PASS successful coordinate build and theorem evidence accepted"

jq -n -c \
  --arg target "$target" \
  '{id:{buildFinished:{}},finished:{exitCode:{code:1}}},
   {id:{targetCompleted:{label:$target}},completed:{success:false}},
   {action:{type:"RattleTheorem",success:false}}' > "$tmp/failure.jsonl"
if "$validator" "$tmp/failure.jsonl" "$target" "$hash" "$hash"; then
  echo "FAIL failed build or proof evidence was accepted" >&2
  exit 1
fi
echo "PASS failed command, target, or proof evidence rejected"

jq -n -c \
  --arg target "$target" \
  '{id:{buildFinished:{}},finished:{exitCode:{code:0}}},
   {id:{targetCompleted:{label:$target}},completed:{success:true}}' > "$tmp/no-theorem.jsonl"
if "$validator" "$tmp/no-theorem.jsonl" "$target" "$hash" "$hash"; then
  echo "FAIL build without checked theorem evidence was accepted" >&2
  exit 1
fi
echo "PASS missing theorem action rejected"

if "$validator" "$tmp/success.jsonl" "$target" "$hash" \
  "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"; then
  echo "FAIL changed compiler hash was accepted" >&2
  exit 1
fi
echo "PASS changed compiler hash rejected"

echo "All coordinate build evidence regression scenarios passed"
