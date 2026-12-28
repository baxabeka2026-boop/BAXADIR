#!/bin/bash
# Final 4K file: picture + clean mix (encoded once) + the user's thumbnail for 2 s, two-pass x264 so the file stays under the 400 MiB send limit.
# usage: scripts/wu_finish4k.sh master.mp4 mix.wav thumb.png out.mp4 [video Mbit/s=18]
set -e; V=$1; A=$2; I=$3; O=$4; B=${5:-18}; D=2; L=$(mktemp -d); trap 'rm -rf "$L"' EXIT
IFS=, read -r W H R _ < <(ffprobe -v error -select_streams v -show_entries stream=width,height,r_frame_rate -of csv=p=0 "$V"); T=$(ffprobe -v error -select_streams v -show_entries stream=duration -of default=nk=1:nw=1 "$V")
PIC="[0:v]fps=$R,setsar=1,scale=in_range=full:out_range=tv,format=yuv420p[a];[1:v]scale=$W:$H:force_original_aspect_ratio=increase:flags=lanczos,crop=$W:$H,fps=$R,setsar=1,format=yuv420p[b];[a][b]concat=n=2:v=1:a=0[v]"
ENC="-c:v libx264 -preset medium -b:v ${B}M -maxrate 45M -bufsize 60M -profile:v high -pix_fmt yuv420p -color_range tv"
ffmpeg -nostdin -y -v error -i "$V" -loop 1 -framerate $R -t $D -i "$I" -filter_complex "$PIC" -map "[v]" $ENC -pass 1 -passlogfile $L/p -f null /dev/null
ffmpeg -nostdin -y -v error -i "$V" -loop 1 -framerate $R -t $D -i "$I" -i "$A" -f lavfi -t $D -i "aevalsrc='0.42*sin(2*PI*(52*t-5*t*t))*exp(-2.4*t)+0.05*sin(2*PI*110*t)*exp(-1.6*t)':s=48000:c=stereo" -filter_complex \
"$PIC;[2:a]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=0:$T[x];[3:a]afade=t=in:d=0.01,afade=t=out:st=1.6:d=0.4,aformat=channel_layouts=stereo[y];[x][y]concat=n=2:v=0:a=1[s]" -map "[v]" -map "[s]" $ENC -pass 2 -passlogfile $L/p -c:a aac -b:a 320k -movflags +faststart "$O"
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration,bit_rate,color_range -show_entries format=duration,size -of compact "$O"
