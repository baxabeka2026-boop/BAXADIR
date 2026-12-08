#!/bin/sh
# Football Stick Stars demo: render, mix, mux.
LIB="${LIB:-$HOME/lemo-opuscar}"
P="$(cd "$(dirname "$0")" && pwd)"
OUT="${OUT:-$P/../messi-ronaldo.mp4}"
set -e
cd "$LIB"
node core/render/video.mjs "$P" --size 1080x1920 --fps 60 --workers 2 --out "$P/out/video.mp4"
LIB="$LIB" python3 "$P/mix.py"
sh core/render/mux.sh "$P/out/video.mp4" "$P/out/mix.wav" "$OUT" 60 0
echo "-> $OUT"
