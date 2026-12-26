#!/bin/bash
# tools/render.sh DIR STEP JOBS [build.py options]: resumable interleaved render in JOBS processes
cd "$(dirname "$0")/.."; PY=${PY:-python3}; D=$1; ST=$2; J=$3; shift 3
for k in $(seq 0 $((J-1))); do $PY build.py --render --dir $D --from $((k*ST)) --step $((J*ST)) "$@" > out/log_${D}_$k.txt 2>&1 & done; wait; ls out/$D | wc -l
