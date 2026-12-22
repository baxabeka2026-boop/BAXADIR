"""List frames of a short that differ from the median of their neighbours (software-GL tiling glitches, single or in small runs).
usage: python3 scripts/es_short_glitch.py video.mp4"""
import subprocess, sys, numpy as np
W, H = 108, 192
b = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-vf", f"scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
v = np.frombuffer(b, np.uint8).reshape(-1, H, W).astype(np.float32); n = len(v); out = []
for i in range(n):
    before = v[max(0, i - 4):i]; after = v[i + 1:i + 5]
    def d(s): return np.abs(s - v[i]).mean((1, 2)).min() if len(s) else 1e9
    m = min(d(before), d(after))  # closest frame on either side
    if m > 18: out.append(i)
print(" ".join(map(str, out)))
