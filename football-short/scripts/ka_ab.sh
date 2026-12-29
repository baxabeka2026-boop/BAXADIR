#!/bin/bash
# Which 90-frame pieces changed between two bundles? Renders every 15th frame small from both and compares. usage: ka_ab.sh OLD NEW TOTAL -> out/kaprun/ab/changed.txt
cd "$(dirname "$0")/.."; O=$PWD/out/kaprun/ab; mkdir -p $O; CH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome; T=$3; Q=$(( (T/90/4+1)*90 ))
for v in A:$1 B:$2; do n=${v%%:*}; b=${v#*:}; [ -n "$ONLY" ] && [ "$ONLY" != $n ] && continue
  for w in 0 1 2 3; do ( s=$((w*Q)); e=$((s+Q-1)); [ $e -ge $T ] && e=$((T-1)); export TMPDIR=$PWD/remotion-tmp/ab_$n$w; mkdir -p $TMPDIR
    npx remotion render $b Kaprun1080 $O/$n$w.mp4 --frames=$s-$e --every-nth-frame=15 --scale=0.25 --crf=12 --muted --browser-executable=$CH --gl=swangle --concurrency=1 --timeout=600000 --log=error ) & sleep 1; done; wait; done
