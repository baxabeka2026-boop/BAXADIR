"""Find single frames in which a rectangular screen tile is wrong (darker, brighter or stale) compared with both neighbours.
usage: python3 scripts/block_glitch.py video.mp4 W H [first last]  (W H = analysis size, e.g. 480 270 or 270 480) -> frame, box in analysis pixels, cells, difference"""
import sys, subprocess, numpy as np
from scipy.ndimage import label, find_objects
f, W, H = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); a, b = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (0, 10 ** 9); C = 6; hw, hh = W // C, H // C
vf = (f"select='between(n,{a},{b})'," if a or b < 10 ** 9 else "") + f"scale={W}:{H}:flags=area,format=rgb24"
p = subprocess.Popen(["ffmpeg", "-v", "error", "-threads", "2", "-i", f, "-vf", vf, "-fps_mode", "vfr", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
def rd():
    d = p.stdout.read(W * H * 3); return np.frombuffer(d, np.uint8).reshape(H, W, 3).astype(np.int16) if len(d) == W * H * 3 else None
x, y = rd(), rd(); i = a + 1
while True:
    z = rd()
    if z is None: break
    d1, d2, n = y - x, y - z, np.abs(z - x); m = np.where(np.sign(d1) == np.sign(d2), np.minimum(np.abs(d1), np.abs(d2)), 0) - n; m = m.max(2)
    c = (m[:hh * C, :hw * C].reshape(hh, C, hw, C) >= 3).mean((1, 3)) >= 0.7
    if 8 <= c.sum() < c.size * 0.93:
        L, k = label(c)
        for j, s in enumerate(find_objects(L)):
            q = L[s] == j + 1; h, w = q.shape
            if h >= 2 and w >= 3 and q.sum() >= 8 and q.mean() >= 0.7: print(i, "box", s[1].start * C, s[0].start * C, w * C, h * C, "cells", int(q.sum()), "diff", round(float(np.median(m[s[0].start * C:s[0].stop * C, s[1].start * C:s[1].stop * C])), 1), flush=True)
    x, y = y, z; i += 1
