#!/bin/bash
# Stills of BadAiblingShort at the given frames with everything on top -> $1/f_*.png + sheet.jpg. usage: ba_short_stills.sh outdir "frames" cols
cd "$(dirname "$0")/.."; O=$1; mkdir -p $O; rm -f "${O:?}"/f_*.png "${O:?}"/l?.tmp; n=0; for f in $2; do echo $f >> $O/l$((n%3)).tmp; n=$((n+1)); done
for i in 0 1 2; do [ -s $O/l$i.tmp ] && node scripts/ba_fix_frames.mjs BadAiblingShort $O $O/l$i.tmp > $O/log$i.txt 2>&1 & done; wait; rm -f "${O:?}"/l?.tmp; c=${3:-7}
ffmpeg -y -v error -pattern_type glob -i "$O/f_*.png" -vf "scale=360:-1,tile=${c}x$(((n+c-1)/c))" -frames:v 1 $O/sheet.jpg; grep -h rror $O/log?.txt | head -3; ls $O/f_*.png | wc -l
