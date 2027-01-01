#!/usr/bin/env python3
"""Level crossing film: joins the voiced parts (out/bahn/audio/teilN.mp3) into voice.wav (48 kHz mono) at the offsets of src/videos/bahnuebergang/parts.json, every part at -21.5 LUFS."""
import json, os, re, subprocess, numpy as np
from scipy.io import wavfile
A = "out/bahn/audio/"; SR = 48000; OFF = [p["start"] for p in json.load(open("src/videos/bahnuebergang/parts.json"))]
def load(n):
    e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", A + n, "-af", "ebur128=framelog=quiet", "-f", "null", "-"], capture_output=True, text=True).stderr; g = -21.5 - float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1])
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", A + n, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout; print(n, "gain", round(g, 2), "dB", round(len(r) / 4 / SR, 2), "s at", OFF[int(n[4]) - 1]); return np.frombuffer(r, np.float32) * 10 ** (g / 20)
L = [(load(f"teil{i + 1}.mp3"), o) for i, o in enumerate(OFF) if os.path.exists(f"{A}teil{i + 1}.mp3")]; out = np.zeros(int((max(o + len(x) / SR for x, o in L) + .3) * SR), np.float32)
for x, o in L:
    x = x.copy(); f = int(.012 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); i = int(o * SR); out[i:i + len(x)] += x
print("voice", round(len(out) / SR, 2), "s peak", round(float(np.abs(out).max()), 3)); wavfile.write(A + "voice.wav", SR, (np.clip(out, -1, 1) * 32767).astype(np.int16))
