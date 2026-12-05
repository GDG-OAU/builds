#!/usr/bin/env bash
# Renders link-preview images from design/og/og.html with headless Chrome. Needs Google Chrome.
#   scripts/render-og.sh                                   site images: public/og-home.jpg, og-gallery.jpg, og-leaderboard.jpg
#   scripts/render-og.sh event <slug> "Builders" "Jam 2026" "Time to build something creative, real and bold"
#                                                          one event: public/og/<slug>.jpg (set content.ogImagePath to /og/<slug>.jpg)
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
PORT=8799
python3 -m http.server "$PORT" --directory design/og >/dev/null 2>&1 &
SERVER=$!
trap 'kill $SERVER' EXIT
sleep 1

enc() { python3 -c 'import sys,urllib.parse; print(urllib.parse.quote(sys.argv[1]))' "$1"; }

render() { # out upper main pill
  local tmp; tmp="$(mktemp -d)/og.png"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1200,630 --virtual-time-budget=8000 \
    --screenshot="$tmp" "http://127.0.0.1:$PORT/og.html?upper=$(enc "$2")&main=$(enc "$3")&pill=$(enc "$4")" 2>/dev/null
  sips -s format jpeg -s formatOptions 84 "$tmp" --out "$1" >/dev/null
  echo "wrote $1"
}

if [ "${1:-}" = "event" ]; then
  mkdir -p public/og
  render "public/og/$2.jpg" "$3" "$4" "$5"
else
  render public/og-home.jpg "GDG" "Builds" "What students built at GDG hackathons"
  render public/og-gallery.jpg "GDG Builds" "Projects" "See what students built"
  render public/og-leaderboard.jpg "GDG Builds" "Leaderboard" "Who's leading right now"
fi
