#!/bin/bash
# Denmark 92: full render. usage: dk_render.sh <voice.wav>   (frames are resumable in out/dk/frames)
cd "$(dirname "$0")/.."; set -e
npx tsx scripts/dk_events.ts > out/dk/events.json
TOTAL=$(python3 -c "import json;print(json.load(open('out/dk/events.json'))['total'])")
node scripts/frames_pool.mjs Denmark92 out/dk/frames 0-$((TOTAL-1)) 4 1 94 2>&1 | grep -E "done|retry|browser|ALL|rror"
python3 audio/denmark92/mix.py "$1" out/dk/events.json out/dk/mix.wav
GAIN=$(ffmpeg -hide_banner -i out/dk/mix.wav -af ebur128 -f null - 2>&1 | awk '/I:/{v=$2} END{printf "%.2f", -14-v}')
ffmpeg -y -loglevel error -framerate 30 -i out/dk/frames/f_%04d.jpg -i out/dk/mix.wav -af "volume=${GAIN}dB,alimiter=limit=0.84:level=false" \
  -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709" -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest out/dk/denmark92.mp4
echo FINISHED
