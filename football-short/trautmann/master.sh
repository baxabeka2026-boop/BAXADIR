#!/bin/bash
# frames (out/trautmann/frames) + master audio -> deliver/trautmann_1080x1920.mp4
cd "$(dirname "$0")/.."
mkdir -p deliver
ffmpeg -v error -y -i trautmann/audio/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 trautmann/audio/master.wav
ffmpeg -v error -y -framerate 30 -i out/trautmann/frames/f_%04d.jpg -i trautmann/audio/master.wav \
  -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -profile:v high -movflags +faststart \
  -c:a aac -b:a 192k -shortest deliver/trautmann_1080x1920.mp4
ffprobe -v error -show_entries format=duration:stream=width,height,codec_name -of compact deliver/trautmann_1080x1920.mp4
