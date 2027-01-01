#!/bin/bash
# Render the level crossing film with several browsers at once: the software GL process uses one core, so N workers are ~N times faster.
# One page per browser: two pages sharing one GL process gave broken (tiled) frames. Bundles once (BUNDLE dir), workers take free chunks via lock dirs. COMP, STEP, WORKERS, CRF, REBUNDLE=1. Then joins, finds glitch frames, re-renders them.
cd "$(dirname "$0")/.."
COMP=${COMP:-Bahn1080}; STEP=${STEP:-90}; WORKERS=${WORKERS:-4}; CRF=${CRF:-16}
CH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome
OUT=${OUT:-$PWD/out/bahn/$COMP}; BUNDLE=${BUNDLE:-$PWD/out/bahn/bundle}; LOG=$OUT/render.log; mkdir -p $OUT/chunks $OUT/locks
rmdir $OUT/locks/* 2>/dev/null
[ -n "$REBUNDLE" -o ! -s $BUNDLE/index.html ] && npx remotion bundle src/index.ts --out-dir=$BUNDLE --log=error >> $LOG 2>&1
TOTAL=${TOTAL:-$(npx tsx -e "import {TOTAL_FRAMES} from './src/videos/bahnuebergang/timeline.ts'; console.log(TOTAL_FRAMES)")}
echo "start $(date +%T) total $TOTAL workers $WORKERS" >> $LOG
worker() {
  export REMOTION_TMP=$PWD/remotion-tmp/${TAG:-bu}_w$1; export TEMP=$REMOTION_TMP TMP=$REMOTION_TMP TMPDIR=$REMOTION_TMP; mkdir -p $REMOTION_TMP
  for ((a=0; a<TOTAL; a+=STEP)); do
    b=$((a+STEP-1)); [ $b -ge $TOTAL ] && b=$((TOTAL-1)); n=$(printf %05d $a); o=$OUT/chunks/c_$n.mp4
    [ -n "$SKIP_A" ] && [ $a -ge $SKIP_A ] && [ $a -lt $SKIP_B ] && continue  # range whose voice has not arrived yet
    [ -s "$o" ] && continue; mkdir $OUT/locks/$n 2>/dev/null || continue
    for try in 1 2 3; do
      npx remotion render $BUNDLE $COMP "$OUT/chunks/t_$n.mp4" --frames=$a-$b --scale=${SCALE:-1} --codec=h264 --crf=$CRF --muted --browser-executable=$CH --gl=swangle --concurrency=1 --timeout=600000 --log=error >> $LOG 2>&1 \
        && mv "$OUT/chunks/t_$n.mp4" "$o" && echo "w$1 done $a-$b $(date +%T)" >> $LOG && break
      echo "w$1 retry $a-$b ($try)" >> $LOG
    done
  done
}
for ((w=1; w<=WORKERS; w++)); do worker $w & sleep 3; done; wait
ls $OUT/chunks/c_*.mp4 | sed "s|^|file '|;s|$|'|" > $OUT/list.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i $OUT/list.txt -c copy $OUT/master.mp4
[ -n "$PREVIEW" ] && { echo "ALLDONE $TOTAL $(date +%T)" >> $LOG; exit; }
python3 scripts/te_badframes.py $OUT/master.mp4 > $OUT/bad.txt; echo "bad frames: $(wc -w < $OUT/bad.txt)" >> $LOG
[ -n "$(tr -d ' \n' < $OUT/bad.txt)" ] && node scripts/ba_fix_frames.mjs $COMP $OUT/fix_png $OUT/bad.txt >> $LOG 2>&1
echo "ALLDONE $TOTAL $(date +%T)" >> $LOG
