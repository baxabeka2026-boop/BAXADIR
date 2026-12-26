"""2D fluid simulation of flames and smoke -> image sequences (R = flame heat, G = smoke), used as cards in the 3D scene.
  python firesim.py NAME [--frames 72]   NAME: tree | small | room | smoke"""
import os, sys, time
# frames are one continuous run (no loop): shots start at different offsets
import numpy as np
from scipy import fft, ndimage as ndi
from PIL import Image
H0 = os.path.dirname(os.path.abspath(__file__)); name = sys.argv[1]; NF = int(sys.argv[sys.argv.index("--frames") + 1]) if "--frames" in sys.argv else 100; XF = 0
W, H, SUB = {"tree": (320, 512, 3), "tree2": (320, 512, 3), "small": (160, 256, 3), "room": (320, 448, 3), "smoke": (288, 384, 2)}[name]; rng = np.random.default_rng({"tree": 1, "tree2": 7, "small": 2, "room": 3, "smoke": 4}[name]); F = np.float32
y, x = np.mgrid[0:H, 0:W].astype(F); xn = (x / W - .5) * 2; yn = y / H                            # y grows upward
kx = 2 * np.pi * fft.rfftfreq(W); ky = np.pi * np.arange(H) / H; lam = (2 * np.cos(kx)[None] - 2 + 2 * np.cos(ky)[:, None] - 2).astype(F); lam[0, 0] = 1
def project(u, v):
    d = (np.roll(u, -1, 1) - np.roll(u, 1, 1)) / 2 + np.gradient(v, axis=0); p = fft.dct(d, axis=0, norm="ortho", workers=2); q = fft.rfft(p, axis=1, workers=2) / lam; q[0, 0] = 0
    p = fft.idct(fft.irfft(q, W, axis=1, workers=2), axis=0, norm="ortho", workers=2); return u - (np.roll(p, -1, 1) - np.roll(p, 1, 1)) / 2, v - np.gradient(p, axis=0)
def adv(f, bx, by, order=1): return ndi.map_coordinates(f, (by, bx), order=order, mode="nearest", prefilter=order > 1)
def noise(t, sx, sy, seed):
    r = np.random.default_rng(seed); out = 0
    for k in range(5): a = r.uniform(0, 6.28, 3); fx, fy = r.uniform(.5, 1.6, 2) * (1 + k * .7); out = out + np.sin(xn * sx * fx + a[0] + 1.7 * np.sin(yn * sy * fy + t * r.uniform(1.5, 4) + a[1])) * np.cos(yn * sy * fy + a[2] - t * r.uniform(2, 5)) / (1 + .5 * k)
    return out / 2.2
if name[:4] == "tree":                                                                                     # cone of burning branches
    top = .62; half = .56 * np.clip(1 - (yn - .06) / top, 0, 1) ** .85; body = np.clip((half - np.abs(xn)) / .05, 0, 1) * (yn > .06) * (yn < .06 + top); rim = np.exp(-((half - np.abs(xn) - .03) / .05) ** 2) * body; SRC = (.22 * body + .8 * rim); BU, COOL, VC, INJ = .20, .036, .36, .17
elif name == "small": SRC = np.exp(-(xn / .28) ** 2) * np.exp(-((yn - .07) / .035) ** 2); BU, COOL, VC, INJ = .22, .034, .32, .5
elif name == "room": SRC = np.clip(1 - np.abs(xn) / .8, 0, 1) ** .4 * np.exp(-((yn - .05) / .05) ** 2); BU, COOL, VC, INJ = .34, .020, .36, .5
else: SRC = np.exp(-(xn / .16) ** 2) * np.exp(-((yn - .05) / .04) ** 2); BU, COOL, VC, INJ = .10, .004, .30, .35
u = np.zeros((H, W), F); v = np.zeros((H, W), F); T = np.zeros((H, W), F); S = np.zeros((H, W), F); out = []; warm = 60; t0 = time.time()
damp = 1 - .12 * np.clip((yn - .9) / .1, 0, 1)
if name[:4] == "tree": v += .6 * np.exp(-(xn / .7) ** 2)
for f in range(warm + NF + XF):
    for q in range(SUB):
        t = (f + q / SUB) / 24; n = np.clip((.35 if name[:4] == "tree" else .55) + (1.25 if name[:4] == "tree" else .8) * noise(t, 22 if name[:4] == "tree" else 9, 26 if name[:4] == "tree" else 6, 29 if name == "tree2" else 11), 0, 1.7)
        T = np.clip(T + SRC * n * INJ, 0, 1.25); S = S + (SRC * n * .05 if name == "smoke" else np.clip(T - .12, 0, .3) * .035 * (yn > .3))
        v += BU * T * (1.0 if name != "smoke" else 1.1); w = (np.roll(v, -1, 1) - np.roll(v, 1, 1)) / 2 - np.gradient(u, axis=0); a = np.abs(w); gx = (np.roll(a, -1, 1) - np.roll(a, 1, 1)) / 2; gy = np.gradient(a, axis=0); m = np.sqrt(gx * gx + gy * gy) + 1e-4; u += VC * gy / m * w; v -= VC * gx / m * w
        u += .10 * noise(t * 1.3, 5, 9, 5) * (T > .05); u, v = project(u, v); u *= .992 * damp; v *= .992 * damp; v[0] = 0
        bx, by = x - u, y - v; bx = np.clip(bx, 0, W - 1); u, v, T, S = adv(u, bx, by), adv(v, bx, by), adv(T, bx, by), adv(S, bx, by)
        T = np.clip(T - COOL * (.35 + T * T * 1.4), 0, None); S *= .996 if name == "smoke" else .992
    if f >= warm: out.append((T.copy(), S.copy()))
    if f == 20: print(name, "s/frame", round((time.time() - t0) / 21, 2), "max v", round(float(np.abs(v).max()), 1), flush=True)
d = os.path.join(H0, "out", "fx", name); os.makedirs(d, exist_ok=True)
edge = np.clip((1 - np.abs(xn)) / .12, 0, 1) * np.clip((1 - yn) / .12, 0, 1)
for i in range(NF):
    a = out[i]; 
    if i < XF: w = i / XF; b = out[NF + i]; a = (a[0] * w + b[0] * (1 - w), a[1] * w + b[1] * (1 - w))
    im = np.zeros((H, W, 3), np.uint8); im[..., 0] = np.clip(a[0] * edge * 230, 0, 255); im[..., 1] = np.clip((1 - np.exp(-a[1] * 1.6)) * edge * 255, 0, 255); Image.fromarray(im[::-1]).save(f"{d}/{i + 1:04d}.png")
print(name, "done", round(time.time() - t0, 1), "T", round(float(out[-1][0].max()), 2), "S", round(float(out[-1][1].max()), 2))
