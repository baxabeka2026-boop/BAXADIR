"""voice.wav + words.json -> voice/voice_final.wav (dramatic pauses added) + timeline.json (words, captions, shots). Everything else reads timeline.json."""
import json, os, re, subprocess, wave
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); p = lambda *a: os.path.join(H, *a)
FPS = 24; W = json.load(open(p("voice/words.json"), encoding="utf-8"))
PAUSE = {"qaytaramiz.": .4, "uzing.": .8, "Jimjit.": .2, "uxlayapti.": .3}; TAIL = 1.7      # extra seconds after these words
w = wave.open(p("voice/voice.wav")); SR = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16)
# sentences taken out of the finished recording at the user's request (first word, last word); the cut lies in the silences around them
for a, b in (("Sotuvchidan", "bormi?"),):
    i, j = [q["w"] for q in W].index(a), [q["w"] for q in W].index(b); s0, s1 = int((W[i - 1]["e"] + W[i]["s"]) / 2 * SR), int((W[j]["e"] + W[j + 1]["s"]) / 2 * SR)
    print("cut", round(s0 / SR, 2), round(s1 / SR, 2), "level at the cut", [round(float(np.sqrt(np.mean((x[c - 480:c + 480] / 32768.) ** 2))), 4) for c in (s0, s1)]); x = np.concatenate([x[:s0], np.zeros(int(.12 * SR), np.int16), x[s1:]]); d = (s1 - s0) / SR - .12
    for q in W[j + 1:]: q["s"] -= d; q["e"] -= d
    del W[i:j + 1]
out, last, shift, k = [], 0, 0.0, 0
for i, q in enumerate(W):
    s0, e0 = q["s"], q["e"]; q["s"] = round(s0 + shift, 3); q["e"] = round(e0 + shift, 3)
    if q["w"] in PAUSE:
        nxt = W[i + 1]["s"]; cut = int((e0 + nxt) / 2 * SR); out += [x[last:cut], np.zeros(int(PAUSE[q["w"]] * SR), np.int16)]; last = cut; shift += PAUSE[q["w"]]
out += [x[last:], np.zeros(int(TAIL * SR), np.int16)]; y = np.concatenate(out)
o = wave.open(p("voice/voice_final.wav"), "w"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes(y.tobytes()); o.close()
DUR = len(y) / SR; N = int(DUR * FPS)
def at(phrase, n=0):                                   # start time of the n-th occurrence of a phrase
    t = phrase.split(); hit = [i for i in range(len(W) - len(t) + 1) if [q["w"] for q in W[i:i + len(t)]] == t]; return W[hit[n]]["s"]
S = [("fire", 0.0), ("sleep", at("Uydagilar") - .06), ("stop", at("To'xtang!") - .1), ("rewind", at("Vaqtni") - .08), ("teach", at("Bunday") - .1), ("wide", at("Bu xonada") - .1),
     ("market", at("Birinchi") - .15), ("clock6", at("Kechki") - .12), ("heater", at("Ikkinchi") - .1), ("melt", at("Bu plastik!") - .1),
     ("meter", at("Kamida") - .1), ("wire", at("Uchinchi") - .12), ("xray", at("Mana") - .1), ("newwire", at("Yamamang,") - .1), ("strip", at("To'rtinchi") - .12), ("overload", at("U bunchasini") - .1),
     ("outlet", at("Isitgichni") - .1), ("five", at("Beshinchisi") - .12), ("unplug", at("uxlashdan") - .1), ("clock3", at("Endi") - .95), ("quiet", at("Jimjit.") - .1), ("sleep2", at("Hamma tinch") - .1),
     ("bucket", at("Agar") - .15), ("run", at("Hammani") - .1), ("door", at("eshikni") - .1), ("call", at("bir yuz") - .1), ("final", at("Xo'sh,") - .15), ("socket", at("Lekin") - .1)]
F = [max(0, round(t * FPS)) for _, t in S] + [N]
shots = [{"id": S[i][0], "a": F[i], "b": F[i + 1] - 1} for i in range(len(S))]
cards, cur = [], []                                    # captions: 1-3 words, cut at punctuation
for q in W:
    if cur and (len(cur) == 3 or len(" ".join(c["w"] for c in cur) + " " + q["w"]) > 17): cards.append(cur); cur = []
    cur.append(q)
    if re.search(r"[.,!?:]$", q["w"]): cards.append(cur); cur = []
if cur: cards.append(cur)
C = [{"t": " ".join(q["w"] for q in c), "s": c[0]["s"], "e": c[-1]["e"]} for c in cards]
for a, b in zip(C, C[1:]): a["e"] = b["s"] if b["s"] - a["e"] < .45 else a["e"] + .2
env = np.abs(y.astype(np.float32)) / 32768; hop = SR / FPS                                       # mouth opening per frame
amp = [float(np.sqrt(np.mean(env[int(i * hop):int((i + 1) * hop)] ** 2))) for i in range(N)]; m = np.percentile(amp, 95)
json.dump({"fps": FPS, "frames": N, "dur": DUR, "shots": shots, "words": W, "captions": C, "mouth": [round(min(1, a / m), 3) for a in amp]}, open(p("timeline.json"), "w", encoding="utf-8"), ensure_ascii=False)
print(N, "frames", round(DUR, 2), "s"); print("  ".join(f"{s['id']}:{s['a']}-{s['b']}" for s in shots))
