#!/usr/bin/env python3
"""Ronaldo skills Short: cuts, tracks Ronaldo in a 9:16 crop, adds memes/emojis.

usage: python3 edit.py SOURCE.mp4 OUT_DIR
Writes OUT_DIR/video_silent.mp4 and OUT_DIR/timeline.json (for music.py).
"""
import json, math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
FPS = 25
W, H = 1080, 1920
SW, SH = 256, 144
BEAT = 12  # frames per beat (125 BPM @ 25 fps)
FONT = "/usr/share/fonts/opentype/inter/Inter-Black.otf"
EMOJI = "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf"

# ---------------------------------------------------------------- timeline
# x keys: (source_time, x_fraction_of_Ronaldo). zoom = crop tightness (1 = full 9:16 crop).
# caps: (t_out_sec, dur, text_lines, style)   stickers: (t, dur, emoji, x, y, size)
SEGS = [
    dict(name="hook", s=11.5, e=14.0, x=[(11.5, .53), (14, .49)], zoom=(1.0, 1.15),
         caps=[(0.0, 2.5, ["WHEN RONALDO", "SWITCHES ON 🔥"], "top")]),
    dict(name="drib1", s=44.40, e=50.0, x=[(44.45, .70), (44.7, .65), (44.95, .60), (45.2, .56), (45.45, .53),
         (45.7, .51), (46.2, .52), (46.45, .53), (46.95, .50), (47.2, .47), (47.45, .43), (47.7, .40),
         (47.95, .43), (48.2, .52), (48.45, .62), (48.7, .62), (48.95, .58), (49.2, .45), (49.7, .39), (50, .39)],
         zoom=(1.0, 1.0), caps=[(0.1, 2.4, ["SKILL MODE: ON 😈"], "top")], sfx=["whoosh"]),
    dict(name="drib1_slow", s=46.9, e=49.0, speed=0.45, x=[(46.95, .50), (47.2, .47), (47.45, .43), (47.7, .40),
         (47.95, .43), (48.2, .52), (48.45, .62), (48.7, .62), (49.0, .57)], zoom=(1.15, 1.45), flash=True,
         caps=[(0.5, 4.0, ["DEFENDER.EXE", "STOPPED WORKING 💀"], "top")],
         stickers=[(1.6, 2.9, "💀", .78, .58, 210), (2.2, 2.3, "😭", .22, .66, 170)], sfx=["scratch", "boom@1.6"]),
    dict(name="pray", s=125.3, e=127.4, x=[(125.3, .60), (127.4, .58)], zoom=(1.0, 1.12),
         caps=[(0.1, 2.0, ["\"NEXT ONE", "IS MINE\" ☝️"], "top")], sfx=["whoosh"]),
    dict(name="drib2", s=299.40, e=304.0, x=[(299.45, .47), (299.95, .48), (300.2, .52), (300.45, .58),
         (300.7, .46), (301.0, .38), (301.5, .33), (303.0, .36), (304.0, .40)], zoom=(1.0, 1.0),
         caps=[(0.1, 2.2, ["NOBODY STOPS HIM 🚂"], "top")], sfx=["whoosh"]),
    dict(name="drib2_slow", s=299.4, e=300.9, speed=0.5, x=[(299.45, .47), (299.95, .48), (300.2, .52),
         (300.45, .58), (300.7, .50), (300.9, .45)], zoom=(1.1, 1.35), flash=True,
         caps=[(0.2, 2.8, ["TRAIN MODE", "ACTIVATED 🚂💨"], "top")],
         stickers=[(0.9, 2.0, "🔥", .80, .60, 190)], sfx=["scratch"]),
    dict(name="lying", s=304.45, e=306.9, x=[(304.45, .22), (306.9, .22)], zoom=(1.0, 1.12),
         caps=[(0.1, 2.4, ["WAKE ME UP", "WHEN IT'S A GOAL 😴"], "top")],
         stickers=[(0.4, 2.0, "💤", .82, .38, 150)], sfx=["boom@0.1"]),
    dict(name="smile_ground", s=290.8, e=293.2, x=[(290.8, .42), (293.2, .45)], zoom=(1.05, 1.2),
         caps=[(0.1, 2.3, ["PHYSIO?", "NAH, I'M GOOD 😂"], "top")],
         stickers=[(0.5, 1.8, "😂", .80, .62, 170)], sfx=["whoosh"]),
    dict(name="ref", s=308.5, e=310.0, x=[(308.5, .71), (310, .74)], zoom=(1.0, 1.1),
         caps=[(0.0, 1.5, ["REF, YOU", "SERIOUS?! 😤"], "top")], sfx=["boom@0.0"]),
    dict(name="goal_wide", s=312.9, e=315.9, x=[(312.9, .70), (315.9, .74)], zoom=(1.0, 1.25),
         caps=[(0.0, 2.9, ["WAIT FOR IT... 👀"], "top")], sfx=["riser"]),
    dict(name="goal_run", s=316.0, e=317.0, x=[(316.0, .72), (316.3, .72), (316.55, .62), (317.0, .58)],
         zoom=(1.0, 1.05), flash=True, caps=[(0.0, 1.0, ["GOOOAL! ⚽"], "big")], sfx=["impact", "crowd"]),
    dict(name="goal_replay", s=347.6, e=350.55, speed=0.75, x=[(347.6, .50), (348.4, .46), (349.15, .55),
         (349.65, .63), (350.15, .62), (350.55, .58)], zoom=(1.0, 1.2),
         caps=[(0.3, 3.6, ["GOAL #988 🐐"], "big")], sfx=["whoosh"]),
    dict(name="siu", s=357.25, e=362.9, x=[(357.3, .42), (357.55, .38), (357.8, .41), (358.05, .41),
         (358.3, .48), (358.55, .50), (359.0, .47), (359.55, .48), (360.05, .45), (360.55, .50),
         (361.05, .49), (361.3, .54), (361.8, .58), (362.05, .61), (362.3, .57), (362.9, .58)],
         zoom=(1.0, 1.0), slow=(359.7, 361.0, 0.4),
         caps=[(2.5, 4.6, ["SIUUUUU 🔥"], "siu")],
         stickers=[(2.6, 4.2, "🔥", .15, .58, 180), (2.9, 3.9, "🔥", .86, .52, 200),
                   (3.3, 3.5, "🐐", .82, .70, 190)], sfx=["boom@2.5"]),
    dict(name="smile", s=332.0, e=334.4, x=[(332.0, .49), (332.5, .55), (333.0, .50), (334.4, .51)],
         zoom=(1.1, 1.25), caps=[(0.1, 2.3, ["TOLD YOU 😎"], "top")],
         stickers=[(0.6, 1.8, "😎", .80, .64, 170)], sfx=["whoosh"]),
    dict(name="clap", s=400.3, e=402.9, x=[(400.4, .46), (401.0, .54), (401.5, .52), (402.0, .57), (402.9, .59)],
         zoom=(1.0, 1.1), caps=[(0.1, 2.5, ["STANDING", "OVATION 👏"], "top")], sfx=["whoosh"]),
    dict(name="end", s=564.0, e=567.4, x=[(564.0, .65), (565.0, .70), (566.0, .72), (567.4, .74)],
         zoom=(1.0, 1.12), fade_out=True,
         caps=[(0.2, 3.2, ["988 & COUNTING 🐐"], "big"), (1.0, 2.4, ["FOLLOW FOR MORE ⚽"], "small")],
         sfx=["whoosh"]),
]


# ---------------------------------------------------------------- source frames
def read_frames(s, e, speed=1.0):
    dur = e - s
    vf = "scale=%d:%d" % (SW, SH)
    if speed != 1.0:
        vf += ",setpts=PTS/%f,minterpolate=fps=%d:mi_mode=mci:mc_mode=aobmc:vsbmc=1" % (speed, FPS)
    cmd = ["ffmpeg", "-v", "error", "-ss", "%.3f" % s, "-t", "%.3f" % dur, "-i", SRC, "-an",
           "-vf", vf, "-r", str(FPS), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, SH, SW, 3)


def frames_for(seg):
    if "slow" in seg:  # normal -> slow -> normal
        a, b, sp = seg["slow"]
        p1 = read_frames(seg["s"], a)
        p2 = read_frames(a, b, sp)
        p3 = read_frames(b, seg["e"])
        fr = np.concatenate([p1, p2, p3])
        times = list(seg["s"] + np.arange(len(p1)) / FPS) + list(a + np.arange(len(p2)) / FPS * sp) + \
            list(b + np.arange(len(p3)) / FPS)
    else:
        sp = seg.get("speed", 1.0)
        fr = read_frames(seg["s"], seg["e"], sp)
        times = list(seg["s"] + np.arange(len(fr)) / FPS * sp)
    n = len(fr)
    q = max(6, int(round(n / 6.0)) * 6)  # half-beat aligned length
    if q > n:
        fr = np.concatenate([fr, np.repeat(fr[-1:], q - n, 0)])
        times += [times[-1]] * (q - n)
    return fr[:q], times[:q]


def interp(keys, t):
    ts = [k[0] for k in keys]
    vs = [k[1] for k in keys]
    return float(np.interp(t, ts, vs))


def smooth_series(v, k=5):
    v = np.array(v, float)
    pad = np.pad(v, (k, k), mode="edge")
    ker = np.hanning(2 * k + 1)
    ker /= ker.sum()
    return np.convolve(pad, ker, mode="valid")


def clean_source(img):
    """Soften broadcaster logos / scoreboard corners of the source frame."""
    for box in [(0, 0, 80, 18), (196, 0, 256, 20)]:
        reg = img.crop(box).filter(ImageFilter.GaussianBlur(3))
        img.paste(reg, box)
    return img


# ---------------------------------------------------------------- text & emoji
_emoji_font = ImageFont.truetype(EMOJI, 109)
_cache = {}


def is_emoji(ch):
    o = ord(ch)
    return o >= 0x1F000 or 0x2600 <= o <= 0x27BF or o in (0x2B50, 0x261D, 0xFE0F)


def emoji_img(ch, size):
    key = ("e", ch, size)
    if key not in _cache:
        im = Image.new("RGBA", (160, 160), (0, 0, 0, 0))
        ImageDraw.Draw(im).text((80, 80), ch, font=_emoji_font, embedded_color=True, anchor="mm")
        bb = im.getbbox() or (0, 0, 1, 1)
        im = im.crop(bb)
        s = size / max(im.size)
        _cache[key] = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
    return _cache[key]


def text_line(line, size, fill=(255, 255, 255), stroke=(0, 0, 0)):
    font = ImageFont.truetype(FONT, size)
    sw = max(4, size // 9)
    parts, buf = [], ""
    for ch in line:
        if ch == "️":
            continue
        if is_emoji(ch):
            if buf:
                parts.append(("t", buf)); buf = ""
            parts.append(("e", ch))
        else:
            buf += ch
    if buf:
        parts.append(("t", buf))
    pieces = []
    for kind, val in parts:
        if kind == "t":
            bb = font.getbbox(val, stroke_width=sw)
            im = Image.new("RGBA", (bb[2] - bb[0] + 4, int(size * 1.35) + 2 * sw), (0, 0, 0, 0))
            ImageDraw.Draw(im).text((-bb[0] + 2, sw), val, font=font, fill=fill, stroke_width=sw,
                                    stroke_fill=stroke)
            pieces.append(im)
        else:
            pieces.append(emoji_img(val, int(size * 1.4)))
    w = sum(p.width for p in pieces) + 8 * (len(pieces) - 1)
    h = max(p.height for p in pieces)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    x = 0
    for p in pieces:
        out.alpha_composite(p, (x, (h - p.height) // 2))
        x += p.width + 8
    return out


def caption_img(lines, style):
    key = ("c", tuple(lines), style)
    if key in _cache:
        return _cache[key]
    size = {"top": 92, "big": 130, "siu": 150, "small": 60}[style]
    fill = (255, 230, 40) if style in ("big", "siu") else (255, 255, 255)
    ims = []
    for ln in lines:
        im = text_line(ln, size, fill=fill)
        if im.width > W - 80:
            s = (W - 80) / im.width
            im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
        ims.append(im)
    w = max(i.width for i in ims)
    h = sum(i.height for i in ims) - 10 * (len(ims) - 1)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    y = 0
    for i in ims:
        out.alpha_composite(i, ((w - i.width) // 2, y))
        y += i.height - 10
    # soft shadow
    sh = out.split()[3].filter(ImageFilter.GaussianBlur(10)).point(lambda a: int(a * 0.6))
    res = Image.new("RGBA", (w + 60, h + 60), (0, 0, 0, 0))
    res.paste((0, 0, 0, 255), (30, 38), sh)
    res.alpha_composite(out, (30, 30))
    _cache[key] = res
    return res


def pop_scale(t, dur):
    """overshoot pop-in, hold, quick shrink-out"""
    if t < 0 or t > dur:
        return 0.0
    if t < 0.18:
        x = t / 0.18
        return 1.18 * math.sin(x * math.pi / 2) if x < 0.8 else 1.18 - (x - 0.8) / 0.2 * 0.18
    if t < 0.28:
        return 1.0
    if t > dur - 0.12:
        return max(0.0, (dur - t) / 0.12)
    return 1.0


def paste_scaled(base, im, cx, cy, scale, rot=0.0):
    if scale <= 0.01:
        return
    w, h = int(im.width * scale), int(im.height * scale)
    if w < 2 or h < 2:
        return
    s = im.resize((w, h), Image.BILINEAR)
    if rot:
        s = s.rotate(rot, resample=Image.BICUBIC, expand=True)
    base.alpha_composite(s, (int(cx - s.width / 2), int(cy - s.height / 2)))


# ---------------------------------------------------------------- grade
yy, xx = np.mgrid[0:H, 0:W]
VIG = 1 - 0.38 * (((xx - W / 2) / (W * 0.75)) ** 2 + ((yy - H / 2) / (H * 0.62)) ** 2)
VIG = np.clip(VIG, 0.55, 1)[..., None].astype(np.float32)


def grade(img):
    img = img.filter(ImageFilter.UnsharpMask(radius=5, percent=110, threshold=1))
    img = ImageEnhance.Contrast(img).enhance(1.12)
    img = ImageEnhance.Color(img).enhance(1.22)
    a = np.asarray(img).astype(np.float32) * VIG
    return a


# ---------------------------------------------------------------- render
def main():
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                            "-s", "%dx%d" % (W, H), "-r", str(FPS), "-i", "-", "-c:v", "libx264",
                            "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p",
                            os.path.join(OUT, "video_silent.mp4")], stdin=subprocess.PIPE)
    timeline, gframe = [], 0
    rng = np.random.default_rng(7)
    for si, seg in enumerate(SEGS):
        fr, times = frames_for(seg)
        n = len(fr)
        xs = smooth_series([interp(seg["x"], t) for t in times], 4)
        z0, z1 = seg["zoom"]
        start_sec = gframe / FPS
        timeline.append(dict(name=seg["name"], start=start_sec, frames=n, sfx=seg.get("sfx", []),
                             slow=("speed" in seg and seg["speed"] < 1) or "slow" in seg))
        print("%-13s out %6.2fs  len %5.2fs" % (seg["name"], start_sec, n / FPS), flush=True)
        for i in range(n):
            t = i / FPS
            p = i / max(1, n - 1)
            ease = p * p * (3 - 2 * p)
            zoom = z0 + (z1 - z0) * ease
            # beat punch on the first frames of each segment
            zoom *= 1 + 0.06 * math.exp(-i / 3.0)
            ch = SH / zoom
            cw = ch * 9 / 16
            cx = min(max(xs[i] * SW, cw / 2), SW - cw / 2)
            cy = SH / 2
            if seg["name"] in ("lying", "smile_ground"):
                cy = SH * 0.55
            cy = min(max(cy, ch / 2), SH - ch / 2)
            shake = 0.0
            if seg["name"] in ("goal_run",) or (seg["name"] == "siu" and 2.5 < t < 2.9):
                shake = 2.2 * math.exp(-t * 2.5) if seg["name"] == "goal_run" else 1.2
            cx += rng.normal(0, shake) * 0.6
            cy += rng.normal(0, shake) * 0.6
            cx = min(max(cx, cw / 2), SW - cw / 2)
            cy = min(max(cy, ch / 2), SH - ch / 2)
            src = clean_source(Image.fromarray(fr[i]))
            box = (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)
            img = src.resize((W // 2, H // 2), Image.BICUBIC, box=box).resize((W, H), Image.LANCZOS)
            a = grade(img)
            # flash on segment start
            if seg.get("flash") and i < 5:
                a = a + (255 - a) * (1 - i / 5) * 0.85
            # dip to black between segments (first/last frame tiny dip)
            if seg.get("fade_out") and i > n - 20:
                a *= (n - i) / 20
            if si == 0 and i < 6:
                a *= i / 6
            frame = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA")
            # captions
            for (ct, cd, lines, style) in seg.get("caps", []):
                lt = t - ct
                sc = pop_scale(lt, cd)
                if sc <= 0:
                    continue
                im = caption_img(lines, style)
                if style == "top":
                    cyy = int(H * 0.235)
                elif style == "small":
                    cyy = int(H * 0.60)
                elif style == "siu":
                    sc *= 0.75 + 0.35 * min(1, lt / 1.6)
                    cyy = int(H * 0.21)
                else:
                    cyy = int(H * 0.25)
                rot = math.sin(lt * 9) * 1.5 if style in ("big", "siu") else 0
                paste_scaled(frame, im, W // 2, cyy, sc, rot)
            for (st, sd, emo, ex, ey, size) in seg.get("stickers", []):
                lt = t - st
                sc = pop_scale(lt, sd)
                if sc <= 0:
                    continue
                bob = math.sin(lt * 6) * 14
                rot = math.sin(lt * 4) * 10
                paste_scaled(frame, emoji_img(emo, size), ex * W, ey * H + bob, sc, rot)
            enc.stdin.write(frame.convert("RGB").tobytes())
            gframe += 1
    enc.stdin.close()
    enc.wait()
    total = gframe / FPS
    json.dump(dict(total=total, fps=FPS, beat_frames=BEAT, segments=timeline),
              open(os.path.join(OUT, "timeline.json"), "w"), indent=1)
    print("total %.2fs" % total)


if __name__ == "__main__":
    main()
