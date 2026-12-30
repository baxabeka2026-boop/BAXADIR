"""Voice against effects per sentence of the Kaprun Short (speech band 300-4000 Hz, and full band)."""
import json, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfiltfilt
SR, m = wavfile.read("out/kaprun_short/mix.wav"); m = m.astype(float).mean(1) / 32768; _, v = wavfile.read("out/kaprun_short/audio/voice.wav"); v = v.astype(float) / 32768
J = json.load(open("out/kaprun_short/cuts.json")); o = np.zeros(len(m)); i = int(J["lead"] * SR); o[i:i + len(v)] = v[:len(m) - i]; g = np.dot(m, o) / np.dot(o, o); bed = m - g * o
B = butter(4, [300, 4000], "band", fs=SR, output="sos"); f = lambda x: sosfiltfilt(B, x); ob, bb = f(g * o), f(bed); r = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9); W = J["words"]
for s in sorted({w["seg"] for w in W}): a = min(w["start"] for w in W if w["seg"] == s); b = max(w["end"] for w in W if w["seg"] == s); k = slice(int(a * SR), int(b * SR)); print(s, "speech band", round(r(ob[k]) - r(bb[k]), 1), "full", round(r(g * o[k]) - r(bed[k]), 1), end=" | ")
