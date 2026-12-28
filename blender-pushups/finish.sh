#!/bin/bash
# upscale to 1080p, soft bloom on the lights, add the soundtrack
cd "$(dirname "$0")"; FPS=$(python3 -c "import json;print(json.load(open('timeline.json'))['fps'])")
ffmpeg -v error -y -framerate $FPS -i out/frames/f_%04d.jpg -i out/mix.wav -filter_complex "[0:v]scale=1920:1080:flags=lanczos,unsharp=5:5:0.55:3:3:0,format=gbrp,split[a][b];[b]scale=480:270,curves=all='0/0 0.72/0 1/1',gblur=sigma=9,scale=1920:1080:flags=bicubic[g];[a][g]blend=all_mode=screen:all_opacity=0.38,format=yuv420p[v]" -map "[v]" -map 1:a -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -c:a aac -b:a 256k -movflags +faststart -t 10 out/5_PUSHUPS_BLENDER_16x9_10s.mp4
ls -la out/*.mp4
