#!/bin/bash
# Render EschedeShort in resumable chunks (the 101 / question part first), join -> out/eschede/short/video.mp4
cd "$(dirname "$0")/.."; O=out/eschede/short; mkdir -p $O/c; CH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome
export TMPDIR=$PWD/remotion-tmp; B=$TMPDIR/es-short-bundle
npx remotion bundle src/index.ts --out-dir=$B --log=error || exit 1
for r in 660-879 0-219 220-439 440-659 880-1094; do
  f=$O/c/$(printf %05d ${r%-*}).mp4; [ -s $f ] && continue
  for try in 1 2; do npx remotion render $B EschedeShort $f.tmp.mp4 --frames=$r --codec=h264 --crf=14 --muted --image-format=jpeg --jpeg-quality=95 --browser-executable=$CH --gl=swangle --concurrency=4 --timeout=600000 --log=error && mv $f.tmp.mp4 $f && echo "done $r $(date +%T)" && break; done
done
ls $O/c/?????.mp4 | sed "s|^|file '$PWD/|;s|$|'|" > $O/list.txt
[ $(wc -l < $O/list.txt) = 5 ] && ffmpeg -y -v error -f concat -safe 0 -i $O/list.txt -c copy $O/video.mp4 && echo ALLDONE
