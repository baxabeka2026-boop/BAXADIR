#!/bin/bash
# resume: drop placeholder files from interrupted renders, then render the two remaining ranges in parallel
cd "$(dirname "$0")"
find out/frames -name 'f_*.png' -size -10k -delete
( LP_NUM_THREADS=2 python3 -W ignore build.py -- --render --from 349 --to 600 > out/render_a.log 2>&1 ) &
( LP_NUM_THREADS=2 python3 -W ignore build.py -- --render --from 1065 --to 1200 > out/render_b.log 2>&1 ) &
wait
echo "DONE $(find out/frames -name 'f_*.png' -size +10k | wc -l)" >> out/render_done.log
