"""Swap re-rendered PNG frames into the rendered parts and write a new list for the final encode.
usage: te_swap.py COMP   (reads out/teneriffa/COMP/{chunks,redo/r*/element-N.png}, writes redo/chunks + redo/list.txt)"""
import sys, os, glob, re, subprocess, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
O = os.path.abspath(f"out/teneriffa/{sys.argv[1]}"); N = {int(re.findall(r"(\d+)\.png$", p)[0]): p for p in glob.glob(f"{O}/redo/r*/element-*.png")}
parts = sorted(glob.glob(f"{O}/chunks/c_*.mp4")); start = [int(re.findall(r"c_(\d+)", p)[0]) for p in parts]; os.makedirs(f"{O}/redo/chunks", exist_ok=True)
W, H = map(int, subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "stream=width,height", "-of", "csv=p=0", parts[0]]).decode().strip().strip(",").split(",")[:2])
def swap(i):
    a, b = start[i], (start[i + 1] if i + 1 < len(start) else 10 ** 9); mine = {n: p for n, p in N.items() if a <= n < b}
    if not mine: return parts[i], 0
    out = f"{O}/redo/chunks/{os.path.basename(parts[i])}"; dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", parts[i], "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "30", "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "10", "-pix_fmt", "yuvj420p", "-color_range", "pc", "-colorspace", "bt470bg", "-video_track_timescale", "90000", out], stdin=subprocess.PIPE)  # same colour format as the parts Remotion writes
    n = a
    while True:
        buf = dec.stdout.read(W * H * 3)
        if len(buf) < W * H * 3: break
        if n in mine: buf = np.asarray(Image.open(mine[n]).convert("RGB")).tobytes()
        enc.stdin.write(buf); n += 1
    enc.stdin.close(); assert enc.wait() == 0; return out, len(mine)
with ThreadPoolExecutor(2) as ex: r = list(ex.map(swap, range(len(parts))))
open(f"{O}/redo/list.txt", "w").write("".join(f"file '{p}'\n" for p, _ in r)); print("swapped", sum(k for _, k in r), "of", len(N), "in", sum(1 for _, k in r if k), "parts")
