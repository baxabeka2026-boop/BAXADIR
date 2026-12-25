#!/bin/bash
# Re-render the second half of the signal scene (steady Zs 1) in 4K, one browser per range -> out/badaibling/signal/s_*.mp4 (bt709)
cd "$(dirname "$0")/.."; O=$PWD/out/badaibling/signal; B=$PWD/out/badaibling/bundle_zs; mkdir -p $O; CH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome
npx remotion bundle src/index.ts --out-dir=$B --log=error > $O/log.txt 2>&1
n=0; for r in 2590-2722 2723-2853 2854-2984; do n=$((n+1)); ( d=$PWD/remotion-tmp/ba_s$n; mkdir -p $d; export TEMP=$d TMP=$d TMPDIR=$d REMOTION_TMP=$d
  npx remotion render $B BadAibling4K $O/s_${r%-*}.mp4 --frames=$r --image-format=png --codec=h264 --crf=8 --color-space=bt709 --muted --browser-executable=$CH --gl=swangle --concurrency=1 --timeout=600000 --log=error >> $O/log.txt 2>&1; echo "range $r exit $? $(date +%T)" >> $O/log.txt ) & done; wait
for f in $O/s_*.mp4; do echo "$f $(ffprobe -v error -count_packets -show_entries stream=nb_read_packets,pix_fmt,color_space,color_range -of csv=p=0 $f) bad: $(python3 scripts/te_badframes.py $f $(basename $f .mp4 | tr -d s_))"; done; tail -5 $O/log.txt
