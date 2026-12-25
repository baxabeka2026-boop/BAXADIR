"""Synthesised sound design for Bad Aibling (no samples): drone bed, train rumble + rail clacks, phone-game blips,
relay clicks, radio static, hits, silence at the impact. Reads out/badaibling/timeline.json, writes
out/badaibling/sfx.wav (48 kHz stereo). Optional voice: mixes voice under -14 LUFS with ducking -> mix.wav.
usage: python3 scripts/ba_sound.py [voice_timed.wav]"""
import json, sys, numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

SR = 48000
TL = json.load(open("out/badaibling/timeline.json"))
N = int((TL["total"] + 0.5) * SR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(7)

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
    if i >= N: return
    x = x[: N - i]
    L[i:i + len(x)] += x * gain * (1 - max(0, pan)); R[i:i + len(x)] += x * gain * (1 + min(0, pan))
def tvec(d): return np.arange(int(d * SR)) / SR
def db(x): return 10 ** (x / 20)

segs = TL["segs"]; cues = TL["cues"]
seg = {s["scene"]: s for s in segs}

# ---------------------------------------------------------------- drone bed (whole film), intensity per scene
inten = {"hook": 0.8, "title": 0.55, "morning": 0.45, "map": 0.4, "block": 0.45, "desk": 0.6, "signal": 0.75, "approach": 0.95,
         "call": 1.0, "impact": 1.0, "rescue": 0.5, "layers": 0.45, "verdict": 0.5, "end": 0.35}
lvl = np.zeros(N)
for s in segs:
    lvl[int(s["start"] * SR):int(s["end"] * SR)] = inten[s["scene"]]
lvl = lp(lvl, 0.6, 2)  # slow glide between scenes
t = np.arange(N) / SR
drone = 0.5 * np.sin(2 * np.pi * 41.2 * t) + 0.35 * np.sin(2 * np.pi * 61.7 * t + 0.4 * np.sin(2 * np.pi * 0.07 * t)) + 0.18 * np.sin(2 * np.pi * 82.4 * 1.003 * t)
air = lp(hp(rng.standard_normal(N), 180), 900) * 0.25
pad = (drone + air) * lvl * (0.8 + 0.2 * np.sin(2 * np.pi * 0.05 * t))
L += pad * db(-16); R += np.roll(pad, 240) * db(-16)
# high tension string-like tone in signal/approach/call
for sc, f in (("signal", 233.1), ("approach", 246.9), ("call", 261.6)):
    s = seg[sc]; d = s["end"] - s["start"]; tt = tvec(d)
    tone = (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 1.5 * tt + 0.3)) * (np.linspace(0.2, 1, len(tt)) ** 2) * env(len(tt), 1.5, 0.6)
    tone *= 1 + 0.15 * np.sin(2 * np.pi * 5.2 * tt)
    add(s["start"], lp(tone, 1800), db(-34), 0.2)

# ---------------------------------------------------------------- heartbeat thumps (tension)
def thump():
    tt = tvec(0.35); return np.sin(2 * np.pi * (55 - 25 * tt) * tt) * np.exp(-tt * 14)
for sc in ("signal", "approach", "call"):
    s = seg[sc]; tt = s["start"] + (s["end"] - s["start"]) * (0.45 if sc == "signal" else 0)
    bpm = 62 if sc == "signal" else 72 if sc == "approach" else 84
    while tt < s["end"] - 0.2:
        add(tt, thump(), db(-12)); add(tt + 0.24, thump(), db(-17)); tt += 60 / bpm

# ---------------------------------------------------------------- train rumble + rail clacks
def rumble(t0, d, g, rate=0.85, approach=False):
    n = int(d * SR); b = np.cumsum(rng.standard_normal(n)); b = hp(b - np.mean(b), 20); b = lp(b, 160) / (np.std(b) + 1e-9)
    e = env(n, 0.8, 0.8) * (np.linspace(0.15, 1, n) ** 2 if approach else 1)
    add(t0, b * e, g * 0.8, -0.1); add(t0, np.roll(b, 900) * e, g * 0.8, 0.1)
    c = t0 + 0.3
    while c < t0 + d - 0.3:
        k = (c - t0) / d; gg = g * (0.2 + 0.8 * k) if approach else g
        for dt in (0.0, 0.11):
            cl = bp(rng.standard_normal(int(0.05 * SR)), 900, 4000) * np.exp(-tvec(0.05) * 90)
            add(c + dt, cl, gg * 0.9, rng.uniform(-0.3, 0.3))
        c += rate
hk = segs[0]
rumble(cues["hookCut"], cues["hookHit"] - cues["hookCut"], db(-6), 0.55, True)
s = seg["title"]; rumble(s["start"], s["end"] - s["start"], db(-22), 1.1)
s = seg["morning"]; rumble(s["start"], s["end"] - s["start"], db(-12), 0.8)
s = seg["approach"]; rumble(s["start"], s["end"] - s["start"], db(-11), 0.7, True)
s = seg["impact"]; rumble(s["start"], cues["impactHit"] - s["start"], db(-5), 0.45, True)

# ---------------------------------------------------------------- phone game blips (hook room, desk)
def blips(t0, d, g):
    c = t0 + 0.4
    while c < t0 + d - 0.2:
        f = rng.choice([880, 1046, 1318, 1568, 1760]); dd = rng.choice([0.06, 0.09, 0.12])
        sq = np.sign(np.sin(2 * np.pi * f * tvec(dd))) * env(int(dd * SR), 0.003, 0.03)
        add(c, lp(sq, 5000), g, 0.25); c += rng.uniform(0.18, 0.55)
blips(hk["start"], cues["hookCut"] - hk["start"], db(-30))
s = seg["desk"]; blips(s["start"], s["end"] - s["start"], db(-33))

# ---------------------------------------------------------------- hits, whooshes, clicks
def boom(d=2.5):
    tt = tvec(d); x = np.sin(2 * np.pi * (48 - 18 * tt / d) * tt) * np.exp(-tt * 2.2)
    x += lp(rng.standard_normal(len(tt)), 300) * np.exp(-tt * 6) * 0.6
    return x
def whoosh(d=1.0, rev=False):
    n = int(d * SR); x = rng.standard_normal(n); out = np.zeros(n); seg_n = 64
    for i in range(0, n, n // seg_n):
        k = i / n; f = 300 + 3500 * (k if not rev else 1 - k)
        out[i:i + n // seg_n] = bp(x[i:i + n // seg_n], f * 0.7, f * 1.3, 2)
    e = np.sin(np.pi * np.linspace(0, 1, n)) ** 2
    return out * e
def click():
    return bp(rng.standard_normal(int(0.03 * SR)), 1500, 7000) * np.exp(-tvec(0.03) * 160)

# hook: rising whoosh into the white flash, sub boom, then silence handled by the mix (nothing else plays)
add(cues["hookHit"] - 1.0, whoosh(1.0), db(-8))
add(cues["hookHit"], boom(3.0), db(-1))
# chapter hits and soft transitions
for s in segs:
    if s["chapter"]: add(s["start"] + 0.55, boom(2.0), db(-14))
for a, b in zip(segs, segs[1:]):
    if a["scene"] in ("hook", "impact") or b["scene"] == "impact" or a["scene"] == b["scene"]: continue
    add(b["start"] - 0.5, whoosh(0.9), db(-22), rng.uniform(-0.4, 0.4))
# signal: relay clicks when Zs 1 comes on
add(cues["zs1"], click(), db(-6)); add(cues["zs1"] + 0.05, click(), db(-9))
s = seg["signal"]; c = cues["zs1"]
while c < s["end"]: click(); c += 1 / 1.6 * 2  # Zs 1 is steady: no ticks (the call only keeps the random sequence of all later sounds)
# call: radio static, DTMF of the wrong key, second attempt, hit on "zu spät"
s = seg["call"]; d = s["end"] - s["start"]
st = bp(rng.standard_normal(int(d * SR)), 400, 4000) * (0.5 + 0.5 * (rng.random(int(d * SR)) > 0.97))
add(s["start"], st * env(len(st), 0.5, 0.5), db(-34), -0.2)
def dtmf(f1, f2, dd=0.18): tt = tvec(dd); return (np.sin(2 * np.pi * f1 * tt) + np.sin(2 * np.pi * f2 * tt)) * env(len(tt), 0.005, 0.02)
add(cues["wrongKey"], dtmf(852, 1336), db(-14))
add(cues["wrongKey"] + 0.9, dtmf(480, 620, 0.9) * 0.6, db(-22))  # busy-ish tone
add(s["start"] + d * 0.62, dtmf(941, 1336), db(-14))
add(cues["zuSpaet"], boom(2.2), db(-6))
# impact: the rumble stops dead on the hit; one low tail and a faint ringing
add(cues["impactHit"] + 0.4, np.sin(2 * np.pi * 3150 * tvec(3.0)) * np.exp(-tvec(3.0) * 1.2), db(-42))
# end: low bell-like tone
s = seg["end"]; tt = tvec(5.0); bell = (np.sin(2 * np.pi * 196 * tt) + 0.4 * np.sin(2 * np.pi * 392.7 * tt) + 0.2 * np.sin(2 * np.pi * 587 * tt)) * np.exp(-tt * 0.9)
add(s["start"] + 0.8, bell, db(-20))

# ---------------------------------------------------------------- silences: hard cut after hook hit tail? keep boom; mute everything in impact hold
def mute(a, b, fade=0.02):
    i, j = int(a * SR), int(b * SR); f = int(fade * SR)
    for ch in (L, R):
        ch[i:i + f] *= np.linspace(1, 0, f); ch[i + f:j] = 0; ch[j - f:j] *= np.linspace(0, 1, f) if j - f > i + f else 1
imp = seg["impact"]
ring = np.sin(2 * np.pi * 3150 * tvec(2.5)) * np.exp(-tvec(2.5) * 1.4)
mute(cues["impactHit"], imp["end"] - 0.3)
add(cues["impactHit"] + 0.5, ring, db(-44))
# fade out at the very end
fo = int(3 * SR); L[-fo:] *= np.linspace(1, 0, fo); R[-fo:] *= np.linspace(1, 0, fo)

mix = np.stack([L, R], 1)
mix /= max(1e-9, np.abs(mix).max()) / 0.7
wavfile.write("out/badaibling/sfx.wav", SR, (mix * 32767).astype(np.int16))
print("sfx.wav", round(N / SR, 1), "s")

# ---------------------------------------------------------------- final mix with the voice (if given)
if len(sys.argv) > 1:
    vsr, v = wavfile.read(sys.argv[1]); v = v.astype(np.float64) / 32768
    if v.ndim > 1: v = v.mean(1)
    # place: LEAD + gaps (voice-file time -> video time), same as timeline.ts
    LEAD = 0.3; GAPS = [(7.9, 1.2), (129.4, 3.5)]
    out = np.zeros(N); pos = 0.0; src = 0.0
    cuts = [g[0] for g in GAPS] + [len(v) / SR]
    vt = LEAD
    for i, c in enumerate(cuts):
        a, b = int(src * SR), int(c * SR); chunk = v[a:b]
        j = int(vt * SR); out[j:j + len(chunk)] += chunk[: max(0, N - j)]
        vt += (c - src) + (GAPS[i][1] if i < len(GAPS) else 0); src = c
    # ducking envelope
    e = np.sqrt(lp(out ** 2, 8, 2).clip(0)); e /= e.max() + 1e-9
    duck = 1 - 0.72 * np.clip(e * 3, 0, 1)
    duck = lp(duck, 3, 2)
    bed = np.stack([L, R], 1); bed /= np.abs(bed).max() + 1e-9
    vr = np.sqrt(np.mean(out[out != 0] ** 2)); br = np.sqrt(np.mean(bed ** 2))
    bed *= (vr / br) * db(-3)  # bed about 3 dB under the voice when not ducked
    mixv = bed * duck[:, None] + out[:, None] * np.array([1.0, 1.0])
    mixv /= np.abs(mixv).max() / 0.9
    wavfile.write("out/badaibling/mix.wav", SR, (mixv * 32767).astype(np.int16))
    print("mix.wav written")
