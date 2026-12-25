#!/bin/bash
# Render BadAiblingShort in resumable chunks with 3 separate one-tab browsers (own TMPDIR each: no tiled frames) -> out/badaibling/short/video.mp4
# usage: ba_short_render.sh [workers]   delete a chunk in out/badaibling/short/c to render it again
cd "$(dirname "$0")/.."; W=${1:-4}; O=out/badaibling/short; mkdir -p $O/c; CH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome; B=$PWD/$O/bundle; LAST=1511; STEP=84
npx remotion bundle src/index.ts --out-dir=$B --log=error || exit 1
R=(); N=0; for ((a=0;a<=LAST;a+=STEP)); do e=$((a+STEP-1)); [ $e -gt $LAST ] && e=$LAST; N=$((N+1)); [ -s $O/c/$(printf %05d $a).mp4 ] || R+=("$a-$e"); done
work() { export TMPDIR=$PWD/remotion-tmp/bs$1; mkdir -p $TMPDIR; for ((i=$1;i<${#R[@]};i+=W)); do r=${R[$i]}; f=$O/c/$(printf %05d ${r%-*}).mp4
  for try in 1 2; do npx remotion render $B BadAiblingShort $f.tmp.mp4 --frames=$r --codec=h264 --crf=14 --muted --image-format=jpeg --jpeg-quality=95 --browser-executable=$CH --gl=swangle --concurrency=1 --timeout=600000 --log=error && mv $f.tmp.mp4 $f && echo "done $r $(date +%T)" && break; done; done; }
for ((w=0;w<W;w++)); do work $w & done; wait
ls $O/c/?????.mp4 | sed "s|^|file '$PWD/|;s|$|'|" > $O/list.txt
[ $(wc -l < $O/list.txt) = $N ] && ffmpeg -y -v error -f concat -safe 0 -i $O/list.txt -c copy $O/video.mp4 && echo ALLDONE $(date +%T)
