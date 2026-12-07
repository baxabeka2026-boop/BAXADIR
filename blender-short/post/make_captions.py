"""Spanish 1-3 word caption cards (house style: white heavy, soft shadow, ~69 % height) -> ffmpeg drawtext filter."""
import json, os, re, sys
here = os.path.dirname(os.path.abspath(__file__)); caps = json.load(open(os.path.join(here, "captions_es.json"), encoding="utf-8"))
cards = []
for a, b, text in caps:
    words = text.split(); groups = []; cur = []
    for w in words:
        if cur and (len(cur) >= 3 or len(" ".join(cur + [w])) > 16): groups.append(cur); cur = []
        cur.append(w)
        if re.search(r"[.,?!:]$", w): groups.append(cur); cur = []
    if cur: groups.append(cur)
    total = sum(len(" ".join(g)) + 3 for g in groups); t = a
    for g in groups:
        d = (b - a) * (len(" ".join(g)) + 3) / total; cards.append((t, t + d, " ".join(g))); t += d
os.makedirs(os.path.join(here, "cards"), exist_ok=True)
font = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
parts = []
for i, (s, e, txt) in enumerate(cards):
    p = os.path.join(here, "cards", f"c{i:03d}.txt"); open(p, "w", encoding="utf-8").write(txt.rstrip("."))
    parts.append(f"drawtext=fontfile={font}:textfile={p}:fontsize=76:fontcolor=white:borderw=3:bordercolor=black@0.35:"
                 f"shadowcolor=black@0.55:shadowx=0:shadowy=4:x=(w-text_w)/2:y=h*0.69-text_h/2:enable='between(t,{s:.2f},{e:.2f})'")
open(os.path.join(here, "captions.filter"), "w").write(",".join(parts))
print(len(cards), "cards")
