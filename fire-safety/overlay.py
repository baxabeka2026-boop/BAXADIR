"""Captions + lesson graphics on top of the render, muxed with the mix.
python overlay.py --dir frames --out out/final.mp4 [--size 1080] [--hold 1]   (--hold 3: draft where only every 3rd frame was rendered)
python overlay.py --dir draft --still 100,200 -> out/ov_0100.png"""
import json, math, os, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFilter, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); A = sys.argv; arg = lambda k, d=None: A[A.index(k) + 1] if k in A else d
TL = json.load(open(os.path.join(H, "timeline.json"), encoding="utf-8")); AN = json.load(open(os.path.join(H, "out", "anchors.json"))); FPS, N = TL["fps"], TL["frames"]; W, HH = 1080, 1920; OW = int(arg("--size", 1080)); OH = OW * 16 // 9
FT = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"; _f = {}
def font(s): return _f.setdefault(s, ImageFont.truetype(FT, s))
ST = {s["id"]: s["a"] / FPS for s in TL["shots"]}; EN = {s["id"]: (s["b"] + 1) / FPS for s in TL["shots"]}
def word(w, n=0): return [q for q in TL["words"] if q["w"].strip(".,!?:").lower() == w.lower()][n]["s"]
clamp = lambda x, a=0., b=1.: max(a, min(b, x)); ease = lambda u: 1 - (1 - clamp(u)) ** 3
def pop(u): u = clamp(u); return 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2 if u > 0 else 0
RED, GREEN, YEL, INK, WHITE = (255, 45, 45), (38, 200, 90), (255, 205, 40), (18, 18, 24), (255, 255, 255)
SC = 2                                                                       # supersampling for sprites
_c = {}
def text_sprite(s, size, fill=WHITE, stroke=0, shadow=True):
    k = (s, size, fill, stroke, shadow)
    if k not in _c:
        f = font(size); b = f.getbbox(s, stroke_width=stroke); p = 34; w, h = b[2] - b[0] + 2 * p, size + 2 * p + 20; im = Image.new("RGBA", (w, h), (0, 0, 0, 0)); xy = (p - b[0], p)
        if shadow:
            sh = Image.new("L", (w, h), 0); ImageDraw.Draw(sh).text((xy[0], xy[1] + 5), s, font=f, fill=255, stroke_width=stroke + 5); sh = sh.filter(ImageFilter.GaussianBlur(9)).point(lambda v: min(255, int(v * 1.25))); im.paste((0, 0, 0, 255), (0, 0), sh)
        ImageDraw.Draw(im).text(xy, s, font=f, fill=fill, stroke_width=stroke, stroke_fill=INK); _c[k] = im
    return _c[k]
def stamp(im, sp, x, y, scale=1., alpha=1., rot=0):
    if scale <= .02 or alpha <= .01: return
    if scale != 1: sp = sp.resize((max(1, int(sp.width * scale)), max(1, int(sp.height * scale))), Image.BICUBIC)
    if rot: sp = sp.rotate(rot, Image.BICUBIC, expand=True)
    if alpha < 1: sp = sp.copy(); sp.putalpha(sp.getchannel("A").point(lambda v: int(v * alpha)))
    im.alpha_composite(sp, (int(x - sp.width / 2), int(y - sp.height / 2))) if x - sp.width / 2 >= 0 and y - sp.height / 2 >= 0 and x + sp.width / 2 <= im.width and y + sp.height / 2 <= im.height else im.paste(sp, (int(x - sp.width / 2), int(y - sp.height / 2)), sp)
def draw_sprite(key, w, h, fn):
    if key not in _c: L = Image.new("RGBA", (w * SC, h * SC), (0, 0, 0, 0)); fn(ImageDraw.Draw(L), SC); _c[key] = L.resize((w, h), Image.LANCZOS)
    return _c[key]
def shadowed(key, sp):
    if key not in _c: b = Image.new("RGBA", (sp.width + 40, sp.height + 40), (0, 0, 0, 0)); a = Image.new("L", b.size, 0); a.paste(sp.getchannel("A").point(lambda v: int(v * .55)), (20, 27)); b.paste((0, 0, 0, 255), (0, 0), a.filter(ImageFilter.GaussianBlur(9))); b.alpha_composite(sp, (20, 20)); _c[key] = b
    return _c[key]
def tick_sprite(r): return shadowed(("tk", r), draw_sprite(("tick", r), 2 * r, 2 * r, lambda d, s: (d.ellipse((0, 0, 2 * r * s - 1, 2 * r * s - 1), fill=GREEN), d.line([(r * .5 * s, r * 1.05 * s), (r * .87 * s, r * 1.42 * s), (r * 1.52 * s, r * .64 * s)], fill=WHITE, width=int(r * .26 * s), joint="curve"))))
def cross_sprite(r): return shadowed(("cr", r), draw_sprite(("cross", r), 2 * r, 2 * r, lambda d, s: [d.line([(r * a * s, r * b * s), (r * c * s, r * e * s)], fill=RED, width=int(r * .34 * s)) for a, b, c, e in ((.25, .25, 1.75, 1.75), (1.75, .25, .25, 1.75))]))
def ring(im, x, y, r, u, col=RED, wd=15):
    """hand-drawn circle that draws itself"""
    if u <= 0: return
    pts = []; n = 60; e = ease(u) * 1.08
    for i in range(int(n * e) + 1): a = -2.2 + 2 * math.pi * i / n; q = r * (1 + .035 * math.sin(a * 2 + 1) + .05 * i / n); pts.append(((x + q * 1.06 * math.cos(a)), (y + q * math.sin(a))))
    if len(pts) > 1:
        m = r + 60; L = Image.new("RGBA", (2 * m, 2 * m), (0, 0, 0, 0)); d = ImageDraw.Draw(L); P = [(px - x + m, py - y + m) for px, py in pts]
        for c, w, o in (((0, 0, 0, 90), wd + 6, 5), (col + (255,), wd, 0)):
            Q = [(a, b + o) for a, b in P]; d.line(Q, fill=c, width=w, joint="curve"); [d.ellipse((a - w / 2, b - w / 2, a + w / 2, b + w / 2), fill=c) for a, b in (Q[0], Q[-1])]
        im.paste(L, (int(x - m), int(y - m)), L)
def pill(im, s, x, y, col, scale=1., size=58, fg=WHITE):
    if scale <= .02: return
    k = ("pill", s, col, size)
    if k not in _c:
        f = font(size); tw = int(f.getlength(s)); w, h = tw + 72, size + 42; sp = draw_sprite(k + (0,), w, h, lambda d, q: d.rounded_rectangle((0, 0, w * q - 1, h * q - 1), h * q // 2, fill=col)).copy(); ImageDraw.Draw(sp).text((w / 2, h / 2), s, font=f, fill=fg, anchor="mm"); _c[k] = shadowed(k + (1,), sp)
    stamp(im, _c[k], x, y, scale)
def card(im, T, press):
    """the user's own channel: avatar, name, join button, bell"""
    w, h = 720, 250; q = pop((T - .15) / .28)
    if q <= .02: return
    if "card" not in _c:
        def f(d, s): d.rounded_rectangle((0, 0, w * s - 1, h * s - 1), 54 * s, fill=WHITE)
        sp = draw_sprite("card0", w, h, f).copy(); av = Image.open(os.path.join(H, "assets", "qutqaruvuz.jpg")).convert("RGB").resize((190, 190), Image.LANCZOS); m = Image.new("L", (380, 380), 0); ImageDraw.Draw(m).ellipse((0, 0, 379, 379), fill=255); sp.paste(av, (30, 30), m.resize((190, 190), Image.LANCZOS)); ImageDraw.Draw(sp).text((250, 78), "QutqaruvUZ", font=font(70), fill=INK, anchor="lm"); _c["card"] = shadowed("cardS", sp)
        _c["btn"] = draw_sprite("btn0", 320, 88, lambda d, s: d.rounded_rectangle((0, 0, 320 * s - 1, 88 * s - 1), 44 * s, fill=RED)).copy(); ImageDraw.Draw(_c["btn"]).text((160, 44), "A'ZO BO'LING", font=font(40), fill=WHITE, anchor="mm")
        _c["bell"] = draw_sprite("bell0", 84, 92, lambda d, s: [d.ellipse((36 * s, 2 * s, 48 * s, 14 * s), fill=INK), d.pieslice((14 * s, 8 * s, 70 * s, 64 * s), 180, 360, fill=INK), d.polygon([(14 * s, 35 * s), (70 * s, 35 * s), (74 * s, 64 * s), (82 * s, 72 * s), (2 * s, 72 * s), (10 * s, 64 * s)], fill=INK), d.pieslice((30 * s, 64 * s, 54 * s, 88 * s), 0, 180, fill=INK)])
    x, y = W / 2, 330; stamp(im, _c["card"], x, y, q)
    if q > .9: b = 1 - .12 * math.exp(-((press - .05) / .07) ** 2) + .05 * math.sin(press * 9) * (press > .2); stamp(im, _c["btn"], x + 50, y + 48, b); stamp(im, _c["bell"], x + 272, y + 48, 1, 1, 16 * math.sin(press * 26) * math.exp(-press * 2.2) if press > .1 else 0)
def bulb(state):                                                             # counter lamp: 0 grey, 1 red, 2 green
    col = ((120, 128, 140), RED, GREEN)[state]
    def f(d, s):
        d.rounded_rectangle((26 * s, 0, 50 * s, 26 * s), 5 * s, fill=(34, 70, 46)); d.ellipse((10 * s, 18 * s, 66 * s, 92 * s), fill=col); d.ellipse((21 * s, 30 * s, 34 * s, 52 * s), fill=tuple(min(255, c + 90) for c in col))
        if state == 2: d.line([(24 * s, 58 * s), (35 * s, 70 * s), (53 * s, 45 * s)], fill=WHITE, width=9 * s, joint="curve")
        if state == 1: d.line([(38 * s, 40 * s), (38 * s, 62 * s)], fill=WHITE, width=9 * s); d.ellipse((33 * s, 70 * s, 43 * s, 80 * s), fill=WHITE)
    return shadowed(("b", state), draw_sprite(("bulb", state), 76, 94, f))
MIS = [ST["heater"] + .12, ST["wire"] + .12, ST["strip"] + .12, ST["five"] + .12]; FIX = [ST["meter"] + .85, word("almashtiring") + .1, ST["outlet"] + 1.2, word("uzing") + .2]
def counter(im, t):
    a, b = word("to'rtta"), ST["clock3"]; c = ST["final"]
    if a - .05 < t < b: base = a; out = 1 - ease((t - b + .25) / .25) if t > b - .25 else 1
    elif c + .1 < t < ST["socket"] + .1: base = c + .1; out = 1
    else: return
    y = 205; xs = [W / 2 + (k - 1.5) * 124 for k in range(4)]
    if a <= t < b or t > c:
        d = ImageDraw.Draw(im); P = [(xs[0] - 90 + i * (xs[-1] - xs[0] + 180) / 40, y - 52 + 10 * math.sin(i * math.pi / 40 * 5.0)) for i in range(41)]; n = int(40 * ease((t - base) / .5)) + 1
        if n > 1 and out > .9: d.line(P[:n], fill=(24, 66, 40, 255), width=8, joint="curve")
    for k in range(4):
        s = pop((t - base - .11 * k) / .25)
        if base == a: st = 2 if t > FIX[k] else 1 if t > MIS[k] else 0; q = [z for z in (MIS[k], FIX[k]) if 0 < t - z < .35]; s *= 1 + (.55 * math.sin(math.pi * (t - q[0]) / .35) if q else 0)
        else: st = 1
        stamp(im, bulb(st), xs[k], y + 4 * math.sin(t * 2 + k), s * out)
def frame(f):
    d = arg("--dir", "frames"); hold = int(arg("--hold", 1)); src = os.path.join(H, "out", d, f"f_{f // hold * hold:04d}.png"); im = Image.open(src).convert("RGBA")
    if im.size != (W, HH): im = im.resize((W, HH), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 55, 2))
    im = film_look(im, f)
    t = f / FPS; an = {k: (v[0] * W, v[1] * HH) for k, v in AN[f].items()}; s = next(q["id"] for q in TL["shots"] if q["a"] <= f <= q["b"]); T = t - ST[s]; D = EN[s] - ST[s]
    if s == "stop" and T < .13: im = Image.blend(im, Image.new("RGBA", im.size, (255, 255, 255, 255)), .75 * (1 - T / .13))
    if s == "rewind":
        dr = ImageDraw.Draw(im, "RGBA"); ph = (t * 900) % 1920
        for k in range(4): y = (ph + k * 480) % 1920; dr.rectangle((0, y, W, y + 10), fill=(255, 255, 255, 46))
        a = .55 + .45 * math.sin(t * 16)
        for k in range(2): x = W / 2 - 40 - 92 * k + 46; dr.polygon([(x + 78, 300), (x + 78, 420), (x, 360)], fill=(255, 255, 255, int(255 * a)))
        h = 27 - 9 * ease2((T - .1) / 1.55); hh = int(h) % 24; stamp(im, text_sprite(f"{hh:02d}:{int(h % 1 * 60):02d}", 120), W / 2, 500, pop(T / .25))
    if s == "wide":
        for k, p in enumerate((1, 2, 4, 5)):
            u = (t - word("to'rtta") - .12 * k) / .22
            if u > 0 and f"p{p}" in an: x, y = an[f"p{p}"]; y += 125 * (p == 4); stamp(im, qmark(), x, y - 8 * abs(math.sin(t * 4 + k)), pop(u) * .8)
    n = {"heater": 1, "wire": 2, "strip": 3, "five": 4}.get(s)
    if n: pill(im, f"{n}-XATO", W / 2, 372, RED, pop((T - .1) / .22))
    if s in ("heater", "wire") and "c" in an: ring(im, *an["c"], 215 if s == "heater" else 190, (T - .5) / .45)
    if s == "meter" and "a" in an:
        u = ease((T - .75) / .35)
        if u > 0:
            (x0, y0), (x1, y1) = an["a"], an["b"]; y = max(y0, y1, 1410) + 150; m = (x0 + x1) / 2; h = (x1 - x0) / 2 * u; dr = ImageDraw.Draw(im); dr.line([(m - h, y), (m + h, y)], fill=WHITE, width=12); [dr.polygon([(m + q * (h + 16), y), (m + q * (h - 16), y - 24), (m + q * (h - 16), y + 24)], fill=WHITE) for q in (-1, 1)]; pill(im, "1 METR", m, y - 74, GREEN, pop((T - .9) / .22), 54)
    if s in ("newwire", "outlet", "unplug") and "ok" in an:
        k = {"newwire": 1, "outlet": 2, "unplug": 3}[s]; stamp(im, tick_sprite(84), an["ok"][0], an["ok"][1], pop((t - FIX[k]) / .22))
    if s == "strip":
        for k, (w, z) in enumerate((("GIRLYANDA", word("girlyanda")), ("TELEVIZOR", word("televizor")), ("ISITGICH", word("isitgich", 1)))): pill(im, w, W / 2, 520 + 0 * k, (40, 44, 54) if k < 2 else (214, 84, 20), pop((t - z + .08) / .2) if (t < [word("televizor"), word("isitgich", 1), 1e9][k] - .08) else 0, 60)
    if s == "bucket" and "x" in an:
        u = (t - word("suv") - .05) / .2; stamp(im, cross_sprite(120), an["x"][0], an["x"][1] + 90, pop(u))
        if t > word("tokka") - .1: pill(im, "220 V", an["x"][0] + 60, an["x"][1] - 90, YEL, pop((t - word("tokka") + .1) / .2), 60, INK)
    st = {"run": (1, "CHIQING"), "door": (2, "ESHIK"), "call": (3, "101")}.get(s)
    if st: pill(im, f"{st[0]}  {st[1]}", W / 2, 300, RED if s == "call" else (24, 84, 200), pop(T / .2), 84 if s == "call" else 70)
    if s == "final" and t > word("Izohga") - .05: bubble(im, W / 2 + 250, 470, pop((t - word("Izohga") + .05) / .25))
    if s == "socket":
        off = TL["off"]
        if "o" in an and t < off - .3: ring(im, *an["o"], 88, (T - .55) / .4, YEL, 13)
        if t > off: stamp(im, tick_sprite(84), an["o"][0], an["o"][1], pop((t - off) / .2))
    if s == "sub": card(im, t - ST["sub"], t - word("a'zo"))
    counter(im, t)
    for c in TL["captions"]:
        if c["s"] - .02 <= t < c["e"]: stamp(im, text_sprite(c["t"], 80 if len(c["t"]) < 16 else 72), W / 2, 1325, .8 + .2 * pop((t - c["s"] + .04) / .12)); break
    if t > TL["dur"] - .12: im = Image.blend(im, Image.new("RGBA", im.size, (0, 0, 0, 255)), clamp((t - TL["dur"] + .12) / .12) * .5)
    im = im.convert("RGB"); return im if OW == W else im.resize((OW, OH), Image.LANCZOS)
_g = []
def film_look(im, f):
    """fine grain and a soft vignette, under the graphics"""
    import numpy as np
    if not _g:
        r = np.random.default_rng(4); y, x = np.mgrid[0:HH, 0:W]; v = 1 - .20 * np.clip(np.hypot((x / W - .5) * 1.15, (y / HH - .5) * 1.0) * 1.55 - .45, 0, 1) ** 1.6; _g.append((v * 256).astype(np.uint16)[..., None])
        for k in range(5): n = Image.fromarray(np.clip(128 + 30 * r.standard_normal((HH // 1, W // 1)), 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7)); _g.append(((np.asarray(n).astype(np.int16) - 128) // 4)[..., None])
    a = np.asarray(im.convert("RGB")).astype(np.uint16); a = (a * _g[0] >> 8).astype(np.int16) + _g[1 + (f * 3) % 5]; return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA")
def ease2(u): u = clamp(u); return u * u * u * (u * (u * 6 - 15) + 10)
def qmark():
    def f(d, s): d.ellipse((0, 0, 120 * s - 1, 120 * s - 1), fill=RED)
    if "qm" not in _c: sp = draw_sprite("qm0", 120, 120, f).copy(); ImageDraw.Draw(sp).text((60, 60), "?", font=font(88), fill=WHITE, anchor="mm"); _c["qm"] = shadowed("qm1", sp)
    return _c["qm"]
def bubble(im, x, y, s):
    def f(d, q): d.rounded_rectangle((0, 0, 300 * q, 170 * q), 60 * q, fill=WHITE); d.polygon([(60 * q, 150 * q), (130 * q, 150 * q), (50 * q, 215 * q)], fill=WHITE)
    if "bub" not in _c: sp = draw_sprite("bub0", 302, 220, f).copy(); ImageDraw.Draw(sp).text((150, 86), "? / 4", font=font(82), fill=INK, anchor="mm"); _c["bub"] = shadowed("bub1", sp)
    stamp(im, _c["bub"], x, y, s)
def job(f): return frame(f).tobytes()
if __name__ == "__main__":
    if "--still" in A: [frame(int(f)).save(os.path.join(H, "out", f"ov_{int(f):04d}.png")) for f in arg("--still").split(",")]
    else:
        out = arg("--out", os.path.join(H, "out", "final.mp4")); p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{OW}x{OH}", "-r", str(FPS), "-i", "-", "-i", os.path.join(H, "audio", "mix.wav"), "-c:v", "libx264", "-preset", "medium", "-crf", arg("--crf", "18"), "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
        with Pool(int(arg("--jobs", 4))) as pool:
            for b in pool.imap(job, range(N), 8): p.stdin.write(b)
        p.stdin.close(); p.wait(); print(out, os.path.getsize(out) // 1024, "KB")
