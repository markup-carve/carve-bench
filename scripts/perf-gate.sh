#!/usr/bin/env bash
# Full local perf gate, using the same setup, counter, and verdict as perf-nightly.
# Usage: scripts/perf-gate.sh <carve-js checkout> <carve-php checkout> <carve-rs checkout> [rounds]
set -euo pipefail
if [[ $# -lt 3 || $# -gt 4 ]]; then
  echo 'usage: scripts/perf-gate.sh <carve-js> <carve-php> <carve-rs> [rounds]' >&2
  exit 2
fi
root=$(cd "$(dirname "$0")/.." && pwd)
work="$root/perf/.work/local-$(date +%s)-$$"
export CARGO_TARGET_DIR=${CARGO_TARGET_DIR:-/var/tmp/cargo-shared/carve-rs-bench}
export CARGO_BUILD_JOBS=4
node "$root/perf/setup.mjs" --js "$1" --php "$2" --rs "$3" --work "$work" --keep-deps
node "$root/perf/orch.mjs" "$work/run.json" --work "$work" --rounds "${4:-3}"
node "$root/perf/compare.mjs" "$work/run.json" --ref main --md "$work/report.md" --json "$work/verdict.json"
echo "Perf report: $work/report.md"
