#!/bin/bash
# still.sh NAME [WIDTH=1600] [SAMPLES=32] [SMOKE_SAMPLES=24]: the whole picture, smoke included -> out/NAME.png
# KEEP=1 in front repeats only the fog and the grade, for a change in look.json.
cd "$(dirname "$0")"; . ./env.sh
N=$1; W=${2:-1600}; S=${3:-32}; Q=${4:-24}; F=120; D=out/still_$W; B=out/village.blend
[ -n "$N" ] || { echo "usage: still.sh NAME [WIDTH] [SAMPLES] [SMOKE_SAMPLES]"; exit 2; }
if [ -z "$KEEP" ]; then
  rm -rf "$D"; mkdir -p "$D"
  ./assemble.sh "$B" || exit 3                                             # builds the valley and writes steam.json
  ( lock; "$BLENDER" -b --factory-startup --python pipeline/cam_export.py >/dev/null 2>&1 )
  ./pass.sh "$B" sunmap --w 4096 --out "$D/sun" || exit 4
  ./pass.sh "$B" beauty --w "$W" --spp "$S" --min 8 --frames $F --out "$D/beauty" || exit 4
  ./pass.sh "$B" steam --w $((W*2/3)) --spp "$Q" --frames $F --out "$D/smoke" || exit 4      # smoke is soft: two thirds of the width is enough
fi
"$PYTHON" pipeline/comp.py "$D/beauty" "$D/graded" --sun "$D/sun" --steam "$D/smoke" --frames $F --bits 8 --force && cp "$D/graded/comp_0$F.png" "out/$N.png" && echo "out/$N.png"
