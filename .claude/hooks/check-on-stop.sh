#!/bin/sh
# Runs the fast checks when Claude Code finishes a turn, so problems show up before a push.
cd "$CLAUDE_PROJECT_DIR" || exit 0
[ -d node_modules ] || exit 0
grep -q '"check"' package.json || exit 0
out=$(pnpm -s run check 2>&1) || { echo "$out" >&2; exit 2; }
exit 0
