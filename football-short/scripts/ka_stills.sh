#!/bin/bash
# scripts/ka_stills.sh "frames" [scale]: rebundle and render test stills of KaShots with 3 browsers in parallel, then make a contact sheet
cd "$(dirname "$0")/.."; O=$PWD/out/kaprun/st; mkdir -p $O; [ -z "$NOB" ] && npx remotion bundle src/index.ts --out-dir=out/kaprun/bundle_t --log=error 2>&1 | tail -3
C=${COMP:-KaShots}; F=($1); for w in 0 1 2; do L=""; for ((i=w;i<${#F[@]};i+=3)); do L="$L ${F[i]}"; done; [ -n "$L" ] && { T=$PWD/remotion-tmp/ks_$w; mkdir -p $T; TMPDIR=$T TEMP=$T TMP=$T node scripts/wu_stills.mjs out/kaprun/bundle_t $C $O ${2:-0.5} "$L" 2>&1 | grep -v "^$" | tail -4 & }; done; wait
A=(); for f in $1; do A+=($O/${C}_$(printf %04d $f).jpeg); done; montage "${A[@]}" -label '%t' -tile ${TILE:-2x} -geometry ${GEO:-900x}+4+4 -background '#222' $O/sheet.jpg 2>/dev/null; ls -la $O/sheet.jpg
