"""Find frames where two renders of the same film differ, and say which one is wrong.
Software GL sometimes drops or misplaces an object in a single frame; a second render almost never fails on the same frame.
usage: te_compare.py A.mp4 B.mp4 cuts.json   -> list of frames, block difference and the version that jumps in time"""
import sys, subprocess, json, numpy as np
from concurrent.futures import ThreadPoolExecutor
W, H, B = 640, 360, 10
def load(p):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-vf", f"scale={W}:{H}:flags=area,format=gray", "-f", "rawvideo", "-"], stdout=subprocess.PIPE, check=True).stdout
    return np.frombuffer(r, np.uint8).reshape(-1, H, W)
with ThreadPoolExecutor(2) as ex: a, b = ex.map(load, sys.argv[1:3])
n = min(len(a), len(b)); blk = lambda x: x.reshape(H // B, B, W // B, B).mean((1, 3))
def jump(v, i, where):  # how far a frame sits from both neighbours inside the differing blocks
    if i in (0, n - 1): return 0.0
    f = lambda k: v[k].astype(np.float32)
    return float(np.minimum(blk(abs(f(i) - f(i - 1))), blk(abs(f(i) - f(i + 1))))[where].mean())
out = []
for i in range(n):
    d = blk(np.abs(a[i].astype(np.int16) - b[i]).astype(np.float32))
    if d.max() > 6:
        w = d > max(4, d.max() * .5); ja, jb = jump(a, i, w), jump(b, i, w)
        y, x = np.unravel_index(d.argmax(), d.shape)
        out.append(dict(f=i, max=round(float(d.max()), 1), blocks=int((d > 4).sum()), x=int(x * B), y=int(y * B), A=round(ja, 1), B=round(jb, 1)))
json.dump(out, open(sys.argv[4] if len(sys.argv) > 4 else "/dev/stdout", "w"))
