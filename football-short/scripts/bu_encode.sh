#!/bin/bash
# Final file for sending and YouTube: master picture + mix_final.wav, two-pass x264, size kept under the 400 MiB send limit. No thumbnail at the end.
# usage: scripts/bu_encode.sh master.mp4 out.mp4 [size in MB = 408]
set -e; cd "$(dirname "$0")/.."; V=$1; O=$2; A=out/bahn/mix_final.wav; T=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V"); B=$(python3 -c "print(int((${3:-408}e6 * 8 / $T - 262000) / 1000))")
L=$(mktemp -d -p remotion-tmp); ENC="-c:v libx264 -preset medium -b:v ${B}k -maxrate 20M -bufsize 30M -profile:v high -pix_fmt yuv420p"; echo "video ${B} kbit/s"
ffmpeg -nostdin -y -v error -i "$V" -an $ENC -pass 1 -passlogfile "$L/p" -f null /dev/null
ffmpeg -nostdin -y -v error -i "$V" -i $A -map 0:v -map 1:a $ENC -pass 2 -passlogfile "$L/p" -af "apad,atrim=0:$T" -c:a aac -b:a 256k -movflags +faststart "$O"
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration,bit_rate -show_entries format=duration,size -of compact "$O"
