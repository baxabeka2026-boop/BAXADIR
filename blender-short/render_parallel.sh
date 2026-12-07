#!/bin/bash
# two Blender (bpy) processes split the frames; each uses 2 software-GL threads. Resumable: done frames are skipped.
cd "$(dirname "$0")"
( LP_NUM_THREADS=2 python3 -W ignore build.py -- --render --from 1 --to 600 > out/render_a.log 2>&1 ) &
( LP_NUM_THREADS=2 python3 -W ignore build.py -- --render --from 601 --to 1200 > out/render_b.log 2>&1 ) &
wait
echo "DONE $(ls out/frames/f_*.png | wc -l)" >> out/render_done.log
