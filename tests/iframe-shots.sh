#!/bin/bash
set -euo pipefail
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/qa"
cd "$OUT"

shot() {
  local name="$1" w="$2" h="$3" url="$4"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars \
    --disable-http-cache \
    --window-size="${w},${h}" \
    --screenshot="${name}.png" \
    --virtual-time-budget=5000 \
    "$url"
  echo "wrote ${name}.png $(wc -c < "${name}.png") bytes"
}

shot iframe-home-320 360 920 "http://127.0.0.1:8877/qa/frame-home.html"
shot iframe-venues-320 360 1140 "http://127.0.0.1:8877/qa/frame-venues.html"
shot iframe-venue-320 360 1140 "http://127.0.0.1:8877/qa/frame-venue.html"
ls -la iframe-*.png
