"""Final long video: 4K master + re-rendered stills (fix_png) + the new signal scene -> upload file (bt709, ~17 Mbit/s) and 1080p.
usage: python3 scripts/ba_final.py audio.wav out4k.mp4 out1080.mp4"""
import sys, os, re, glob, subprocess, numpy as np
from PIL import Image
D = "out/badaibling"; audio, o4, o1 = sys.argv[1:4]; W, H = 3840, 2160; SZ = W * H * 3 // 2
C = ["-f", "rawvideo", "-pix_fmt", "yuv420p", "-"]
dec = lambda f, vf: subprocess.Popen(["ffmpeg", "-v", "error", "-i", f, "-vf", vf] + C, stdout=subprocess.PIPE)
fixes = {int(re.findall(r"\d+", os.path.basename(f))[0]): f for f in glob.glob(f"{D}/fix_png/*.png")}
new = {}
for f in sorted(glob.glob(f"{D}/signal/s_*.mp4")):
    a = int(re.findall(r"s_(\d+)", f)[0]); n = int(subprocess.check_output(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", f]).decode().strip().strip(",")); new[a] = (f, n)
enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "yuv420p", "-s", f"{W}x{H}", "-r", "30", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-i", "-", "-i", audio,
    "-filter_complex", "[0:v]split=2[a][b];[b]scale=1920:1080:flags=lanczos[c]"] + sum([["-map", m, "-map", "1:a", "-c:v", "libx264", "-preset", "medium"] + q + ["-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", o]
    for m, q, o in (("[a]", ["-b:v", "16.6M", "-maxrate", "24M", "-bufsize", "40M"], o4), ("[c]", ["-crf", "18"], o1))], []), stdin=subprocess.PIPE)
old = dec(f"{D}/BadAibling_2016_4K.mp4", "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p")
def png(f):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-vf", "scale=out_range=tv:out_color_matrix=bt709,format=yuv420p"] + C, stdout=subprocess.PIPE).stdout; assert len(r) == SZ; return r
n = used = ns = 0; cur = None; end = -1
while True:
    b = old.stdout.read(SZ)
    if len(b) < SZ: break
    if n in new: cur = dec(new[n][0], "format=yuv420p"); end = n + new[n][1]
    if n < end: b = cur.stdout.read(SZ); assert len(b) == SZ, n; ns += 1
    elif n in fixes: b = png(fixes[n]); used += 1
    enc.stdin.write(b); n += 1
enc.stdin.close(); enc.wait(); print("frames", n, "stills", used, "signal", ns)
