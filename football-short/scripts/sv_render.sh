#!/bin/bash
# Shvetsiya: full render. usage: sv_render.sh   (frames are resumable in out/sv/frames)
cd "$(dirname "$0")/.."; set -e
npx tsx scripts/sv_events.ts > out/sv/events.json
TOTAL=$(python3 -c "import json;print(json.load(open('out/sv/events.json'))['total'])")
node scripts/frames_pool.mjs Shvetsiya out/sv/frames 0-$((TOTAL-1)) 4 1 94 2>&1 | grep -E "done|retry|browser|ALL|rror"
python3 audio/shvetsiya/mix.py audio/shvetsiya/voice.wav out/sv/events.json out/sv/mix.wav
GAIN=$(ffmpeg -hide_banner -i out/sv/mix.wav -af ebur128 -f null - 2>&1 | awk '/I:/{v=$2} END{printf "%.2f", -14-v}')
ffmpeg -y -loglevel error -framerate 30 -i out/sv/frames/f_%04d.jpg -i out/sv/mix.wav -af "volume=${GAIN}dB,alimiter=limit=0.84:level=false" \
  -c:v libx264 -crf 21 -preset medium -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709" -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest out/sv/shvetsiya.mp4
echo FINISHED
