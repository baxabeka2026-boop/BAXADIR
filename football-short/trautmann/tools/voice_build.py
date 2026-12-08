#!/usr/bin/env python3
"""Assemble voice/voice.wav from Kokoro lines and estimate word timings without Whisper (HF blocked):
librosa RMS finds the pauses inside each line, punctuation phrases are mapped onto the speech segments,
words inside a phrase are spread by syllable count. Output: voice/voice.wav (48 kHz mono), voice/words.json,
voice/lines_at.json (start of each line)."""
import json, os, re, sys
import numpy as np, librosa, soundfile as sf

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = os.path.join(HERE, "voice")
SR = 48000
LEAD = 0.35
GAP = {"01": 0.45, "02": 0.3, "03": 0.4, "04": 0.45, "05": 0.5, "06": 0.45, "07": 0.55, "08": 0.5, "09": 0.5, "10": 0.6}
lines = json.load(open(os.path.join(V, "lines.json")))

def syl(w):
    w = re.sub(r"[^a-z0-9]", "", w.lower())
    if re.fullmatch(r"\d+", w): return {"1956": 6}.get(w, 2)
    n = len(re.findall(r"[aeiouy]+", w)) - (1 if w.endswith("e") and not w.endswith("le") and len(w) > 3 else 0)
    return max(1, n)

def speech_segments(y, sr):
    hop = int(0.01 * sr)
    rms = librosa.feature.rms(y=y, frame_length=hop * 3, hop_length=hop)[0]
    thr = max(rms.max() * 0.04, 1e-4)
    on = rms > thr
    segs, i = [], 0
    while i < len(on):
        if on[i]:
            j = i
            while j < len(on) and on[j]: j += 1
            segs.append([i * 0.01, j * 0.01]); i = j
        else: i += 1
    # merge segments separated by gaps < 0.12 s (stops inside words)
    out = []
    for s in segs:
        if out and s[0] - out[-1][1] < 0.12: out[-1][1] = s[1]
        else: out.append(s)
    return out

words, at, chunks, t = [], {}, [], LEAD
for L in lines:
    y, sr = librosa.load(os.path.join(V, "lines", L["id"] + ".wav"), sr=SR, mono=True)
    dur = len(y) / SR
    phrases = [p.strip() for p in re.split(r"(?<=[.,?:!])\s+", L["text"]) if p.strip()]
    segs = speech_segments(y, SR)
    # phrase boundaries: expected from syllable shares over the speech span, snapped to the nearest real pause (±0.7 s)
    a0, a1 = (segs[0][0], segs[-1][1]) if segs else (0.0, dur)
    gaps = [((segs[k][1] + segs[k + 1][0]) / 2, segs[k][1], segs[k + 1][0]) for k in range(len(segs) - 1)] if segs else []
    wts = [sum(syl(w) + 0.6 for w in p.split()) for p in phrases]
    tot, acc, cuts = sum(wts), 0.0, []
    for k in range(len(phrases) - 1):
        acc += wts[k]; e = a0 + (a1 - a0) * acc / tot
        best = min((g for g in gaps if g not in [c[3] for c in cuts if len(c) > 3]), key=lambda g: abs(g[0] - e), default=None)
        if best and abs(best[0] - e) < 0.7: cuts.append((best[1], best[2], e, best)); gaps.remove(best)
        else: cuts.append((e, e, e))
    cuts.sort(key=lambda c: c[0])
    bounds = [a0] + [x for c in cuts for x in c[:2]] + [a1]
    spans = [(phrases[k], [bounds[2 * k], bounds[2 * k + 1]]) for k in range(len(phrases))]
    for p, (s0, s1) in spans:
        ws = p.split(); wt = [syl(w) + 0.6 for w in ws]; tot = sum(wt); a = s0
        for w, k in zip(ws, wt):
            d = (s1 - s0) * k / tot
            words.append({"text": w, "start": round(t + a, 3), "end": round(t + a + d, 3), "line": L["id"]}); a += d
    at[L["id"]] = round(t, 3)
    chunks.append((t, y))
    t += dur + GAP.get(L["id"], 0.4)
total = t + 0.2
buf = np.zeros(int(total * SR) + 1, np.float32)
for t0, y in chunks:
    i = int(round(t0 * SR)); buf[i:i + len(y)] += y
sf.write(os.path.join(V, "voice.wav"), buf, SR)
json.dump(words, open(os.path.join(V, "words.json"), "w"), indent=0)
json.dump({"lines": at, "voice_end": round(total, 3)}, open(os.path.join(V, "lines_at.json"), "w"), indent=1)
print(f"{len(words)} words, voice {total:.2f} s"); print(at)
