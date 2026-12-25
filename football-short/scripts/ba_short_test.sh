#!/bin/bash
# Two stills of every shot of the Bad Aibling Short -> $1/f_*.png + sheet.jpg. usage: ba_short_test.sh outdir [frames]
cd "$(dirname "$0")/.."; O=$1; FR=${2:-$(seq 0 31)}; mkdir -p $O; rm -f "${O:?}"/f_*.png; n=0; for f in $FR; do echo $f >> $O/l$((n%3)).tmp; n=$((n+1)); done
for i in 0 1 2; do [ -s $O/l$i.tmp ] && node scripts/ba_fix_frames.mjs BaShotTest $O $O/l$i.tmp > $O/log$i.txt 2>&1 & done; wait; rm -f "${O:?}"/l?.tmp
ffmpeg -y -v error -pattern_type glob -i "$O/f_*.png" -vf "scale=320:-1,tile=${COLS:-8}x${ROWS:-4}" -frames:v 1 $O/sheet.jpg; ls $O/*.png | wc -l; tail -qn2 $O/log?.txt
