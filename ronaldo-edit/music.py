#!/usr/bin/env python3
"""Original phonk-style beat + meme SFX, synthesized from scratch (no samples, no copyright).

usage: python3 music.py OUT_DIR   (reads OUT_DIR/timeline.json, writes OUT_DIR/audio.wav)
"""
import json, os, sys
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

OUT = sys.argv[1]
TL = json.load(open(os.path.join(OUT, "timeline.json")))
SR = 44100
TOTAL = TL["total"]
N = int(TOTAL * SR) + SR
BEAT = TL["beat_frames"] / TL["fps"]  # 0.48 s
STEP = BEAT / 4
rng = np.random.default_rng(3)
seg = {s["name"]: s for s in TL["segments"]}


def t2i(t):
    return int(round(t * SR))


def lp(x, f, order=4):
    return sosfilt(butter(order, f, "low", fs=SR, output="sos"), x)


def hp(x, f, order=4):
    return sosfilt(butter(order, f, "high", fs=SR, output="sos"), x)


def bp(x, lo, hi, order=3):
    return sosfilt(butter(order, [lo, hi], "band", fs=SR, output="sos"), x)


def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR
    e = np.exp(-t / d)
    na = max(1, int(a * SR))
    e[:na] *= np.linspace(0, 1, na)
    return e


def add(buf, x, t, g=1.0):
    i = t2i(t)
    if i < 0:
        x = x[-i:]; i = 0
    j = min(len(buf), i + len(x))
    if j > i:
        buf[i:j] += x[: j - i] * g


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


# ------------------------------------------------------------ instruments
def kick():
    n = int(0.45 * SR); t = np.arange(n) / SR
    f = 45 + 140 * np.exp(-t / 0.03)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * env(n, 0.001, 0.18)
    return np.tanh(x * 2.5) * 0.9


def clap():
    n = int(0.3 * SR)
    x = rng.normal(0, 1, n)
    e = np.zeros(n)
    for k, o in enumerate([0, 0.011, 0.022]):
        i = int(o * SR)
        e[i:] += env(n - i, 0.0005, 0.012 if k < 2 else 0.12)
    return bp(x * e, 900, 5000) * 1.6


def hat(open_=False):
    n = int((0.25 if open_ else 0.06) * SR)
    x = hp(rng.normal(0, 1, n), 7000) * env(n, 0.0005, 0.08 if open_ else 0.018)
    return x * 0.5


def cowbell(note, length=0.22):
    n = int(length * SR); t = np.arange(n) / SR
    f = midi(note)
    x = np.sign(np.sin(2 * np.pi * f * t)) * 0.5 + np.sign(np.sin(2 * np.pi * f * 1.4983 * t)) * 0.5
    x = bp(x, 500, 4200) * env(n, 0.001, 0.09)
    return x * 0.55


def bass808(note, length, glide_from=None):
    n = int(length * SR); t = np.arange(n) / SR
    f = np.full(n, midi(note))
    if glide_from is not None:
        g = np.exp(-t / 0.05)
        f = midi(note) + (midi(glide_from) - midi(note)) * g
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * env(n, 0.003, length * 0.8)
    rel = int(0.02 * SR)
    x[-rel:] *= np.linspace(1, 0, rel)
    return np.tanh(x * 3.0) * 0.55


def pad(note, length):
    n = int(length * SR); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * midi(note + iv) * t * (1 + d)) for iv in (0, 3, 7) for d in (-0.003, 0.003))
    a = np.minimum(1, t / 0.4) * np.minimum(1, (length - t) / 0.4)
    return lp(x, 1800) * a * 0.05


# ------------------------------------------------------------ arrangement
drums, bass, bells, pads = (np.zeros(N) for _ in range(4))
K, C = kick(), clap()
MEL = [73, None, 73, None, 76, None, 73, None, 71, None, 73, None, 68, None, None, 68,
       73, None, 73, None, 76, None, 78, None, 76, None, 73, None, 71, None, 68, None]
BASS = [(0, 37, 6, None), (6, 37, 4, 49), (10, 40, 6, None)]
CHORDS = [61, 61, 64, 59]
drop = seg["drib1"]["start"]
nbars = int(TOTAL / (16 * STEP)) + 2
for b in range(nbars):
    t0 = b * 16 * STEP
    for s in range(16):
        t = t0 + s * STEP
        m = MEL[(b % 2) * 16 + s]
        if m is not None:
            add(bells, cowbell(m), t)
        if t < drop - 0.01:
            continue
        if s in (0, 10) or (b % 2 == 1 and s == 14):
            add(drums, K, t)
        if s in (4, 12):
            add(drums, C, t, 0.9)
        if s % 2 == 0:
            add(drums, hat(s == 6), t, 0.8 if s % 4 == 0 else 0.55)
        if b % 4 == 3 and s >= 12:
            add(drums, hat(), t + STEP / 2, 0.4)  # hat roll
    for (s, nn, ln, gl) in BASS:
        if t0 + s * STEP >= drop - 0.01:
            note = nn + (3 if b % 4 == 2 else 0) - (2 if b % 4 == 3 else 0)
            add(bass, bass808(note, ln * STEP, gl), t0 + s * STEP)
    add(pads, pad(CHORDS[b % 4] - 12, 16 * STEP), t0)

# ------------------------------------------------------------ automation
tt = np.arange(N) / SR
mute = np.ones(N)          # drums+bass on/off
muffle = np.zeros(N)       # 1 = low-passed (slow-mo / intro feel)


def ramp_mask(mask, a, b, val, fade=0.05):
    i, j = t2i(a), t2i(b)
    f = max(1, t2i(fade))
    seg_ = np.full(j - i, float(val))
    mask[i:j] = seg_
    # soften edges
    lo = max(0, i - f)
    mask[lo:i] = np.linspace(mask[lo], val, i - lo) if i > lo else mask[lo:i]


for s in TL["segments"]:
    if s["name"].endswith("_slow"):
        ramp_mask(muffle, s["start"], s["start"] + s["frames"] / TL["fps"], 1.0)
ramp_mask(muffle, 0, drop, 1.0)
gw = seg["goal_wide"]
gw_end = gw["start"] + gw["frames"] / TL["fps"]
ramp_mask(mute, gw_end - 2 * BEAT, gw_end, 0.0, 0.02)       # breath before the goal
endseg = seg["end"]
fade_start = endseg["start"]
k = (tt >= fade_start)
mute[k] *= np.clip(1 - (tt[k] - fade_start) / (TOTAL - fade_start), 0, 1)

beat_full = drums * mute + bass * mute + bells + pads
beat_muf = lp(beat_full, 500)
music = beat_full * (1 - muffle) + beat_muf * muffle * 1.3
master_fade = np.clip((TOTAL - tt) / 1.2, 0, 1)
music *= master_fade
# tape-stop flavour: bells also fade at the very end
music *= 0.55

# ------------------------------------------------------------ SFX
sfx = np.zeros(N)


def whoosh(t):
    n = int(0.45 * SR); x = rng.normal(0, 1, n)
    tt_ = np.linspace(0, 1, n)
    out = np.zeros(n)
    for c in range(8):  # sweeping band, piecewise
        a, b = c * n // 8, (c + 1) * n // 8
        f = 400 + 3500 * (c / 7)
        out[a:b] = bp(x, f * 0.7, f * 1.3)[a:b]
    e = np.sin(np.pi * tt_) ** 2
    add(sfx, out * e * 0.45, t - 0.22)


def boom(t):
    n = int(1.2 * SR); t_ = np.arange(n) / SR
    f = 30 + 70 * np.exp(-t_ / 0.08)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.45)
    x = np.tanh(x * 4) * 0.8 + lp(rng.normal(0, 1, n), 300) * env(n, 0.001, 0.05) * 0.6
    add(sfx, x, t)


def scratch(t):
    n = int(0.42 * SR); t_ = np.arange(n) / SR
    rate = 1 + 0.9 * np.sin(2 * np.pi * 5.5 * t_)
    src = bp(rng.normal(0, 1, n * 2), 300, 3000)
    idx = np.clip(np.cumsum(rate).astype(int), 0, len(src) - 1)
    x = src[idx] * np.abs(np.sin(2 * np.pi * 5.5 * t_)) * env(n, 0.002, 0.3)
    add(sfx, x * 0.6, t)


def riser(t_end, dur):
    n = int(dur * SR); t_ = np.linspace(0, 1, n)
    x = rng.normal(0, 1, n)
    out = np.zeros(n)
    for c in range(12):
        a, b = c * n // 12, (c + 1) * n // 12
        f = 300 * 2 ** (c / 2.4)
        out[a:b] = bp(x, f * 0.8, min(f * 1.25, 18000))[a:b]
    tone = np.sin(2 * np.pi * np.cumsum(200 * 2 ** (3 * t_)) / SR) * 0.15
    add(sfx, (out * 0.35 + tone) * t_ ** 2, t_end - dur)


def impact(t):
    boom(t)
    n = int(1.6 * SR)
    x = lp(rng.normal(0, 1, n), 2500) * env(n, 0.001, 0.5) * 0.5
    add(sfx, x, t)


def crowd(t, dur=5.5):
    n = int(dur * SR); t_ = np.arange(n) / SR
    x = bp(rng.normal(0, 1, n), 250, 2600)
    wob = 1 + 0.15 * np.sin(2 * np.pi * 0.7 * t_)
    e = np.minimum(1, t_ / 0.15) * np.exp(-np.maximum(0, t_ - 1.5) / 2.0)
    add(sfx, x * e * wob * 0.32, t)


for s in TL["segments"]:
    st = s["start"]
    dur = s["frames"] / TL["fps"]
    for f in s["sfx"]:
        if f == "whoosh":
            whoosh(st)
        elif f == "scratch":
            scratch(st)
        elif f.startswith("boom@"):
            boom(st + float(f[5:]))
        elif f == "riser":
            riser(st + dur, min(dur, 2.4))
        elif f == "impact":
            impact(st)
        elif f == "crowd":
            crowd(st)
crowd(seg["siu"]["start"] + 2.4, 4.0)

mix = music + sfx * 0.8
mix = mix[: int(TOTAL * SR)]
mix = np.tanh(mix * 1.1) * 0.9
st = np.stack([mix, mix], 1)
# light stereo widening on bells via tiny delay
d = int(0.012 * SR)
st[d:, 1] = 0.85 * st[d:, 1] + 0.15 * mix[:-d]
wavfile.write(os.path.join(OUT, "audio.wav"), SR, (st * 32767 * 0.95).astype(np.int16))
print("audio %.2fs written" % (len(mix) / SR))
