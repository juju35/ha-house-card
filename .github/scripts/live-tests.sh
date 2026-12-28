#!/usr/bin/env bash
# The live tests, shared out between one process and one browser per CPU (scripts/screenshots/shard.mjs), or the share
# asked for alone (SHARD=1/2).
# Without its browser every test would be skipped, and the job green for nothing: a skipped test fails.
set -euo pipefail

run() {
  log="$(mktemp)"
  SHARD="$1" node --test --test-reporter=tap test/live.test.mjs > "$log" 2>&1 && status=0 || status=1
  cat "$log"
  if grep -q "# SKIP" "$log"; then
    echo "::error::live tests skipped: no browser"
    status=1
  fi
  return "$status"
}
export -f run
if [ -n "${SHARD:-}" ]; then
  run "$SHARD"
else
  CPUS="$(nproc)"
  seq "$CPUS" | xargs -P "$CPUS" -I{} bash -c "run {}/$CPUS"
fi
