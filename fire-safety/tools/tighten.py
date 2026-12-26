"""shorten long pauses: python tools/tighten.py in.wav out.wav [max_pause_seconds]"""
import re, subprocess, sys, wave
import numpy as np
a, b = sys.argv[1:3]; mx = float(sys.argv[3]) if len(sys.argv) > 3 else .36
w = wave.open(a); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float); log = subprocess.run(["ffmpeg", "-hide_banner", "-i", a, "-af", "silencedetect=noise=-38dB:d=0.12", "-f", "null", "-"], capture_output=True, text=True).stderr
S = [max(0, float(v)) for v in re.findall(r"silence_start: ([-0-9.]+)", log)]; E = [float(v) for v in re.findall(r"silence_end: ([0-9.]+)", log)]; E += [len(x) / sr] * (len(S) - len(E)); out, t = [], 0; f = int(.008 * sr); r = np.linspace(0, 1, f)
for s, e in zip(S, E):
    d = e - s; keep = d if d <= .16 else min(d, .12 + (d - .12) * .33, mx)
    if d - keep < .02: continue
    c0, c1 = int((s + keep / 2) * sr), int((e - keep / 2) * sr); p = x[t:c0].copy(); p[-f:] *= r[::-1]; out.append(p); t = c1; x[t:t + f] *= r
out.append(x[t:]); y = np.concatenate(out); o = wave.open(b, "w"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(sr); o.writeframes(y.astype(np.int16).tobytes()); print(round(len(x) / sr, 2), "->", round(len(y) / sr, 2))
