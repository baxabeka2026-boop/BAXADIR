"""Replace frames of a video with PNG stills (f_00123.png = frame 123) and mux an audio track.
usage: python3 scripts/la_patch.py src.mp4 pngdir audio.wav out.mp4 [crf|bitrate e.g. 17M]"""
import sys, os, subprocess, json, numpy as np
from PIL import Image
src, pngdir, audio, out = sys.argv[1:5]
rate = sys.argv[5] if len(sys.argv) > 5 else "18"
info = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "json", src]))
W, H = info["streams"][0]["width"], info["streams"][0]["height"]
fixes = {int(f[2:7]): os.path.join(pngdir, f) for f in os.listdir(pngdir) if f.endswith(".png")} if os.path.isdir(pngdir) else {}
q = ["-b:v", rate, "-maxrate", str(int(rate[:-1]) * 1.2) + "M", "-bufsize", str(int(rate[:-1]) * 2) + "M"] if rate.endswith("M") else ["-crf", rate]
dec = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
enc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "30", "-i", "-", "-i", audio,
    "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", *q, "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
n = used = 0
while True:
    buf = dec.stdout.read(W * H * 3)
    if len(buf) < W * H * 3: break
    if n in fixes:
        im = Image.open(fixes[n]).convert("RGB")
        if im.size != (W, H): im = im.resize((W, H), Image.LANCZOS)
        buf = np.asarray(im).tobytes(); used += 1
    enc.stdin.write(buf); n += 1
enc.stdin.close(); enc.wait()
print("frames", n, "replaced", used, "of", len(fixes))
