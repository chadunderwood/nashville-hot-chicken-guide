#!/bin/bash
set -euo pipefail
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/qa"
mkdir -p "$OUT"
cd "$OUT"

shot() {
  local name="$1" w="$2" h="$3" url="$4"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars \
    --disable-http-cache \
    --window-size="${w},${h}" \
    --screenshot="${name}.png" \
    --virtual-time-budget=5000 \
    --force-device-scale-factor=1 \
    "$url"
  echo "wrote ${name}.png"
}

shot home-320 320 780 "http://127.0.0.1:8877/"
shot venues-320 320 1000 "http://127.0.0.1:8877/venues.html?spice=5&price=2"
shot venue-320 320 1000 "http://127.0.0.1:8877/venue.html?slug=princes-hot-chicken-south"
ls -la "$OUT"
