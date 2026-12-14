#!/bin/bash
# Render the Ueberlingen composition in chunks (fresh browser per chunk: software WebGL loses context on long runs).
cd "$(dirname "$0")/.."
CH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome
export REMOTION_TMP=$PWD/remotion-tmp TEMP=$PWD/remotion-tmp TMP=$PWD/remotion-tmp
mkdir -p out/ueberlingen/chunks
TOTAL=$(npx tsx -e "import {TOTAL_FRAMES} from './src/videos/ueberlingen/timeline.ts'; console.log(TOTAL_FRAMES)")
STEP=600
for ((a=0; a<TOTAL; a+=STEP)); do
  b=$((a+STEP-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  out=out/ueberlingen/chunks/c_$(printf %05d $a).mp4
  [ -s "$out" ] && continue
  for try in 1 2 3; do
    npx remotion render src/index.ts Ueberlingen "$out.tmp.mp4" --frames=$a-$b --codec=h264 --crf=18 --muted \
      --browser-executable=$CH --gl=swangle --concurrency=4 --timeout=300000 --log=error >> out/ueberlingen/render.log 2>&1 \
      && mv "$out.tmp.mp4" "$out" && echo "done $a-$b $(date +%T)" >> out/ueberlingen/render.log && break
    echo "retry $a-$b ($try)" >> out/ueberlingen/render.log
  done
  rm -rf remotion-tmp/remotion-webpack-bundle-* 2>/dev/null
done
echo "ALLDONE $TOTAL" >> out/ueberlingen/render.log
