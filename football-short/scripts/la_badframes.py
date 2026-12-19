"""Print the indices of frames whose picture band shows the stripe pattern a software-GL glitch leaves
(alternating near-black and lit rows). usage: python3 scripts/la_badframes.py video.mp4"""
import sys, subprocess, numpy as np
W, H = 192, 108
p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", sys.argv[1], "-vf", f"scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "gray", "-"], stdout=subprocess.PIPE)
bad, i = [], 0
while True:
    b = p.stdout.read(W * H)
    if len(b) < W * H: break
    r = np.frombuffer(b, np.uint8).reshape(H, W)[16:92].astype(float).mean(1)
    seq = np.where(r < 6, 0, np.where(r > 10, 1, -1)); s = seq[seq >= 0]
    if len(s) > 1 and (np.diff(s) != 0).sum() >= 6: bad.append(i)
    i += 1
print(" ".join(map(str, bad)))
