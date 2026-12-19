"""Synthesised sound design for Lathen (no samples): drone bed, maglev hum/whine and air rush (no wheel noise),
diesel work car, birds and wind over the Emsland fields, control-room tone, radio beeps, hits, silence at the impact.
Reads out/lathen/timeline.json, writes out/lathen/sfx.wav (48 kHz stereo). With a voice file: ducked mix -> mix.wav.
usage: python3 scripts/la_sound.py [voice.wav]"""
import json, sys, numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 48000
TL = json.load(open("out/lathen/timeline.json"))
N = int((TL["total"] + 0.5) * SR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(11)

def lp(x, f, o=4): return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)
def hp(x, f, o=4): return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)
def bp(x, a, b, o=3): return sosfilt(butter(o, [a, b], "band", fs=SR, output="sos"), x)
def env(n, a, r):
    e = np.ones(n); ai = min(n, int(a * SR)); ri = min(n, int(r * SR))
    if ai: e[:ai] = np.linspace(0, 1, ai)
    if ri: e[-ri:] *= np.linspace(1, 0, ri)
    return e
def add(t0, x, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N or i < 0: return
    x = x[: N - i]
    L[i:i + len(x)] += x * gain * (1 - max(0, pan)); R[i:i + len(x)] += x * gain * (1 + min(0, pan))
def addst(t0, l, r, gain=1.0):
    i = int(t0 * SR)
    if i >= N: return
    n = min(len(l), N - i); L[i:i + n] += l[:n] * gain; R[i:i + n] += r[:n] * gain
def tvec(d): return np.arange(int(d * SR)) / SR
def db(x): return 10 ** (x / 20)

segs = TL["segs"]; cues = TL["cues"]
seg = {s["scene"]: s for s in segs}
dur = lambda s: s["end"] - s["start"]

# ---------------------------------------------------------------- drone bed
inten = {"hook": 0.8, "title": 0.5, "track": 0.35, "map": 0.35, "explain": 0.35, "morning": 0.4, "control": 0.55, "lock": 0.75,
         "approach": 0.95, "impact": 1.0, "rescue": 0.5, "layers": 0.45, "verdict": 0.5, "legacy": 0.4, "end": 0.35}
lvl = np.zeros(N)
for s in segs: lvl[int(s["start"] * SR):int(s["end"] * SR)] = inten[s["scene"]]
lvl = lp(lvl, 0.6, 2)
t = np.arange(N) / SR
drone = 0.5 * np.sin(2 * np.pi * 43.65 * t) + 0.32 * np.sin(2 * np.pi * 65.4 * t + 0.4 * np.sin(2 * np.pi * 0.06 * t)) + 0.18 * np.sin(2 * np.pi * 87.3 * 1.004 * t)
air = lp(hp(rng.standard_normal(N), 160), 800) * 0.22
pad = (drone + air) * lvl * (0.8 + 0.2 * np.sin(2 * np.pi * 0.05 * t))
L += pad * db(-17); R += np.roll(pad, 260) * db(-17)
for sc, f in (("lock", 233.1), ("approach", 246.9)):
    s = seg[sc]; tt = tvec(dur(s))
    tone = (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 1.5 * tt + 0.3)) * (np.linspace(0.2, 1, len(tt)) ** 2) * env(len(tt), 1.5, 0.6)
    tone *= 1 + 0.15 * np.sin(2 * np.pi * 5.2 * tt)
    add(s["start"], lp(tone, 1800), db(-34), 0.2)

def thump():
    tt = tvec(0.35); return np.sin(2 * np.pi * (55 - 25 * tt) * tt) * np.exp(-tt * 14)
for sc, a, bpm in (("lock", 0.5, 64), ("approach", 0.0, 76)):
    s = seg[sc]; tt = s["start"] + dur(s) * a
    while tt < s["end"] - 0.2: add(tt, thump(), db(-12)); add(tt + 0.24, thump(), db(-17)); tt += 60 / bpm

# ---------------------------------------------------------------- outdoor ambience: wind + birds (morning fields)
def wind(d):
    n = int(d * SR); w = lp(hp(rng.standard_normal(n), 120), 900); m = 0.6 + 0.4 * lp(rng.standard_normal(n), 0.3, 2) * 8
    return w * np.clip(m, 0.2, 1.4)
def birds(t0, d, g):
    c = t0 + rng.uniform(0.3, 1.2)
    while c < t0 + d - 0.5:
        for k in range(rng.integers(2, 5)):
            dd = rng.uniform(0.05, 0.12); tt = tvec(dd); f0 = rng.uniform(3200, 5200); f1 = f0 * rng.uniform(0.7, 1.4)
            ph = 2 * np.pi * np.cumsum(np.linspace(f0, f1, len(tt))) / SR
            add(c + k * rng.uniform(0.09, 0.16), np.sin(ph) * np.sin(np.pi * tt / dd) ** 2, g * rng.uniform(0.5, 1), rng.uniform(-0.7, 0.7))
        c += rng.uniform(0.9, 2.6)
for sc, gw, gb in (("title", -26, -36), ("track", -26, -38), ("morning", -24, -33), ("legacy", -27, -40)):
    s = seg[sc]; d = dur(s); w = wind(d) * env(int(d * SR), 1.0, 1.0)
    addst(s["start"], w, np.roll(w, 700), db(gw)); birds(s["start"], d, db(gb))

# ---------------------------------------------------------------- maglev: hum + motor whine + air rush (approach/pass)
def maglev(d, f0, f1, g_curve):
    n = int(d * SR); tt = np.arange(n) / SR
    fr = np.linspace(f0, f1, n); ph = 2 * np.pi * np.cumsum(fr) / SR
    whine = np.sin(ph) + 0.45 * np.sin(2 * ph + 0.3) + 0.2 * np.sin(3.01 * ph)
    hum = 0.6 * np.sin(2 * np.pi * 100 * tt) + 0.3 * np.sin(2 * np.pi * 200 * tt)
    rush = lp(hp(rng.standard_normal(n), 300), 3500) * 1.4
    return (whine * 0.35 + hum * 0.25 + rush) * g_curve
# hook glide: a pass-by in the mist (peak at the middle of the first shot)
s0 = seg["hook"]; d = cues["hookCut"] - s0["start"]; n = int(d * SR); x = np.linspace(-1, 1, n)
pass_g = np.exp(-(x * 2.2) ** 2) * 0.9 + 0.1
m = maglev(d, 420, 300, pass_g)
pan = np.clip(x * 0.9, -0.9, 0.9)
addst(s0["start"], m * (1 - np.maximum(0, pan)), m * (1 + np.minimum(0, pan)), db(-10))
# hook obstacle: rising approach into the white flash
d = cues["hookHit"] - cues["hookCut"]; add(cues["hookCut"], maglev(d, 300, 520, np.linspace(0.1, 1, int(d * SR)) ** 2.2), db(-7))
s = seg["title"]; add(s["start"], maglev(dur(s), 360, 380, env(int(dur(s) * SR), 2, 2) * 0.35), db(-24))
s = seg["track"]; add(s["start"], maglev(dur(s), 380, 420, env(int(dur(s) * SR), 1.5, 2) * 0.6), db(-18))
s = seg["approach"]; add(s["start"], maglev(dur(s), 240, 470, np.linspace(0.3, 1, int(dur(s) * SR)) ** 1.5 * env(int(dur(s) * SR), 0.5, 0.3)), db(-12))
s = seg["impact"]; d = cues["impactHit"] - s["start"]; add(s["start"], maglev(d, 470, 480, np.linspace(0.5, 1, int(d * SR))), db(-8))

# ---------------------------------------------------------------- diesel work car
def diesel(d, g):
    n = int(d * SR); tt = np.arange(n) / SR; fire = 22 + 1.5 * np.sin(2 * np.pi * 0.2 * tt)
    ph = 2 * np.pi * np.cumsum(fire) / SR
    pulses = (np.maximum(0, np.sin(ph)) ** 6)
    body = lp(pulses * rng.standard_normal(n) * 0.6 + pulses, 400) + 0.3 * np.sin(ph * 2)
    return body * env(n, 1, 1) * g
s = seg["morning"]; x = diesel(dur(s), 1); addst(s["start"], x, np.roll(x, 300), db(-14))
s = seg["approach"]; x = diesel(dur(s), 1); add(s["start"] + dur(s) * 0.55, x[: int(dur(s) * 0.45 * SR)], db(-30), 0.2)

# ---------------------------------------------------------------- control room: room tone, fans, keys, radio
def click(): return bp(rng.standard_normal(int(0.03 * SR)), 1500, 7000) * np.exp(-tvec(0.03) * 160)
def beep(f, dd=0.12): tt = tvec(dd); return np.sin(2 * np.pi * f * tt) * env(len(tt), 0.004, 0.03)
for sc in ("control", "lock"):
    s = seg[sc]; d = dur(s); room = lp(hp(rng.standard_normal(int(d * SR)), 80), 600) + 0.25 * np.sin(2 * np.pi * 120 * tvec(d))
    add(s["start"], room * env(int(d * SR), 0.6, 0.6), db(-34 if sc == "control" else -40))
s = seg["control"]; c = s["start"] + 0.8
while c < s["end"] - 0.5:
    for k in range(rng.integers(3, 8)): add(c + k * rng.uniform(0.07, 0.14), click(), db(-30), 0.3)
    c += rng.uniform(1.2, 3.0)
s = seg["lock"]; d = dur(s)
for k in range(5):  # two radio systems: two differently pitched squelch beeps
    tA = s["start"] + d * (0.45 + 0.04 * k); add(tA, beep(1250 if k % 2 else 1700, 0.09), db(-22), -0.4 if k % 2 else 0.4)
    st = bp(rng.standard_normal(int(0.25 * SR)), 500, 3500) * env(int(0.25 * SR), 0.01, 0.1); add(tA + 0.1, st, db(-32), 0.1)
add(cues["release"], beep(988, 0.12), db(-12)); add(cues["release"] + 0.14, beep(1319, 0.22), db(-12))

# ---------------------------------------------------------------- explain: magnetic hum + UI ticks
s = seg["explain"]; d = dur(s); tt = tvec(d)
hum = (np.sin(2 * np.pi * 100 * tt) + 0.5 * np.sin(2 * np.pi * 300 * tt)) * np.clip((tt / d - 0.35) * 5, 0, 1) * env(len(tt), 0.5, 0.8)
add(s["start"], hum, db(-36))
for k in (0.15, 0.35, 0.45, 0.58, 0.8): add(s["start"] + d * k, beep(1568, 0.05), db(-30))
for sc in ("map", "rescue", "layers", "verdict"):
    s = seg[sc]; d = dur(s)
    for k in (0.1, 0.35, 0.6): add(s["start"] + d * k, beep(1318, 0.04), db(-34), rng.uniform(-0.3, 0.3))

# ---------------------------------------------------------------- hits, whooshes, transitions
def boom(d=2.5):
    tt = tvec(d); x = np.sin(2 * np.pi * (48 - 18 * tt / d) * tt) * np.exp(-tt * 2.2)
    return x + lp(rng.standard_normal(len(tt)), 300) * np.exp(-tt * 6) * 0.6
def whoosh(d=1.0):
    n = int(d * SR); x = rng.standard_normal(n); out = np.zeros(n); sn = 64
    for i in range(0, n, n // sn):
        f = 300 + 3500 * (i / n); out[i:i + n // sn] = bp(x[i:i + n // sn], f * 0.7, f * 1.3, 2)
    return out * np.sin(np.pi * np.linspace(0, 1, n)) ** 2
add(cues["hookHit"] - 1.0, whoosh(1.0), db(-8))
add(cues["hookHit"], boom(3.0), db(-1))
for s in segs:
    if s["chapter"]: add(s["start"] + 0.55, boom(2.0), db(-14))
for a, b in zip(segs, segs[1:]):
    if a["scene"] in ("hook", "impact") or b["scene"] == "impact": continue
    add(b["start"] - 0.5, whoosh(0.9), db(-22), rng.uniform(-0.4, 0.4))
s = seg["end"]; tt = tvec(5.0); bell = (np.sin(2 * np.pi * 196 * tt) + 0.4 * np.sin(2 * np.pi * 392.7 * tt) + 0.2 * np.sin(2 * np.pi * 587 * tt)) * np.exp(-tt * 0.9)
add(s["start"] + 0.8, bell, db(-20))

# ---------------------------------------------------------------- silence after the hook flash and at the impact
def mute(a, b, fade=0.02):
    i, j = int(a * SR), int(b * SR); f = int(fade * SR)
    for ch in (L, R):
        ch[i:i + f] *= np.linspace(1, 0, f); ch[i + f:j] = 0
imp = seg["impact"]
mute(cues["impactHit"], imp["end"] - 0.3)
add(cues["impactHit"] + 0.5, np.sin(2 * np.pi * 3150 * tvec(2.5)) * np.exp(-tvec(2.5) * 1.4), db(-44))
fo = int(3 * SR); L[-fo:] *= np.linspace(1, 0, fo); R[-fo:] *= np.linspace(1, 0, fo)

mix = np.stack([L, R], 1); mix /= max(1e-9, np.abs(mix).max()) / 0.7
wavfile.write("out/lathen/sfx.wav", SR, (mix * 32767).astype(np.int16))
print("sfx.wav", round(N / SR, 1), "s")

if len(sys.argv) > 1:
    vsr, v = wavfile.read(sys.argv[1]); v = v.astype(np.float64) / 32768
    if v.ndim > 1: v = v.mean(1)
    LEAD = TL["lead"]; GAPS = [(g["after"], g["add"]) for g in TL["gaps"]]
    out = np.zeros(N); src = 0.0; vt = LEAD
    cuts = [g[0] for g in GAPS] + [len(v) / SR]
    for i, c in enumerate(cuts):
        a, b = int(src * SR), int(c * SR); chunk = v[a:b]; j = int(vt * SR)
        out[j:j + len(chunk)] += chunk[: max(0, N - j)]
        vt += (c - src) + (GAPS[i][1] if i < len(GAPS) else 0); src = c
    e = np.sqrt(lp(out ** 2, 8, 2).clip(0)); e /= e.max() + 1e-9
    duck = lp(1 - 0.72 * np.clip(e * 3, 0, 1), 3, 2)
    bed = np.stack([L, R], 1); bed /= np.abs(bed).max() + 1e-9
    vr = np.sqrt(np.mean(out[out != 0] ** 2)); br = np.sqrt(np.mean(bed ** 2))
    bed *= (vr / br) * db(-3)
    mixv = bed * duck[:, None] + out[:, None]
    mixv /= np.abs(mixv).max() / 0.9
    wavfile.write("out/lathen/mix.wav", SR, (mixv * 32767).astype(np.int16))
    print("mix.wav written")
