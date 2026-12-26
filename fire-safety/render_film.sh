#!/bin/bash
# render_film.sh : two half-machine workers, every 2nd frame first (a watchable pass early), then the frames between. Finished frames are skipped, so it can be started again.
cd "$(dirname "$0")"; PY=${PY:-python3}; O="--render --dir film --samples ${SAMPLES:-7} --threads 2"
w() { for o in "$@"; do $PY film.py $O --from "$o" --step 4 2>&1 | grep -E "^F |Error|Traceback" ; done; }
w 0 1 > out/w1.log & w 2 3 > out/w2.log & wait; echo done "$(ls out/film/f_*[0-9].png | wc -l)"
