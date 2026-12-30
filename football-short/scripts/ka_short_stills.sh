#!/bin/bash
# scripts/ka_short_stills.sh "seconds ..." [scale] [name]: rebundle (NOB=1: keep) and render stills of KaprunShort with 4 browsers, then a contact sheet out/kaprun_short/<name>.jpg
cd "$(dirname "$0")/.."; O=$PWD/out/kaprun_short/st; B=$PWD/out/kaprun_short/bundle; mkdir -p $O; [ -z "$NOB" ] && npx remotion bundle src/index.ts --out-dir=$B --log=error 2>&1 | tail -3
F=(); for s in $1; do F+=($(python3 -c "print(round($s*30))")); done
for w in 0 1 2 3; do L=""; for ((i=w;i<${#F[@]};i+=4)); do L="$L ${F[i]}"; done; [ -n "$L" ] && { T=$PWD/remotion-tmp/kss_$w; mkdir -p $T; TMPDIR=$T TEMP=$T TMP=$T node scripts/wu_stills.mjs $B KaprunShort $O ${2:-0.4} "$L" 2>&1 | grep -v "^$" | tail -4 & }; done; wait
A=(); for f in ${F[@]}; do A+=($O/KaprunShort_$(printf %04d $f).jpeg); done; montage -label '%t' "${A[@]}" -tile ${TILE:-6x} -geometry ${GEO:-324x}+4+4 -background '#222' -fill white $O/../${3:-sheet}.jpg 2>/dev/null; ls -la $O/../${3:-sheet}.jpg
