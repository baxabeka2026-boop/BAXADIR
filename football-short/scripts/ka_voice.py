#!/usr/bin/env python3
"""Kaprun: joins the voiced parts into out/kaprun/audio/voice.wav (48 kHz mono) at fixed offsets, every part at -21.5 LUFS. teil2b.mp3 (missing passage) is optional: placed by out/kaprun/audio/teil2b.json [[from,to,at],...]"""
import json, os, re, subprocess, numpy as np
from scipy.io import wavfile
A = "out/kaprun/audio/"; SR = 48000; OFF3 = 332.5
def load(n):
    e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", A + n, "-af", "ebur128=framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr; g = -21.5 - float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1])
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", A + n, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout; print(n, "gain", round(g, 2), "dB"); return np.frombuffer(r, np.float32) * 10 ** (g / 20)
pl = [("teil1.mp3", 0, 1e9, 0.0), ("teil2.mp3", 0, 126.13, 139.5), ("teil3.mp3", 0, 1e9, OFF3)]
if os.path.exists(A + "teil2b.mp3"): pl += [("teil2b.mp3", *p) for p in json.load(open(A + "teil2b.json"))]
C = {n: load(n) for n in {p[0] for p in pl}}; end = max(at + min(len(C[n]) / SR, b) - a for n, a, b, at in pl); out = np.zeros(int((end + .3) * SR), np.float32)
for n, a, b, at in pl:
    x = C[n][int(a * SR):int(min(b, len(C[n]) / SR) * SR)].copy(); f = int(.012 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); i = int(at * SR); out[i:i + len(x)] += x
print("voice", round(len(out) / SR, 2), "s peak", round(float(np.abs(out).max()), 3)); wavfile.write(A + "voice.wav", SR, (np.clip(out, -1, 1) * 32767).astype(np.int16))
