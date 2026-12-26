"""Procedural photo-like textures (numpy): parquet, Bukhara carpet, wallpaper, ikat quilt, cloth, cardboard, concrete. python tex.py writes out/tex/*.png"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out", "tex"); FONT = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
def save(n, a): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(D, n + ".png"))
def fbm(h, w, seed, beta=1.8, ax=1, ay=1):
    r = np.random.default_rng(seed); fy = np.fft.fftfreq(h)[:, None] * h * ay; fx = np.fft.rfftfreq(w)[None] * w * ax; k = np.sqrt(fx * fx + fy * fy); k[0, 0] = 1; a = np.fft.irfft2(np.exp(2j * np.pi * r.random(k.shape)) * k ** (-beta / 1) * (k > .9), (h, w)); return a / a.std()
def parquet(n=2048, planks=9):
    r = np.random.default_rng(3); a = np.zeros((n, n, 3)); ht = np.ones((n, n)); w = n // planks; g1, g2 = fbm(n, n, 1, 1.25, 1, 14), fbm(n, n, 2, 1.0, 1, 40); base = hx("#8a5a35"); dark = hx("#4a2b17")
    for i in range(planks + 1):
        x0, x1 = i * w, min(n, (i + 1) * w)
        if x0 >= n: break
        y = -int(r.integers(0, 700))
        while y < n:
            L = int(r.integers(700, 1200)); ys = slice(max(0, y), min(n, y + L)); s = int(r.integers(0, n)); G = np.roll(g1, s, 0)[ys, x0:x1] * .5 + np.roll(g2, s // 2, 0)[ys, x0:x1] * .28; t = np.clip(.36 + .17 * G + r.uniform(-.13, .13), 0, 1)[..., None]; c = base * (1 - t) + dark * t; a[ys, x0:x1] = c * r.uniform(.9, 1.14)
            for q in (max(0, y),): a[q:q + 3, x0:x1] *= .35; ht[q:q + 3, x0:x1] = 0
            y += L
        a[:, x0:x0 + 3] *= .35; ht[:, x0:x0 + 3] = 0
    save("floor", a); save("floor_h", 255 * (ndi.gaussian_filter(ht, 1) * .8 + .1 + .03 * g1))
def carpet(kw=264, kh=372, px=6):
    """Bukhara style: rows of guls on madder red, drawn knot by knot"""
    P = {k: hx(v) for k, v in dict(r="#6d1218", d="#1c1420", i="#d8c5a0", n="#20304f", o="#a8502a", m="#8c1c22").items()}; g = np.empty((kh, kw), object); g[:] = "r"; Y, X = np.mgrid[0:kh, 0:kw]
    def gul(cx, cy, a, b):
        x, y = np.abs(X - cx), np.abs(Y - cy); q = np.maximum(np.maximum(x / a, y / b), (x / a + y / b) / 1.45); quad = ((X > cx) ^ (Y > cy))
        g[q < 1] = "d"; g[q < .92] = "i"; g[(q < .80) & quad] = "n"; g[(q < .80) & ~quad] = "o"; q2 = np.maximum(np.maximum(x / a, y / b), (x / a + y / b) / 1.25); g[q2 < .46] = "d"; g[q2 < .40] = "m"; g[(x / a + y / b) < .24] = "i"; g[(x / a + y / b) < .13] = "d"; g[(x < 1) & (q < .8) & (q2 > .46)] = "i"; g[(y < 1) & (q < .8) & (q2 > .46)] = "i"
        for sx in (-1, 1):
            for sy in (-1, 1): h = np.abs(X - cx - sx * a * .48) + np.abs(Y - cy - sy * b * .46); g[h < 3.2] = "i"; g[h < 1.6] = "d"
    B = 40; nx, ny = 4, 7; sx, sy = (kw - 2 * B) / nx, (kh - 2 * B) / ny
    for j in range(ny):
        for i in range(nx): gul(B + sx * (i + .5), B + sy * (j + .5), sx * .43, sy * .40)
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = np.abs(X - B - sx * i), np.abs(Y - B - sy * j); h = x + y * 1.1; m = (X >= B) & (X < kw - B) & (Y >= B) & (Y < kh - B); g[(h < 9) & m] = "d"; g[(h < 7) & m] = "o"; g[(h < 4) & m] = "i"; g[(h < 2) & m] = "n"
    e = np.minimum(np.minimum(X, kw - 1 - X), np.minimum(Y, kh - 1 - Y)); al = np.where(np.minimum(X, kw - 1 - X) <= np.minimum(Y, kh - 1 - Y), Y, X)
    for lo, hi, c in ((0, 3, "d"), (3, 5, "i"), (5, 10, "o"), (10, 12, "d"), (12, 14, "i"), (14, 30, "r"), (30, 32, "i"), (32, 34, "d"), (34, 38, "n"), (38, 40, "i")): g[(e >= lo) & (e < hi)] = c
    b = np.abs((al % 18) - 9) + np.abs(e - 22) * 1.15; k = (e >= 14) & (e < 30); g[(b < 8.4) & k] = "d"; g[(b < 7) & k] = "i"; g[(b < 5) & k] = "n"; g[(b < 2.4) & k] = "o"; g[(e >= 5) & (e < 10) & (al % 8 < 3)] = "i"; g[(e >= 34) & (e < 38) & (al % 6 < 2)] = "i"
    a = np.zeros((kh, kw, 3))
    for c, v in P.items(): a[g == c] = v
    r = np.random.default_rng(5); a *= (1 + .07 * r.standard_normal((kh, kw, 1))) * (1 + .06 * fbm(kh, kw, 6, 1.5, 6, 1))[..., None].clip(.8, 1.2); a = a.repeat(px, 0).repeat(px, 1); a = ndi.gaussian_filter(a, (1.6, 1.6, 0)); yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; wv = .5 + .5 * np.sin(yy * 2 * np.pi / px) * np.cos((xx + (yy // px % 2) * px / 2) * 2 * np.pi / px); a *= (.80 + .28 * wv + .06 * r.standard_normal(wv.shape))[..., None]; save("carpet", a); save("carpet_h", 255 * wv)
def wallpaper(n=1024):
    y, x = np.mgrid[0:n, 0:n] / n; X, Y = (x * 4) % 1 - .5, (y * 4 + .5 * (np.floor(x * 4) % 2)) % 1 - .5; r = np.hypot(X, Y * .72); a = np.arctan2(Y * .72, X); m = np.zeros((n, n))
    pet = .30 + .06 * np.cos(6 * a) + .025 * np.cos(12 * a); m += np.exp(-((r - pet) / .012) ** 2) + np.exp(-((r - pet * .62) / .011) ** 2) + (r < pet * .36) * .9 + np.exp(-((np.abs(np.sin(a * 3)) * r) / .008) ** 2) * (r < pet) * (r > pet * .4) * .8; m = ndi.gaussian_filter(np.clip(m, 0, 1), 1); f = fbm(n, n, 8, .9)
    save("wallp", (hx("#cdbf9f")[None, None] * (1 - m[..., None]) + hx("#dfd4bb") * m[..., None]) * (1 + .018 * f[..., None])); save("wallp_h", 255 * (.4 + .4 * m + .05 * f))
def ikat(n=1536):
    y, x = np.mgrid[0:n, 0:n] / n; w = .026 * ndi.gaussian_filter1d(np.random.default_rng(3).standard_normal(n), 1.1)[None] + .012 * np.sin(x * 90) + .006 * fbm(n, n, 4, 1.2, 1, 12); X = (x * 4) % 1 - .5; Y = (y * 2.5 + .5 * (np.floor(x * 4) % 2) + w * 2.2) % 1 - .5; d = np.abs(X) * 1.5 + np.abs(Y) * 1.05; pal = ("#5b1a6e", "#d9a92e", "#a3164a", "#efe6d6", "#1d4c8f", "#1a1626", "#d98c12"); a = np.empty((n, n, 3)); a[:] = hx(pal[2])
    for th, c in ((.56, 0), (.47, 1), (.4, 5), (.33, 3), (.26, 4), (.17, 6), (.09, 2)): k = np.clip((th - d) / .008 + .5, 0, 1)[..., None]; a = a * (1 - k) + hx(pal[c]) * k
    save("ikat2", a * (1 + .05 * fbm(n, n, 9, .6, 1, 30))[..., None]); q = np.minimum(np.abs(((x * 7) % 1) - .5), np.abs(((y * 7) % 1) - .5)); save("ikat_h", 255 * (np.clip(q / .16, 0, 1) ** .5 * .85 + .1))
def quilt(n=1536):
    y, x = np.mgrid[0:n, 0:n] / n; w = .026 * ndi.gaussian_filter1d(np.random.default_rng(3).standard_normal(n), 1.1, mode="wrap")[None] + .012 * np.sin(x * 2 * np.pi * 14) + .006 * fbm(n, n, 4, 1.2, 1, 12); X = (x * 4) % 1 - .5; Y = (y * 3 + .5 * (np.floor(x * 4) % 2) + w * 2.2) % 1 - .5; d = np.abs(X) * 1.5 + np.abs(Y) * 1.05; pal = ("#5b1a6e", "#d9a92e", "#a3164a", "#efe6d6", "#1d4c8f", "#1a1626", "#d98c12"); a = np.empty((n, n, 3)); a[:] = hx(pal[2])
    for th, c in ((.56, 0), (.47, 1), (.4, 5), (.33, 3), (.26, 4), (.17, 6), (.09, 2)): k = np.clip((th - d) / .008 + .5, 0, 1)[..., None]; a = a * (1 - k) + hx(pal[c]) * k
    save("ikat3", a * (1 + .05 * fbm(n, n, 9, .6, 1, 30))[..., None])
def misc(n=1024):
    f = fbm(n, n, 21, 1.4); g = fbm(n, n, 22, .5, 1, 5); yy, xx = np.mgrid[0:n, 0:n]; save("cardb", hx("#a77f52")[None, None] * (1 + .035 * f + .02 * np.sin(xx * 2 * np.pi / 16))[..., None]); save("concrete", hx("#8d8a86")[None, None] * (1 + .13 * f + .05 * fbm(n, n, 23, .4))[..., None]); save("plaster", 255 * (.5 + .1 * fbm(n, n, 24, .9))); save("cloth_h", 255 * (.5 + .25 * np.sin(yy * 2 * np.pi / 8) * np.sin(xx * 2 * np.pi / 8) + .06 * g)); save("smudge", 255 * np.clip(.5 + .22 * fbm(n, n, 25, 1.2) + .1 * fbm(n, n, 26, .7, 6, 1), 0, 1))
    c = Image.new("RGB", (840, 1200), "#efe9dc"); d = ImageDraw.Draw(c); fo = lambda s: ImageFont.truetype(FONT, s); d.rectangle((0, 0, 840, 210), fill="#a31621"); d.text((420, 108), "ARCHA", font=fo(170), fill="#fff6e6", anchor="mm")
    for k, (yy0, w) in enumerate(((760, 300), (610, 235), (470, 170), (350, 110))): d.polygon([(420 - w, yy0 + 190), (420 + w, yy0 + 190), (420, yy0 - 60)], fill=("#1d5a33", "#226a3c", "#287645", "#2f834e")[k])
    d.rectangle((392, 950, 448, 1030), fill="#5b3b22"); d.text((420, 1110), "1.8 m", font=fo(90), fill="#1b1b1b", anchor="mm"); c.save(os.path.join(D, "label_box.png"))
    im = Image.new("RGB", (640, 640), "#0d0d10"); d = ImageDraw.Draw(im)                                    # do'ppi top and band
    for cx, cy, s, fl in ((160, 160, 1, 1), (480, 160, 1, -1), (160, 480, 1, -1), (480, 480, 1, 1)):
        for rr, col in ((1.0, "#e9e6dd"), (.72, "#0d0d10"), (.5, "#e9e6dd"), (.25, "#0d0d10")): d.pieslice((cx - 96 * rr, cy - 96 * rr, cx + 96 * rr, cy + 96 * rr), 0, 360, fill=col); d.polygon([(cx - 96 * rr * fl, cy), (cx, cy - 96 * rr), (cx + 40 * fl * rr, cy - 130 * rr)], fill=col)
    im.save(os.path.join(D, "doppi2.png"))
def wood(n=1024):
    g = fbm(n, n, 41, 1.3, 1, 16); g2 = fbm(n, n, 42, .9, 1, 45); x = np.mgrid[0:n, 0:n][1] / n; ring = .5 + .5 * np.sin(2 * np.pi * (x * 5 + .55 * fbm(n, n, 43, 2.0, 1, 5))); t = np.clip(.34 + .15 * g + .09 * g2 + .22 * ring, 0, 1)[..., None]; save("wood", hx("#8f5d36") * (1 - t) + hx("#45260f") * t); save("wood_h", 255 * (.5 + .12 * g2))
def tv(w=960, h=540):
    r = np.random.default_rng(12); a = np.zeros((h, w, 3)); y, x = np.mgrid[0:h, 0:w]; a += hx("#0c1640") * (1 - y / h)[..., None] * .9 + hx("#3a0f3c") * (y / h)[..., None] * .8
    for i in range(90): cx, cy, q = r.uniform(0, w), r.uniform(0, h * .8), r.uniform(8, 34); a += (hx(("#ffb84a", "#ff5a6a", "#6ab0ff", "#ffe0a0")[i % 4]) * r.uniform(.25, .7)) * (np.clip((q - np.hypot(x - cx, y - cy)) / 3, 0, 1) * .6)[..., None]
    im = Image.fromarray(np.clip(ndi.gaussian_filter(a, (3, 3, 0)), 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); d.text((w / 2, h * .44), "YANGI YIL", font=ImageFont.truetype(FONT, 124), fill="#ffe9b8", anchor="mm"); d.text((w / 2, h * .70), "bilan!", font=ImageFont.truetype(FONT, 84), fill="#ffc860", anchor="mm"); im.save(os.path.join(D, "tv.png"))
if __name__ == "__main__": os.makedirs(D, exist_ok=True); [f() for f in (parquet, carpet, wallpaper, ikat, quilt, misc, wood, tv)]
