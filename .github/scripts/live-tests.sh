#!/usr/bin/env bash
# The live tests, shared out between one process and one browser per CPU (scripts/screenshots/shard.mjs).
# Without its browser every test would be skipped, and the job green for nothing: a skipped test fails.
set -euo pipefail

run() {
  log="$(mktemp)"
  SHARD="$1/$SHARDS" node --test --test-reporter=tap test/live.test.mjs > "$log" 2>&1 && status=0 || status=1
  cat "$log"
  if grep -q "# SKIP" "$log"; then
    echo "::error::live tests skipped: no browser"
    status=1
  fi
  return "$status"
}
export -f run
SHARDS="$(nproc)"
export SHARDS
seq "$SHARDS" | xargs -P "$SHARDS" -I{} bash -c 'run {}'
