#!/bin/bash
# out/bahn/mix.wav -> mix_final.wav at -14 LUFS, true peak below -1: one constant gain plus an oversampled peak limiter (loudnorm would ride the level because the crashes peak 18 dB above the voice)
cd "$(dirname "$0")/.."; I=out/bahn/mix.wav; O=out/bahn/mix_final.wav; lufs() { ffmpeg -hide_banner -nostats -i $1 -af ebur128=framelog=quiet -f null - 2>&1 | awk '/I:/{v=$2} END{print v}'; }
G=$(python3 -c "print(-14 - ($(lufs $I)))")
for p in 1 2; do ffmpeg -y -v error -i $I -af "volume=${G}dB,aresample=192000,alimiter=limit=0.82:attack=2:release=60:level=false,aresample=48000" -ar 48000 -c:a pcm_s16le $O; G=$(python3 -c "print($G - 14 - ($(lufs $O)))"); done
ffmpeg -hide_banner -nostats -i $O -af ebur128=framelog=quiet:peak=true -f null - 2>&1 | grep -E "I:|LRA:|Peak:"
