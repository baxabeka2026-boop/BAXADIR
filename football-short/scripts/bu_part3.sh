#!/bin/bash
# The third voice file arrives: bu_part3.sh file.mp3 -> align, compare with the script, check that parts 1 and 2 keep their times, rebuild cut list, voice, mix.
cd "$(dirname "$0")/.."; A=out/bahn/audio; set -e
cp src/videos/bahnuebergang/words.json /tmp/bu_words_old.json; cp "$1" $A/teil3.mp3; ffprobe -v error -show_entries format=duration -of csv=p=0 $A/teil3.mp3
ffmpeg -y -v error -i $A/teil3.mp3 -ac 1 -ar 16000 $A/t3_16.wav; python3 scripts/asr_islands.py $A/t3_16.wav $A/isl3.json > /dev/null
python3 scripts/bu_words.py; npx tsx scripts/bu_cuts_json.ts 2> out/bahn/err.txt > out/bahn/cuts.json; cat out/bahn/err.txt
python3 - <<'P'
import json
a = json.load(open("/tmp/bu_words_old.json")); b = json.load(open("src/videos/bahnuebergang/words.json")); i = next(i for i, w in enumerate(b) if w["seg"] == "ask")
print("parts 1-2 unchanged:", a[:i] == b[:i], "| 'ask' start", a[i]["start"], "->", b[i]["start"], "| last word ends", b[-1]["end"])
d = json.load(open("out/bahn/audio/isl3.json")); print("heard:", " ".join(x["text"] for x in (d if isinstance(d, list) else d["islands"])))
J = json.load(open("out/bahn/cuts.json"))["cuts"]; print("short cuts:", [(c["id"], round(e["from"] - c["from"], 2)) for c, e in zip(J, J[1:]) if e["from"] - c["from"] < 1.3])
P
python3 scripts/bu_voice.py; python3 scripts/bu_sound.py; scripts/bu_master.sh
