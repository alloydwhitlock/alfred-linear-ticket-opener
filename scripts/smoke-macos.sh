#!/bin/sh
set -eu
# Optional argument: directory holding workflow.js (defaults to the repository).
cd "${1:-$(dirname "$0")/..}"
ROOT="$(mktemp -d)"
trap 'rm -rf "$ROOT"' EXIT
export alfred_workflow_data="$ROOT/data"
export LINEAR_WORKSPACE=example
export LINEAR_TEAM=ENG
# Exercise the actual JXA Script Filter, not a mock. No browser opens.
for command in 'me' 'inbox' 'cycle' 'new' 'ENG-123' 'p sample-abcdef123456' 'i sample-abcdef123456'; do
  /usr/bin/osascript -l JavaScript workflow.js filter "$command" |
    node -e 'const fs=require("fs"),a=JSON.parse(fs.readFileSync(0,"utf8")); if(!a.items.some(i=>i.valid&&i.arg)) process.exit(1)'
done
echo "PASS — macOS JXA Script Filter smoke test"
