#!/bin/bash
# 3 workers over interleaved frames of TrautmannShort (1080x1920); resumable: frames on disk are skipped.
cd "$(dirname "$0")/.."
export CHROME_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome GL=swangle COMP=${COMP:-TrautmannShort}
DIR=out/trautmann/frames; N=3; mkdir -p $DIR
worker() { local o=$1; export REMOTION_TMP=$PWD/remotion-tmp/t$o
  for try in 1 2 3 4 5 6; do node scripts/render_frames.mjs $DIR 0 2069 $N $o >> out/trautmann/frames_w$o.log 2>&1 && break; echo "restart w$o $try" >> out/trautmann/frames.log; done; }
for o in $(seq 0 $((N-1))); do worker $o & done; wait
echo "FRAMES $(ls $DIR/f_*.jpg | wc -l)" >> out/trautmann/frames.log
