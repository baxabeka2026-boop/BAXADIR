#!/bin/bash
# Contact sheet of consecutive rendered parts (every Nth frame of the picture band). usage: te_sheet.sh COMP out.jpg every cols part...
C=out/teneriffa/$1/chunks; o=$2; e=$3; k=$4; shift 4; d=$(mktemp -d); for n in "$@"; do ffmpeg -y -v error -threads 1 -i $C/c_$n.mp4 -vf "select='not(mod(n\,$e))',scale=480:270,crop=480:238:0:32,drawtext=text='%{eif\:n*$e+$((10#$n))\:d}':x=4:y=4:fontsize=16:fontcolor=yellow" -vsync 0 $d/${n}_%03d.png & done; wait
cat $(ls $d/*.png) | ffmpeg -y -v error -f image2pipe -framerate 1 -i - -vf "tile=${k}x$(( ($(ls $d/*.png | wc -l)+k-1)/k ))" -frames:v 1 $o; rm -rf "${d:?}"
