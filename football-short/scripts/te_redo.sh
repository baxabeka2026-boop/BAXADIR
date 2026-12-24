#!/bin/bash
# Re-render frame ranges as PNG stills, one browser per range. usage: BUNDLE=dir te_redo.sh COMP a-b c-d ...  -> out/teneriffa/COMP/redo/*.png
cd "$(dirname "$0")/.."; C=$1; shift; O=$PWD/out/teneriffa/$C/redo; mkdir -p $O; n=0
for r in "$@"; do n=$((n+1)); ( d=$PWD/remotion-tmp/te_redo$n; mkdir -p $d; export TEMP=$d TMP=$d TMPDIR=$d REMOTION_TMP=$d
  npx remotion render $BUNDLE $C $O/r$n --sequence --image-format=png --frames=$r --concurrency=1 --browser-executable=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome --gl=swangle --timeout=600000 --log=error > $O/r$n.log 2>&1; echo "range $r exit $? $(ls $O/r$n | wc -l) $(date +%T)" >> $O/redo.log ) & done; wait; echo ALLDONE >> $O/redo.log
