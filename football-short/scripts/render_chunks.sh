#!/bin/bash
# Render PenaltyShort720 in 60-frame chunks (fresh browser per chunk: software WebGL loses its context on long runs).
cd "$(dirname "$0")/.."
CH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome
export REMOTION_TMP=$PWD/remotion-tmp TEMP=$PWD/remotion-tmp TMP=$PWD/remotion-tmp
STEP=60; TOTAL=1020
for ((a=0; a<TOTAL; a+=STEP)); do
  b=$((a+STEP-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  out=out/penalty/chunks/c_$(printf %04d $a).mp4
  [ -s "$out" ] && continue
  for try in 1 2 3; do
    npx remotion render src/index.ts PenaltyShort720 "$out.tmp.mp4" --frames=$a-$b --codec=h264 --crf=14 \
      --browser-executable=$CH --gl=swangle --concurrency=2 --timeout=300000 --log=error >> out/penalty/chunks.log 2>&1 \
      && mv "$out.tmp.mp4" "$out" && echo "done $a-$b $(date +%T)" >> out/penalty/chunks.log && break
    echo "retry $a-$b ($try)" >> out/penalty/chunks.log
    rm -rf remotion-tmp/remotion-webpack-bundle-* 2>/dev/null
  done
  rm -rf remotion-tmp/remotion-webpack-bundle-* 2>/dev/null
done
echo ALLDONE >> out/penalty/chunks.log
