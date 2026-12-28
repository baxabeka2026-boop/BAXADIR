#!/bin/bash
# two Blender processes take odd and even frames; finished frames are skipped, so it can be re-run after a stop
cd "$(dirname "$0")"; mkdir -p out/frames; find out/frames -size -10k -delete
for a in 1 2; do python3 -W ignore build.py -- --render --from $a --step 2 --res ${1:-1280x720} --samples ${2:-8} --mb --threads 3 > out/render_$a.log 2>&1 & done; wait
echo "frames: $(ls out/frames | wc -l)"
