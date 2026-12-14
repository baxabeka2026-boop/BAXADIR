#!/bin/bash
# Render Bad Aibling in chunks. COMP=BadAibling4K (default) or BadAibling1080.
cd "$(dirname "$0")/.."
COMP=${COMP:-BadAibling4K}
CH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome
export REMOTION_TMP=$PWD/remotion-tmp TEMP=$PWD/remotion-tmp TMP=$PWD/remotion-tmp
OUT=out/badaibling/$COMP; mkdir -p $OUT/chunks
TOTAL=$(npx tsx -e "import {TOTAL_FRAMES} from './src/videos/badaibling/timeline.ts'; console.log(TOTAL_FRAMES)")
STEP=${STEP:-300}
for ((a=${FROM:-0}; a<${TO:-$TOTAL}; a+=STEP)); do
  b=$((a+STEP-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  out=$OUT/chunks/c_$(printf %05d $a).mp4
  [ -s "$out" ] && continue
  for try in 1 2 3; do
    npx remotion render src/index.ts $COMP "$out.tmp.mp4" --frames=$a-$b --codec=h264 --crf=16 --muted \
      --browser-executable=$CH --gl=swangle --concurrency=${CONC:-4} --timeout=600000 --log=error >> $OUT/render.log 2>&1 \
      && mv "$out.tmp.mp4" "$out" && echo "done $a-$b $(date +%T)" >> $OUT/render.log && break
    echo "retry $a-$b ($try)" >> $OUT/render.log
  done
  rm -rf remotion-tmp/remotion-webpack-bundle-* 2>/dev/null
done
echo "ALLDONE $TOTAL" >> $OUT/render.log
