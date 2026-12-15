# Replace corrupt frames in the 4K master with re-rendered PNG stills and
# encode the upload (4K, ~17 Mbit/s) and 1080p versions in one pass.
import sys, subprocess, os, numpy as np
from PIL import Image
src, pngdir, out4k, out1080, audio = sys.argv[1:6]
W, H = 3840, 2160
fixes = {int(f[2:7]): os.path.join(pngdir, f) for f in os.listdir(pngdir) if f.endswith('.png')}
dec = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '30', '-i', '-',
    '-i', audio, '-filter_complex', '[0:v]split=2[a][b];[b]scale=1920:1080:flags=lanczos[c]',
    '-map', '[a]', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-b:v', '17M', '-maxrate', '20M', '-bufsize', '34M',
    '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out4k,
    '-map', '[c]', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out1080], stdin=subprocess.PIPE)
n = 0; used = 0
while True:
    buf = dec.stdout.read(W * H * 3)
    if len(buf) < W * H * 3: break
    if n in fixes:
        buf = np.asarray(Image.open(fixes[n]).convert('RGB')).tobytes(); used += 1
    enc.stdin.write(buf); n += 1
enc.stdin.close(); enc.wait()
print('frames', n, 'replaced', used, 'of', len(fixes))
