#!/bin/bash
# out/kaprun_short/mix.wav -> mix_final.wav at -14 LUFS, true peak -1.5 (two passes)
cd "$(dirname "$0")/.."; I=out/kaprun_short/mix.wav; F="loudnorm=I=-14:TP=-1.5:LRA=11"
J=$(ffmpeg -hide_banner -nostats -i $I -af "$F:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p'); g() { echo "$J" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
ffmpeg -y -v error -i $I -af "$F:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true" -ar 48000 out/kaprun_short/mix_final.wav
ffmpeg -hide_banner -nostats -i out/kaprun_short/mix_final.wav -af ebur128=framelog=quiet:peak=true -f null - 2>&1 | grep -E "I:|LRA:|Peak:"
