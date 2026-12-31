#!/bin/sh
# Test, build, and verify the exact package users will download (macOS only).
# Usage: sh scripts/verify.sh [expected-version, e.g. v2.1.0]
# Leaves the verified package and checksum in dist/.
set -eu
cd "$(dirname "$0")/.."
EXPECTED="${1:-}"
ASSET="Linear-Ticket-Opener.alfredworkflow"
if [ "$(uname)" != Darwin ]; then
  echo "verify.sh requires macOS. Elsewhere, run: node test.js && python3 scripts/build.py" >&2
  exit 1
fi
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

echo "==> Source tests"
node test.js
sh scripts/smoke-macos.sh

echo "==> Reproducible build"
python3 scripts/build.py --expected-version "$EXPECTED"
python3 scripts/build.py --expected-version "$EXPECTED" --output-dir "$WORK/rebuild"
cmp "dist/$ASSET" "$WORK/rebuild/$ASSET"
(cd dist && shasum -a 256 -c "$ASSET.sha256")

echo "==> Package contents"
unzip -q "dist/$ASSET" -d "$WORK/package"
plutil -lint "$WORK/package/info.plist"
for file in info.plist workflow.js icon.png README.md LICENSE; do
  cmp "$file" "$WORK/package/$file"
done

echo "==> Packaged workflow"
sh scripts/smoke-macos.sh "$WORK/package"

# Pin and unpin with real JXA and temporary storage. No browser opens.
# Notifications can fail on headless machines, so assert on the saved state.
export alfred_workflow_data="$WORK/data" LINEAR_WORKSPACE=example LINEAR_TEAM=ENG
action() {
  (cd "$WORK/package" && /usr/bin/osascript -l JavaScript workflow.js action "$1") || true
}
expect_favorites() {
  node -e 'const s=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")); if(s.favorites.length!==Number(process.argv[2])){console.error("Unexpected favorites",s.favorites);process.exit(1)}' "$WORK/data/state.json" "$1"
}
action '{"type":"pin","value":"ENG-123"}'
expect_favorites 1
action '{"type":"unpin","value":"https://linear.app/example/issue/ENG-123"}'
expect_favorites 0
echo "PASS — packaged pin, save, and unpin"

echo "Verified dist/$ASSET"
