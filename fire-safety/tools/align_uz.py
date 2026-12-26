"""Uzbek word timing without a cloud ASR.
1) words -> speech segments between pauses (dynamic programming: letters vs. duration, pauses prefer punctuation)
2) inside each segment pocketsphinx forced alignment (Uzbek letters mapped to English phones), else by letter count.
python align_uz.py voice.wav script.txt words.json"""
import json, re, subprocess, sys
from pocketsphinx import Decoder
wav, script, out = sys.argv[1:4]
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", wav, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True).stdout
DUR = len(raw) / 32000
log = subprocess.run(["ffmpeg", "-hide_banner", "-i", wav, "-af", "silencedetect=noise=-36dB:d=0.16", "-f", "null", "-"], capture_output=True, text=True).stderr
S = [float(x) for x in re.findall(r"silence_start: ([-0-9.]+)", log)]; E = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", log)]
E += [DUR] * (len(S) - len(E))
seg, t = [], 0.0
for a, b in zip(S, E):
    if a - t > 0.12: seg.append((t, a))
    t = b
if DUR - t > 0.12: seg.append((t, DUR))
toks = open(script, encoding="utf-8").read().split()
L = [len(re.sub(r"[^a-z]", "", w.lower())) + 0.8 for w in toks]
rate = sum(b - a for a, b in seg) / sum(L)
n, m = len(toks), len(seg); INF = 1e9
C = [[INF] * (n + 1) for _ in range(m + 1)]; B = [[0] * (n + 1) for _ in range(m + 1)]; C[0][0] = 0
for j in range(1, m + 1):
    d = seg[j - 1][1] - seg[j - 1][0]
    for i in range(j, n + 1):
        for k in range(max(j - 1, i - 14), i):
            if C[j - 1][k] >= INF: continue
            e = sum(L[k:i]) * rate; inner = sum(1 for w in toks[k:i - 1] if w[-1] in ".!?")
            inner2 = sum(1 for w in toks[k:i - 1] if w[-1] in ",:")
            p = 0 if toks[i - 1][-1] in ".!?" else 0.25 if toks[i - 1][-1] in ",:" else 1.0
            c = C[j - 1][k] + ((d - e) / (0.16 + 0.12 * e)) ** 2 + p + inner * 4 + inner2 * 0.7
            if c < C[j][i]: C[j][i] = c; B[j][i] = k
cuts, i = [], n
for j in range(m, 0, -1): cuts.append((B[j][i], i)); i = B[j][i]
cuts.reverse()
P = {"o'": "OW", "g'": "G", "sh": "SH", "ch": "CH", "ng": "NG", "a": "AE", "b": "B", "d": "D", "e": "EH", "f": "F", "g": "G", "h": "HH", "i": "IH", "j": "JH",
     "k": "K", "l": "L", "m": "M", "n": "N", "o": "AO", "p": "P", "q": "K", "r": "R", "s": "S", "t": "T", "u": "UH", "v": "V", "x": "HH", "y": "Y", "z": "Z", "'": ""}
def phones(w):
    r, i = [], 0
    while i < len(w):
        for k in (2, 1):
            if w[i:i + k] in P: r.append(P[w[i:i + k]]); i += k; break
        else: i += 1
    return " ".join(x for x in r if x)
dec = Decoder(samprate=16000, lm=None, loglevel="FATAL", beam=1e-120, wbeam=1e-100, pbeam=1e-120)
for i, w in enumerate(toks): dec.add_word(f"w{i:03d}", phones(re.sub(r"[^a-z']", "", w.lower())), True)
W, ok = [], 0
for (a, b), (i, j) in zip(seg, cuts):
    a0 = max(0, a - 0.06); names = [f"w{q:03d}" for q in range(i, j)]; got = {}
    if len(names) > 1:
        try:
            dec.set_align_text(" ".join(names)); dec.start_utt(); dec.process_raw(raw[int(a0 * 16000) * 2:int(min(DUR, b + 0.06) * 16000) * 2], full_utt=True); dec.end_utt()
            got = {s.word.split("(")[0]: s for s in (dec.seg() or [])}
        except Exception: got = {}
    if all(x in got for x in names):
        ok += 1; st = [a0 + got[x].start_frame / 100 for x in names]
    else:
        tot = sum(L[i:j]); st = [a + (b - a) * sum(L[i:q]) / tot for q in range(i, j)]
    st[0] = a
    for q, s in enumerate(st): W.append({"w": toks[i + q], "s": round(s, 2), "e": round(st[q + 1] if q + 1 < len(st) else b, 2)})
    print(f"{a:6.2f}-{b:6.2f} {'A' if all(x in got for x in names) else '-'} {(b - a) / (sum(L[i:j]) * rate):.2f}  " + " ".join(toks[i:j]))
json.dump(W, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=0); print(len(W), "words", ok, "aligned segments of", m, "cost", round(C[m][n], 1))
