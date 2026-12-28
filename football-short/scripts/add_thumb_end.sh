#!/bin/bash
# Append the user's thumbnail picture as the last 2 seconds of a finished video (soft low hit, fades out).
# usage: scripts/add_thumb_end.sh video.mp4 thumb.png out.mp4 [seconds=2]   (VOPT="-crf 18 -maxrate 14M -bufsize 28M -preset medium" limits the size)
set -e; V=$1; I=$2; O=$3; D=${4:-2}
IFS=, read -r W H R < <(ffprobe -v error -select_streams v -show_entries stream=width,height,r_frame_rate -of csv=p=0 "$V")
ffmpeg -y -v error -i "$V" -loop 1 -framerate $R -t $D -i "$I" -f lavfi -t $D -i "aevalsrc='0.42*sin(2*PI*(52*t-5*t*t))*exp(-2.4*t)+0.05*sin(2*PI*110*t)*exp(-1.6*t)':s=48000:c=stereo" -filter_complex \
"[0:v]fps=$R,setsar=1,format=yuv420p[a];[1:v]scale=$W:$H:force_original_aspect_ratio=increase:flags=lanczos,crop=$W:$H,fps=$R,setsar=1,format=yuv420p[b];[0:a]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=0:$(ffprobe -v error -select_streams v -show_entries stream=duration -of default=nk=1:nw=1 "$V")[x];[2:a]afade=t=in:d=0.01,afade=t=out:st=$(echo "$D-0.4"|bc -l):d=0.4,aformat=channel_layouts=stereo[y];[a][x][b][y]concat=n=2:v=1:a=1[v][s]" \
-map "[v]" -map "[s]" -c:v libx264 ${VOPT:--crf 15 -preset medium} -pix_fmt yuv420p -c:a aac -b:a 256k -movflags +faststart "$O"
