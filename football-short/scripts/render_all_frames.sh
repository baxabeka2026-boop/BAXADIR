#!/bin/bash
# 3 workers over interleaved frames; each worker restarts until its frames all exist (resumable).
cd "$(dirname "$0")/.."
export CHROME_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome GL=swangle COMP=PenaltyShort720
DIR=out/penalty/frames; N=3
worker() { local o=$1; export REMOTION_TMP=$PWD/remotion-tmp/w$o
  for try in 1 2 3 4 5 6; do node scripts/render_frames.mjs $DIR 0 1019 $N $o >> out/penalty/frames_w$o.log 2>&1 && break; echo "restart w$o $try" >> out/penalty/frames.log; done
  rm -rf $REMOTION_TMP; }
for o in $(seq 0 $((N-1))); do worker $o & done; wait
echo "FRAMES $(ls $DIR/f_*.jpg | wc -l)" >> out/penalty/frames.log
