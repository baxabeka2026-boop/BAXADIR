#!/bin/bash
# Render Teneriffa in chunks, then find frames the software renderer corrupted (horizontal stripe pattern),
# re-render those one by one and patch them in. COMP=Teneriffa1080 (default) or Teneriffa4K.
cd "$(dirname "$0")/.."
COMP=${COMP:-Teneriffa1080}
CH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome
export REMOTION_TMP=$PWD/remotion-tmp TEMP=$PWD/remotion-tmp TMP=$PWD/remotion-tmp
OUT=out/teneriffa/$COMP; mkdir -p $OUT/chunks
TOTAL=$(npx tsx -e "import {TOTAL_FRAMES} from './src/videos/teneriffa/timeline.ts'; console.log(TOTAL_FRAMES)")
STEP=${STEP:-240}
for ((a=${FROM:-0}; a<${TO:-$TOTAL}; a+=STEP)); do
  b=$((a+STEP-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  out=$OUT/chunks/c_$(printf %05d $a).mp4
  [ -s "$out" ] && continue
  for try in 1 2 3; do
    npx remotion render src/index.ts $COMP "$out.tmp.mp4" --frames=$a-$b --codec=h264 --crf=${CRF:-16} --muted \
      --browser-executable=$CH --gl=swangle --concurrency=${CONC:-4} --timeout=600000 --log=error >> $OUT/render.log 2>&1 \
      && mv "$out.tmp.mp4" "$out" && echo "done $a-$b $(date +%T)" >> $OUT/render.log && break
    echo "retry $a-$b ($try)" >> $OUT/render.log
  done
  rm -rf remotion-tmp/remotion-webpack-bundle-* 2>/dev/null
done
ls $OUT/chunks/c_*.mp4 | sed "s|^|file '$PWD/|;s|$|'|" > $OUT/list.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i $OUT/list.txt -c copy $OUT/master.mp4
python3 scripts/la_badframes.py $OUT/master.mp4 > $OUT/bad.txt
echo "bad frames: $(wc -w < $OUT/bad.txt)" >> $OUT/render.log
if [ -s $OUT/bad.txt ]; then node scripts/ba_fix_frames.mjs $COMP $OUT/fix_png $OUT/bad.txt >> $OUT/render.log 2>&1; fi
echo "ALLDONE $TOTAL" >> $OUT/render.log
