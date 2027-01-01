#!/bin/bash
# The real level crossing video (public/bahn/unterhaun.webm) as numbered JPGs for the Footage component: four pieces, 25 fps.
cd "$(dirname "$0")/.."; P=public/bahn; mkdir -p $P/uh
ffmpeg -v error -y -i $P/unterhaun.webm -vf "select='between(t,5,15)+between(t,29.5,36)+between(t,49,56)+between(t,60,66)',hqdn3d=3:2:5:4,scale=960:-2:flags=lanczos" -vsync 0 -q:v 4 $P/uh/%04d.jpg; ls $P/uh | wc -l
