#!/bin/bash
# Mux the finished picture with the mix and measure the result. usage: te_finish.sh COMP out.mp4 [thumb.png -> appended for 2 s]
cd "$(dirname "$0")/.."; O=out/teneriffa/$1; OUT=$2
if [ -n "$(tr -d ' \n' < $O/bad.txt)" ]; then python3 scripts/la_patch.py $O/master.mp4 $O/fix_png out/teneriffa/mix_final.wav "$OUT" ${RATE:-16}
else ffmpeg -y -v error -i $O/master.mp4 -i out/teneriffa/mix_final.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -shortest -movflags +faststart "$OUT"; fi
[ -n "$3" ] && scripts/add_thumb_end.sh "$OUT" "$3" "${OUT%.mp4}_final.mp4" && OUT="${OUT%.mp4}_final.mp4"
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration,r_frame_rate,bit_rate -show_entries format=duration,size -of compact "$OUT"
