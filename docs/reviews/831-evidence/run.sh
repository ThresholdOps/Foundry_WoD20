#!/bin/bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
export WOD_REPO=${WOD_REPO:-$here/../dev/upstream-main}
test "$(git -C "$WOD_REPO" rev-parse HEAD)" = fc15340ee24fddd1102cb1d3bc05df201f0b801c
test -z "$(git -C "$WOD_REPO" status --porcelain --untracked-files=no)"
"${NODE:-node}" --experimental-test-isolation=none --test "$here/probe.mjs" | tee "$here/probe.tap"
