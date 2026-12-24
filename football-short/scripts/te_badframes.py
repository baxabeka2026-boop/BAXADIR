"""Find frames in which the software compositor drew one screen tile everywhere (picture repeats in x and y, black bar inside the picture).
usage: python3 scripts/te_badframes.py video.mp4 [first-frame-number] -> prints frame numbers"""
import sys, subprocess, numpy as np
W, H = 480, 270
p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", sys.argv[1], "-vf", f"scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "gray", "-"], stdout=subprocess.PIPE)
off = int(sys.argv[2]) if len(sys.argv) > 2 else 0; bad, i = [], 0
while True:
    b = p.stdout.read(W * H)
    if len(b) < W * H: break
    a = np.frombuffer(b, np.uint8).reshape(H, W).astype(np.float32); pic = a[37:233]; hit = False
    if pic.std() > 1.5 and pic.mean() > 4:
        rows = pic.max(1) <= 4; run = best = 0                       # a pure black band inside the lit picture
        for r in rows: run = run + 1 if r else 0; best = max(best, run)
        hit = best >= 12 and pic.mean() > 12                       # (dark fades of the seat diagram stay below 12)
        if not hit:                                                  # exact horizontal repeat
            for s in range(100, 330, 1):
                d = pic[:, s:] - pic[:, :-s]
                if np.abs(d).mean() < 1.1 and pic[:, :-s].std(1).mean() > 6: hit = True; break
    if hit: bad.append(i + off)
    i += 1
print(" ".join(map(str, bad)))
