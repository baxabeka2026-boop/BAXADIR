"""Synthesised sound design for Eschede 1998 (no samples): drone bed, ICE rush (wheel roar, traction whine, air),
the tyre snapping and scraping, cabin rattle, switch clanks, pier impact + bridge collapse, silence after the impact,
sirens/rotor for the rescue, a pulsing investigation bed for the detective chapter, evening wind + birds, bell.
Reads out/eschede/timeline.json, writes out/eschede/sfx.wav (48 kHz stereo). With a voice wav: ducked mix -> mix.wav.
usage: python3 scripts/es_sound.py [voice.wav]"""
import json, sys, numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 48000
TL = json.load(open("out/eschede/timeline.json"))
N = int((TL["total"] + 0.5) * SR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(1998)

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

segs = TL["segs"]; C = TL["cues"]
seg = {s["scene"]: s for s in segs}
dur = lambda s: s["end"] - s["start"]

# ---------------------------------------------------------------- drone bed
inten = {"hook": 0.8, "title": 0.45, "ice": 0.35, "map": 0.35, "wheel": 0.4, "fatigue": 0.5, "morning": 0.4, "break": 0.75,
         "cabin": 0.8, "switches": 0.85, "bridge": 1.0, "impact": 1.0, "powercar": 0.6, "rescue": 0.5, "cause": 0.55,
         "clue1": 0.5, "clue2": 0.5, "clue3": 0.55, "clue4": 0.6, "clue5": 0.65, "chain": 0.75, "verdict": 0.55,
         "legacy": 0.35, "end": 0.3}
lvl = np.zeros(N)
for s in segs: lvl[int(s["start"] * SR):int(s["end"] * SR)] = inten[s["scene"]]
lvl = lp(lvl, 0.6, 2)
t = np.arange(N) / SR
drone = 0.5 * np.sin(2 * np.pi * 41.2 * t) + 0.32 * np.sin(2 * np.pi * 61.7 * t + 0.4 * np.sin(2 * np.pi * 0.05 * t)) + 0.18 * np.sin(2 * np.pi * 82.4 * 1.004 * t)
air = lp(hp(rng.standard_normal(N), 160), 800) * 0.22
pad = (drone + air) * lvl * (0.8 + 0.2 * np.sin(2 * np.pi * 0.05 * t))
L += pad * db(-17); R += np.roll(pad, 260) * db(-17)

def thump():
    tt = tvec(0.35); return np.sin(2 * np.pi * (55 - 25 * tt) * tt) * np.exp(-tt * 14)
def heartbeat(a, b, bpm, g):
    tt = a
    while tt < b - 0.2: add(tt, thump(), g); add(tt + 0.24, thump(), g * 0.55); tt += 60 / bpm
s = seg["cabin"]; heartbeat(s["start"] + dur(s) * 0.4, s["end"], 66, db(-14))
s = seg["switches"]; heartbeat(s["start"], s["end"], 72, db(-14))
s = seg["bridge"]; heartbeat(s["start"], C["pier"] - 0.3, 84, db(-11))
# rising tension tone into the pier
for sc, f in (("switches", 233.1), ("bridge", 246.9)):
    s = seg[sc]; e = C["pier"] if sc == "bridge" else s["end"]; tt = tvec(e - s["start"])
    tone = (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 1.5 * tt + 0.3)) * (np.linspace(0.2, 1, len(tt)) ** 2) * env(len(tt), 1.5, 0.05)
    tone *= 1 + 0.15 * np.sin(2 * np.pi * 5.2 * tt)
    add(s["start"], lp(tone, 1800), db(-33), 0.2)

# ---------------------------------------------------------------- nature: wind + birds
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
for sc, gw, gb in (("title", -25, -34), ("ice", -28, -38), ("morning", -26, -34), ("powercar", -26, None), ("rescue", -27, None), ("legacy", -25, -36)):
    s = seg[sc]; d = dur(s); w = wind(d) * env(int(d * SR), 1.0, 1.0)
    addst(s["start"], w, np.roll(w, 700), db(gw))
    if gb: birds(s["start"], d, db(gb))

# ---------------------------------------------------------------- ICE: wheel roar + traction whine + air rush
def ice(d, f0, f1, g_curve, joints=True):
    n = int(d * SR); tt = np.arange(n) / SR
    fr = np.linspace(f0, f1, n); ph = 2 * np.pi * np.cumsum(fr) / SR
    whine = np.sin(ph) + 0.4 * np.sin(2 * ph + 0.3) + 0.15 * np.sin(3.01 * ph)
    roar = lp(rng.standard_normal(n), 380) * 2.2
    rush = lp(hp(rng.standard_normal(n), 400), 4200) * 1.2
    x = whine * 0.18 + roar + rush
    if joints:  # wheelset pairs over welds/switch frogs: soft double clicks
        k = np.zeros(n); per = 0.55
        for c0 in np.arange(0.1, d, per):
            for o in (0, 0.07):
                i = int((c0 + o) * SR)
                if i < n - 2000: k[i:i + 2000] += np.exp(-np.arange(2000) / 180)
        x += lp(k * rng.standard_normal(n), 2500) * 1.8
    return x * g_curve
def passby(t0, d, peak, gain, f=(520, 380)):
    n = int(d * SR); x = np.linspace(-1, 1, n) - (peak * 2 - 1)
    g = np.exp(-(x * 2.6) ** 2) * 0.9 + 0.1; m = ice(d, f[0], f[1], g)
    pan = np.clip(x * 0.9, -0.9, 0.9); addst(t0, m * (1 - np.maximum(0, pan)), m * (1 + np.minimum(0, pan)), gain)
# hook: low rush along the track, then the bridge rising to the flash
s0 = seg["hook"]; passby(s0["start"], C["hookCut"], 0.55, db(-8))
d = C["hookHit"] - C["hookCut"]; add(C["hookCut"], ice(d, 380, 560, np.linspace(0.15, 1, int(d * SR)) ** 2.2), db(-6))
s = seg["title"]; add(s["start"], ice(dur(s), 420, 420, env(int(dur(s) * SR), 2, 2) * 0.3), db(-26))
s = seg["ice"]; passby(s["start"], dur(s) * 0.55, 0.5, db(-12)); add(s["start"] + dur(s) * 0.55, ice(dur(s) * 0.45, 450, 460, env(int(dur(s) * 0.45 * SR), 0.4, 1.0) * 0.6), db(-15))
s = seg["morning"]; add(s["start"], ice(dur(s), 440, 450, env(int(dur(s) * SR), 1.0, 0.3) * 0.7), db(-14))

# ---------------------------------------------------------------- break: wheel cam, the snap, scraping, sparks
s = seg["break"]; d = C["cabinCut"] - s["start"]
add(s["start"], ice(d, 450, 450, env(int(d * SR), 0.2, 0.1)), db(-9))
def bang(d=1.6, f=(820, 1370, 2150)):
    tt = tvec(d); x = sum(np.sin(2 * np.pi * fi * tt) * np.exp(-tt * (3 + i * 2)) for i, fi in enumerate(f))
    return x * 0.4 + bp(rng.standard_normal(len(tt)), 300, 6000) * np.exp(-tt * 22) * 1.5
def scrape(d, g_curve):
    n = int(d * SR); x = bp(rng.standard_normal(n), 1800, 7000) * (0.6 + 0.4 * np.abs(lp(rng.standard_normal(n), 30, 2)) * 20)
    sq = np.sin(2 * np.pi * np.cumsum(2600 + 300 * np.sin(2 * np.pi * 0.7 * np.arange(n) / SR)) / SR) * 0.25
    return (x + sq) * g_curve
add(C["breakSnap"], bang(), db(-2), 0.1)
add(C["breakSnap"], lp(rng.standard_normal(int(0.6 * SR)), 200) * np.exp(-tvec(0.6) * 8), db(-4))
d2 = C["cabinCut"] - C["breakSnap"]; add(C["breakSnap"] + 0.05, scrape(d2, env(int(d2 * SR), 0.05, 0.3)), db(-14), -0.2)
# cabin: interior hum, periodic knocks of the loose tyre under the floor, cups rattling
s = seg["cabin"]; a = C["cabinCut"]; d = C["cabinOut"] - a
hum = lp(rng.standard_normal(int(d * SR)), 220) * 1.5 + 0.3 * np.sin(2 * np.pi * 96 * tvec(d))
add(a, hum * env(int(d * SR), 0.1, 0.3), db(-16))
c = a + 0.3
while c < C["cabinOut"] - 0.3:
    add(c, thump() * 1.4 + bp(rng.standard_normal(int(0.35 * SR)), 300, 1800) * np.exp(-tvec(0.35) * 18) * 0.6, db(-13), 0.2); c += rng.uniform(0.45, 0.8)
c = a + 0.1
while c < C["cabinOut"] - 0.3:
    add(c, bp(rng.standard_normal(int(0.04 * SR)), 2500, 8000) * np.exp(-tvec(0.04) * 90), db(-30), rng.uniform(-0.5, 0.5)); c += rng.uniform(0.08, 0.3)
# back outside: rush + scraping until the switches
a = C["cabinOut"]; d = seg["cabin"]["end"] - a
add(a, ice(d, 450, 450, env(int(d * SR), 0.2, 0.6)), db(-11)); add(a, scrape(d, env(int(d * SR), 0.2, 0.6)), db(-17))

# ---------------------------------------------------------------- switches (plan view): rumble + two heavy clanks
def clank():
    tt = tvec(0.8); x = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * k) for f, k in ((310, 9), (620, 12), (1210, 18)))
    return x * 0.5 + lp(rng.standard_normal(len(tt)), 900) * np.exp(-tt * 14) * 1.2
s = seg["switches"]; d = dur(s)
add(s["start"], lp(rng.standard_normal(int(d * SR)), 300) * env(int(d * SR), 1, 1), db(-24))
for k in (0.42, 0.6): add(s["start"] + d * k, clank(), db(-8), 0.25 if k < 0.5 else -0.25)

# ---------------------------------------------------------------- bridge: approach rush into the pier, impact, collapse
s = seg["bridge"]; d = C["pier"] - s["start"]
add(s["start"], ice(d, 300, 470, np.linspace(0.35, 1, int(d * SR)) ** 1.5 * env(int(d * SR), 0.5, 0.0)), db(-9))
add(s["start"], scrape(d, np.linspace(0.3, 1, int(d * SR))), db(-16))
def boom(d=2.5, f=48):
    tt = tvec(d); x = np.sin(2 * np.pi * (f - 18 * tt / d) * tt) * np.exp(-tt * 2.2)
    return x + lp(rng.standard_normal(len(tt)), 300) * np.exp(-tt * 6) * 0.6
def crunch(d):
    n = int(d * SR); tt = np.arange(n) / SR; out = np.zeros(n)
    for _ in range(int(d * 26)):
        i = int(rng.uniform(0, d - 0.3) * SR); ln = int(rng.uniform(0.05, 0.3) * SR)
        f = rng.uniform(250, 2400); x = np.sin(2 * np.pi * f * np.arange(ln) / SR + rng.uniform(0, 6)) * np.exp(-np.arange(ln) / SR * rng.uniform(8, 30))
        out[i:i + ln] += x * rng.uniform(0.3, 1)
    rum = lp(rng.standard_normal(n), 140) * 3
    return (out * 0.5 + rum) * np.exp(-tt * 0.5)
add(C["pier"] - 0.8, lp(hp(rng.standard_normal(int(0.8 * SR)), 300), 5000) * np.linspace(0, 1, int(0.8 * SR)) ** 2, db(-10))
add(C["pier"], boom(4.0, 40), db(0)); add(C["pier"], bang(1.2, (430, 760, 1310)), db(-5))
add(C["pier"], crunch(seg["bridge"]["end"] - C["pier"] + 0.6), db(-4))
s = seg["impact"]; d = C["impactBlack"] - s["start"]
add(s["start"], crunch(d + 0.2), db(-3)); add(s["start"] + 0.2, boom(3.0, 36), db(-3))
for k in range(5): add(s["start"] + 0.4 + k * d / 5 + rng.uniform(0, 0.3), boom(1.5, 55), db(-10), rng.uniform(-0.5, 0.5))

# ---------------------------------------------------------------- power car: coasting away, fading roll
s = seg["powercar"]; d = dur(s); g = np.linspace(0.9, 0.2, int(d * SR)) * env(int(d * SR), 1.2, 1.5)
add(s["start"], ice(d, 300, 160, g), db(-17))

# ---------------------------------------------------------------- rescue: German two-tone sirens, rotor, voices of radios
def siren(d, f=(440.0, 587.3), per=1.4, dop=1.0):
    n = int(d * SR); tt = np.arange(n) / SR; fr = np.where((tt % per) < per / 2, f[0], f[1]) * dop
    fr = lp(fr, 30, 2); ph = 2 * np.pi * np.cumsum(fr) / SR
    x = np.sign(np.sin(ph)) * 0.3 + np.sin(ph); return lp(x, 2500)
def rotor(d, rate=5.2):
    n = int(d * SR); tt = np.arange(n) / SR; m = np.maximum(0, np.sin(2 * np.pi * rate * tt)) ** 8
    return lp(rng.standard_normal(n), 500) * m * 2 + 0.2 * np.sin(2 * np.pi * 21 * tt)
s = seg["rescue"]; d = dur(s); n = int(d * SR)
for k, (o, p, gg) in enumerate(((0.2, -0.6, -24), (2.5, 0.5, -27), (5.0, -0.1, -29))):
    dd = d - o; x = siren(dd, per=1.4 + 0.13 * k, dop=1 + 0.01 * k) * env(int(dd * SR), 2.5, 2.0)
    add(s["start"] + o, x, db(gg), p)
add(s["start"] + 1.0, rotor(d - 1.0) * env(int((d - 1.0) * SR), 3.0, 2.0), db(-22), 0.3)

# ---------------------------------------------------------------- investigation bed: clock tick, sub pulse, case-file sounds
inv = [s for s in segs if s["scene"] in ("cause", "clue1", "clue2", "clue3", "clue4", "clue5", "chain", "verdict")]
a, b = inv[0]["start"], inv[-1]["end"]
def tick(f=2400): tt = tvec(0.025); return bp(rng.standard_normal(len(tt)), f * 0.6, f * 1.6) * np.exp(-tt * 200)
c = a + 0.5; k = 0
while c < b - 0.5: add(c, tick(2400 if k % 2 else 1900), db(-31), -0.3 if k % 2 else 0.3); c += 1.0; k += 1
pulse_bpm = 60
for s in inv:
    if s["scene"] in ("chain", "clue5"): heartbeat(s["start"] + 0.5, s["end"] - 0.3, 64 if s["scene"] == "clue5" else 70, db(-17))
# soft minor piano-like notes, slow (case theme)
notes = [220.0, 261.6, 329.6, 293.7, 246.9, 220.0, 196.0, 220.0]
def pluck(f, d=3.0):
    tt = tvec(d); return sum(np.sin(2 * np.pi * f * h * tt) * np.exp(-tt * (1.2 + h * 0.8)) / h for h in (1, 2, 3, 4))
c = a + 1.0; k = 0
while c < b - 2: add(c, pluck(notes[k % len(notes)]), db(-30), rng.uniform(-0.3, 0.3)); c += 2.0; k += 1
# paper / pin / stamp at each case card
def paper(): n = int(0.35 * SR); return bp(rng.standard_normal(n), 800, 6000) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2
def stamp(): tt = tvec(0.5); return np.sin(2 * np.pi * (90 - 40 * tt) * tt) * np.exp(-tt * 16) + bp(rng.standard_normal(len(tt)), 200, 2000) * np.exp(-tt * 40) * 0.6
for s in inv:
    add(s["start"] + 0.4, paper(), db(-22), rng.uniform(-0.4, 0.4))
    if s["scene"].startswith("clue"): add(s["start"] + dur(s) * 0.82, stamp(), db(-12))
s = seg["verdict"]; add(s["start"] + dur(s) * 0.45, stamp(), db(-8)); add(s["start"] + dur(s) * 0.45, boom(2.0), db(-16))

# ---------------------------------------------------------------- diagram UI ticks
def beep(f, dd=0.12): tt = tvec(dd); return np.sin(2 * np.pi * f * tt) * env(len(tt), 0.004, 0.03)
for sc in ("map", "wheel", "fatigue", "switches"):
    s = seg[sc]; d = dur(s)
    for k in (0.1, 0.35, 0.6): add(s["start"] + d * k, beep(1318, 0.04), db(-33), rng.uniform(-0.3, 0.3))
# fatigue: rhythmic squeeze (load cycles)
s = seg["fatigue"]; c = s["start"] + 1.0
while c < s["end"] - 0.5: add(c, thump() * 0.8, db(-24)); c += 0.45

# ---------------------------------------------------------------- whooshes, chapter hits, the hook flash, bell
def whoosh(d=1.0):
    n = int(d * SR); x = rng.standard_normal(n); out = np.zeros(n); sn = 64
    for i in range(0, n, n // sn):
        f = 300 + 3500 * (i / n); out[i:i + n // sn] = bp(x[i:i + n // sn], f * 0.7, f * 1.3, 2)
    return out * np.sin(np.pi * np.linspace(0, 1, n)) ** 2
add(C["hookHit"] - 1.0, whoosh(1.0), db(-7))
add(C["hookHit"], boom(3.0), db(-1)); add(C["hookHit"], bang(1.4, (430, 760, 1310)), db(-6))
for s in segs:
    if s["chapter"]: add(s["start"] + 0.55, boom(2.0), db(-14))
for a_, b_ in zip(segs, segs[1:]):
    if a_["scene"] in ("hook", "impact", "bridge") or b_["scene"] in ("impact",): continue
    add(b_["start"] - 0.5, whoosh(0.9), db(-22), rng.uniform(-0.4, 0.4))
s = seg["legacy"]; c = s["start"] + 2
for f in (392.0, 329.6, 293.7, 261.6): add(c, pluck(f, 4.0), db(-28)); c += 3.0
s = seg["end"]; tt = tvec(6.0); bell = (np.sin(2 * np.pi * 196 * tt) + 0.4 * np.sin(2 * np.pi * 392.7 * tt) + 0.2 * np.sin(2 * np.pi * 587 * tt)) * np.exp(-tt * 0.8)
add(s["start"] + 0.8, bell, db(-19))

# ---------------------------------------------------------------- silence after the hook flash and after the impact
def mute(a, b, fade=0.02):
    i, j = int(a * SR), int(b * SR); f = int(fade * SR)
    for ch in (L, R):
        ch[i:i + f] *= np.linspace(1, 0, f); ch[i + f:j] = 0
mute(C["hookHit"] + 0.5, seg["hook"]["end"] - 0.1, 0.4)
mute(C["impactBlack"], seg["impact"]["end"] - 0.3)
add(C["impactBlack"] + 0.3, np.sin(2 * np.pi * 3150 * tvec(2.6)) * np.exp(-tvec(2.6) * 1.3), db(-42))
fo = int(3 * SR); L[-fo:] *= np.linspace(1, 0, fo); R[-fo:] *= np.linspace(1, 0, fo)

mix = np.stack([L, R], 1); mix /= max(1e-9, np.abs(mix).max()) / 0.7
wavfile.write("out/eschede/sfx.wav", SR, (mix * 32767).astype(np.int16))
print("sfx.wav", round(N / SR, 1), "s")

if len(sys.argv) > 1:
    vsr, v = wavfile.read(sys.argv[1]); v = v.astype(np.float64) / 32768
    if v.ndim > 1: v = v.mean(1)
    assert vsr == SR, "voice must be 48 kHz"
    LEAD = TL["lead"]; GAPS = [(g["after"], g["add"]) for g in TL["gaps"]]
    out = np.zeros(N); src = 0.0; vt = LEAD
    cuts = [g[0] for g in GAPS] + [len(v) / SR]
    for i, c in enumerate(cuts):
        a, b = int(src * SR), int(c * SR); chunk = v[a:b]; j = int(vt * SR)
        out[j:j + len(chunk)] += chunk[: max(0, N - j)]
        vt += (c - src) + (GAPS[i][1] if i < len(GAPS) else 0); src = c
    e = np.sqrt(lp(out ** 2, 8, 2).clip(0)); e /= e.max() + 1e-9
    duck = lp(1 - 0.7 * np.clip(e * 3, 0, 1), 3, 2)
    bed = np.stack([L, R], 1); bed /= np.abs(bed).max() + 1e-9
    vr = np.sqrt(np.mean(out[out != 0] ** 2)); br = np.sqrt(np.mean(bed ** 2))
    bed *= (vr / br) * db(-3)
    mixv = bed * duck[:, None] + out[:, None]
    mixv /= np.abs(mixv).max() / 0.9
    wavfile.write("out/eschede/mix.wav", SR, (mixv * 32767).astype(np.int16))
    print("mix.wav written")
