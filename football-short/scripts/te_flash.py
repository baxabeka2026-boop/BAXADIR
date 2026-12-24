"""Find single-frame flashes / dropouts: a block that jumps away from BOTH neighbours in the same direction while the neighbours agree.
usage: te_flash.py film.mp4 [min]  -> frame x y size neighbours-difference (one line per frame, sorted by frame)"""
import sys, subprocess, numpy as np
W, H, B = 960, 540, 10
thr = float(sys.argv[2]) if len(sys.argv) > 2 else 10
p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-vf", f"scale={W}:{H}:flags=area,format=gray", "-f", "rawvideo", "-"], stdout=subprocess.PIPE, bufsize=W * H * 8)
blk = lambda x: x.reshape(H // B, B, W // B, B).mean((1, 3))
prev = []; n = 0
while True:
    raw = p.stdout.read(W * H)
    if len(raw) < W * H: break
    prev.append(np.frombuffer(raw, np.uint8).reshape(H, W).astype(np.int16)); n += 1
    if len(prev) == 3:
        a, b, c = prev; d1, d2 = b - a, b - c
        same = np.where(np.sign(d1) == np.sign(d2), np.minimum(abs(d1), abs(d2)), 0)
        s = blk(np.maximum(same - abs(a - c), 0).astype(np.float32))
        if s.max() > thr:
            y, x = np.unravel_index(s.argmax(), s.shape); print(n - 2, x * B, y * B, round(float(s.max()), 1), int((s > thr / 2).sum()), "+" if (b - a).reshape(H // B, B, W // B, B).mean((1, 3))[y, x] > 0 else "-")
        prev.pop(0)
