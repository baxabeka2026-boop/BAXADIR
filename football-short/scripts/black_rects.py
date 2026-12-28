"""Find black rectangles in a picture (NaN pixels spread by the bloom, or missing tiles): a pure black area whose straight vertical AND horizontal edge borders a clearly brighter picture.
usage: python3 scripts/black_rects.py video-or-image [first-frame-number] -> frame, box (1920x1080 pixels)"""
import sys, subprocess, numpy as np
W, H, T, B = 480, 270, 36, 234
off = int(sys.argv[2]) if len(sys.argv) > 2 else 0; i = off
p = subprocess.Popen(["ffmpeg", "-v", "error", "-threads", "1", "-i", sys.argv[1], "-vf", f"scale={W}:{H}:flags=area,format=gray", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
def longest(m):  # longest run of True along axis 0 for every column -> (length, end index)
    c = np.zeros(m.shape[1], int); best = c.copy(); end = c.copy()
    for k, r in enumerate(m): c = np.where(r, c + 1, 0); u = c > best; best[u] = c[u]; end[u] = k
    return best, end
while True:
    d = p.stdout.read(W * H)
    if len(d) < W * H: break
    a = np.frombuffer(d, np.uint8).reshape(H, W)[T:B].astype(int); k = a <= 2; hit = None
    if 0.004 < k.mean() < 0.97:
        # vertical edge: black at x, picture (> 7) at x+-2 over a long straight run; same for a horizontal edge, meeting in a corner
        for sx in (2, -2):
            v = k & (np.roll(a, -sx, 1) > 7); v[:, :3] = v[:, -3:] = False; lv, ev = longest(v); x = int(lv.argmax())
            if lv[x] < 22: continue
            for sy in (2, -2):
                h = k & (np.roll(a, -sy, 0) > 7); h[:3] = h[-3:] = False; lh, eh = longest(h.T); y = int(lh.argmax())
                if lh[y] < 30: continue
                y0, y1, x0, x1 = ev[x] - lv[x] + 1, ev[x], eh[y] - lh[y] + 1, eh[y]
                if min(abs(y - y0), abs(y - y1)) <= 4 and min(abs(x - x0), abs(x - x1)) <= 4 and k[y0:y1 + 1, x0:x1 + 1].mean() > 0.97: hit = (x0 * 4, (y0 + T) * 4, (x1 - x0) * 4, (y1 - y0) * 4)
    if hit: print(i, "box", *map(int, hit), flush=True)
    i += 1
