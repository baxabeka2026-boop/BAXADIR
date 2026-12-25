"""SHVETSIYA soundtrack: narration + synthesized music and effects (no samples). usage: mix.py <voice.wav> <events.json> <out.wav>
events.json comes from scripts in render.sh (shot starts, hit times, total). Music sits under the voice and ducks to it."""
import sys, json, wave, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
SR = 48000; voice, ev, out = sys.argv[1:4]; E = json.load(open(ev)); N = int(E["total"] / 30 * SR); T = np.arange(N) / SR
rng = np.random.default_rng(3); at = E["scenes"]; mus = np.zeros((N, 2)); sfx = np.zeros((N, 2))
def put(b, t, x, g=1.0, pan=0.0):
    i = int(t * SR)
    if i < 0 or i >= N: return
    x = x[:N - i]; b[i:i + len(x), 0] += g * np.sqrt(1 - pan) * x; b[i:i + len(x), 1] += g * np.sqrt(1 + pan) * x
def flt(x, lo=None, hi=None, o=2):
    if lo and hi: return sosfilt(butter(o, [lo, hi], "band", fs=SR, output="sos"), x)
    return sosfilt(butter(o, lo or hi, "high" if lo else "low", fs=SR, output="sos"), x)
noise = lambda d: rng.standard_normal(int(d * SR))
def pluck(f, d=0.5, b=0.5):  # Karplus-Strong pizzicato
    n = int(SR * d); P = int(SR / f); buf = flt(rng.uniform(-1, 1, P + 200), hi=1200 + 5000 * b)[200:]; y = np.zeros(n)
    y[:P] = buf
    for i in range(P, n, P - 1):  # block update, one period at a time
        e = min(i + P - 1, n); a = y[i - P:e - P]; c = y[i - P + 1:e - P + 1]; y[i:e] = 0.4965 * (a + c)
    return y * np.exp(-np.arange(n) / SR / (d * 0.42)) * np.minimum(1, np.arange(n) / 60)
def kick(f0=50, d=0.3, dr=110):
    t = np.arange(int(SR * d)) / SR; return np.tanh(1.8 * np.sin(2 * np.pi * np.cumsum(f0 + dr * np.exp(-t / 0.03)) / SR)) * np.exp(-t / (d * 0.4))
def shaker(): x = flt(noise(0.06), lo=6000); return x * np.exp(-np.arange(len(x)) / SR / 0.018)
def snap(): x = flt(noise(0.16), 1200, 5000); return x * np.exp(-np.arange(len(x)) / SR / 0.035)
def tone(f, d, dec, h=(1, 0.4, 0.2)): t = np.arange(int(SR * d)) / SR; return sum(a * np.sin(2 * np.pi * f * (k + 1) * t) for k, a in enumerate(h)) * np.exp(-t / dec) * np.minimum(1, t / 0.004)
def brass(ns, d):
    t = np.arange(int(SR * d)) / SR; x = 0
    for n in ns: f = 440 * 2 ** ((n - 69) / 12); x = x + sum(np.sin(2 * np.pi * f * k * t * (1 + 0.0015 * s) + k * s) / k ** 1.25 for k in range(1, 9) for s in (-1, 1))
    return flt(x, hi=3200) * np.minimum(1, t / 0.03) * np.minimum(1, (d - t) / 0.12) / len(ns) / 3
def whoosh(d=0.32):
    n = int(SR * d); t = np.linspace(0, 1, n); x = rng.standard_normal(n); a = flt(x, 400, 1400); b = flt(x, 1500, 6000); return (a * (1 - t) + b * t) * np.sin(np.pi * t ** 0.7) ** 2
def boom(g=1.0): x = kick(34, 0.7, 90) * 1.0; n = flt(noise(0.7), hi=500); return x + 0.9 * g * n * np.exp(-np.arange(len(n)) / SR / 0.12)
def thump(): x = kick(95, 0.14, 160); n = flt(noise(0.14), 700, 4000); return x + 0.35 * n * np.exp(-np.arange(len(n)) / SR / 0.02)
def whistle(d=0.45): t = np.arange(int(SR * d)) / SR; return (np.sin(2 * np.pi * 2350 * t + 5 * np.sin(2 * np.pi * 38 * t)) + 0.4 * flt(noise(d + 0.01)[:len(t)], 2000, 3000)) * np.minimum(1, t / 0.01) * np.minimum(1, (d - t) / 0.05)
# ---------- music: 108 bpm pizzicato, D minor sneaking -> D major at the payoff ----------
B = 60 / 108; mid = lambda n: 440 * 2 ** ((n - 69) / 12)
PROG_m = [[50, 57, 62, 65], [46, 53, 62, 65], [43, 55, 58, 62], [45, 57, 61, 64]]; PROG_M = [[50, 57, 62, 66], [47, 59, 62, 66], [43, 55, 59, 62], [45, 57, 61, 64]]
cache = {}
def P(n, d, b):
    if (n, d, b) not in cache: cache[(n, d, b)] = pluck(mid(n), d, b)
    return cache[(n, d, b)]
def groove(t0, t1, lv, prog, drums=1.0, dens=1):
    k = 0; t = t0
    while t < t1 - 0.05:
        ch = prog[(k // 8) % 4]; s = k % 8
        if s in (0, 5): put(mus, t, P(ch[0], 0.9, 0.35), 1.0 * lv)
        if s in ((2, 3, 6, 7) if dens else (2, 6)): put(mus, t, P(ch[1 + (k * 5 // 3) % 3] + 12, 0.4, 0.8), 0.6 * lv, 0.35 if s % 2 else -0.35)
        if drums:
            if s in (0, 4): put(mus, t, kick(), 0.42 * lv * drums)
            if s in (2, 6): put(mus, t, snap(), 0.3 * lv * drums)
            put(mus, t, shaker(), 0.16 * lv * drums, 0.4)
        t += B / 2; k += 1
END = E["total"] / 30; L = E["lines"]; C = E["count"]; H = E["hits"]
groove(0.1, H["brake"][0] - 0.05, 0.85, PROG_m, 0.8)
for t, c in ((0, [50, 57, 62, 65]), (0.95, [53, 58, 62, 70])): put(mus, L["l2"] + t, brass(c, 0.85), 0.7)
put(mus, L["l3"], brass([38, 45, 50, 53], 2.2), 0.45)
groove(at["date"], at["stop"], 0.7, PROG_m, 0.5)
put(mus, at["stop"], brass([36, 43, 48, 51], 1.6), 0.4)
groove(at["go"], at["but"] - 0.05, 1.0, PROG_M, 1.0)
put(mus, at["but"], brass([36, 42, 48, 51], 1.8), 0.5)
for t in np.arange(at["odd"], at["holo"] - 0.2, B): put(mus, t, P(50, 0.8, 0.4), 0.55); put(mus, t + B / 2, P(56, 0.5, 0.5), 0.35)
put(mus, at["holo"], brass([38, 45, 50], 2.4), 0.4)
for t in np.arange(at["holo"], C - 0.3, 1.0): put(mus, t, kick(45, 0.25, 60), 0.6); put(mus, t + 0.2, kick(42, 0.2, 40), 0.35)
for k in range(5):  # countdown: a tick every half second, heartbeat, rising pluck
    for h in (0, 0.5): put(sfx, C + k + h, flt(noise(0.05), 1800, 7000) * np.exp(-np.arange(int(0.05 * SR)) / SR / 0.007), 0.5 if h == 0 else 0.28); put(sfx, C + k + h, tone(1150 if h == 0 else 880, 0.09, 0.018), 0.22)
    put(mus, C + k, kick(45, 0.25, 60), 0.7 + 0.07 * k); put(mus, C + k + 0.2, kick(42, 0.2, 40), 0.4)
    put(mus, C + k, P([62, 63, 65, 66, 69][k], 0.8, 0.8), 0.6); put(mus, C + k + 0.5, P([57, 57, 58, 60, 61][k], 0.5, 0.8), 0.4)
put(sfx, C + 5.0, tone(660, 0.9, 0.3, (1, .5, .3)), 0.3); put(sfx, C + 5.0, tone(990, 0.9, 0.3, (1, .4, .2)), 0.2)
groove(at["hint"], END - 1.0, 0.95, PROG_M, 1.0)
for t, c in ((0, [50, 57, 62, 66]), (B * 0.5, [55, 59, 62, 67]), (B, [62, 66, 69, 74])): put(mus, at["ten2"] + t, brass(c, 0.4 if t < B else 1.0), 0.55)
for t, c in ((0, [50, 57, 62, 66]), (B, [55, 59, 62, 67]), (B * 2, [57, 61, 64, 69]), (B * 3, [62, 66, 69, 74])): put(mus, E["card"] + t, brass(c, 0.6 if t < B * 3 else 0.9), 0.5)
# ---------- effects ----------
def engine(t0, t1, g, f=62, fall=0.0, cut=None):
    n = int((t1 - t0) * SR); t = np.arange(n) / SR; u = t / t[-1]; F = f * (1 + fall * u); x = 0
    for m in (1.0, 1.013): ph = 2 * np.pi * np.cumsum(F * m) / SR; x = x + sum(np.sin(k * ph + k) / k ** 0.9 for k in range(1, 12))
    x = flt(x, 90, 1500) + 0.4 * flt(rng.standard_normal(n), 200, 900); x *= np.minimum(1, t / 0.12) * np.minimum(1, (t[-1] - t) / 0.18) * (0.85 + 0.15 * np.sin(2 * np.pi * 9 * t)); put(sfx, t0, x / np.abs(x).max(), g)
def clang(f=420): return tone(f, 1.0, 0.18, (1, .8, .1, .7, .5, .1, .4)) * 0.5 + np.pad(thump(), (0, SR))[:SR]
for t in E["whips"]: put(sfx, t - 0.08, whoosh(), 0.36, rng.uniform(-0.4, 0.4))
def tick(t, g=0.5, f=1500): put(sfx, t, flt(noise(0.05), 1800, 7000) * np.exp(-np.arange(int(0.05 * SR)) / SR / 0.007), g); put(sfx, t, tone(f, 0.08, 0.015), g * 0.5)
def bell(t, g, f=392): put(sfx, t, tone(f, 3.0, 0.8, (1, .7, .5, .1, .35, .2)), g)
def honk(t, g, f=370, d=0.22): x = np.arange(int(d * SR)) / SR; put(sfx, t, flt(sum(np.sign(np.sin(2 * np.pi * q * x)) for q in (f, f * 1.26)), 300, 2600) * np.minimum(1, x / 0.01) * np.minimum(1, (d - x) / 0.03), g)
def screech(t0, d, g):  # tyres: two sliding, slightly rough whistles over hiss
    x = np.arange(int(d * SR)) / SR; j = np.cumsum(rng.standard_normal(len(x))) / 60; e = np.minimum(1, x / 0.03) * np.minimum(1, (d - x) / 0.08)
    put(sfx, t0, (sum(np.sin(2 * np.pi * np.cumsum(f * (1 - 0.18 * x / d) + 25 * np.sin(2 * np.pi * 47 * x)) / SR + j * 0.05) for f in (930, 1240)) * 0.5 + 0.5 * flt(noise(d + 0.01)[:len(x)], 900, 3500)) * e, g)
engine(0.0, at["brake"] + 0.1, 0.3, 48, 0.25); screech(at["brake"] - 0.02, E["skid"] + 0.12, 0.5); put(sfx, H["brake"][0], thump(), 0.8); put(sfx, H["brake"][0] + 0.02, boom(0.6), 0.5); honk(H["brake"][0] + 0.35, 0.16); honk(H["brake"][0] + 0.62, 0.13, 440)
engine(at["city"], at["yawn"], 0.13, 42); 
for t in np.arange(at["clock"] + 0.1, at["row"], 0.5): tick(t, 0.4)
screech(at["row"], 0.55, 0.3); screech(at["row"] + 0.3, 0.45, 0.2); put(sfx, at["stop"] + 0.02, whistle(0.42), 0.17)
for i in range(4): put(sfx, at["moose"] + 0.15 + i * 0.3, thump(), 0.22, -0.4 + 0.25 * i)
for t in np.arange(at["moose"] + 0.1, at["go"] - 0.1, 0.5): tick(t, 0.32)
bell(E["hits"]["five"][0], 0.34); bell(E["hits"]["five"][0] + 0.02, 0.18, 523)
engine(at["go"], at["but"] + 0.05, 0.3, 50, 0.4); honk(at["go"] + 0.75, 0.15); honk(at["go"] + 0.98, 0.15); honk(at["go"] + 1.35, 0.12, 440, 0.4); put(sfx, at["go"] + 0.1, whistle(0.3), 0.12)
put(sfx, at["but"], tone(196, 1.0, 0.25, (1, .6, .5, .3)), 0.35); screech(at["but"] - 0.05, 0.25, 0.2)
for i, f in enumerate((523, 494, 466)): put(sfx, at["odd"] + 0.05 + i * 0.16, P(int(round(69 + 12 * np.log2(f / 440))), 0.5, 0.9), 0.4)
for i in range(8): put(sfx, at["holo"] + 0.12 + i * 0.08, tone(700 + 90 * i, 0.16, 0.04), 0.09)
for i in range(4): put(sfx, C - 0.25 + i * 0.09, tone(520 + 120 * i, 0.1, 0.03), 0.12)
put(sfx, H["attn"][0], boom(), 1.0)
for t in np.arange(at["ans2"] + 0.35, at["ans2"] + 1.05, 0.085): x = flt(noise(0.03), 1500, 6000); put(sfx, t, x * np.exp(-np.arange(len(x)) / SR / 0.006), 0.3)
for t in np.arange(E["w12"] + 0.25, E["w12"] + 0.95, 0.085): x = flt(noise(0.03), 1500, 6000); put(sfx, t, x * np.exp(-np.arange(len(x)) / SR / 0.006), 0.3)
for i in range(10): put(sfx, at["ten"] + 0.12 + i * 0.12, tone(520 * 2 ** (i / 12 * 1.6), 0.18, 0.05), 0.14); put(sfx, at["ten"] + 0.3 + i * 0.12, thump(), 0.16)
x = flt(noise(0.7), lo=2500); put(sfx, H["ten2"][0], x * np.exp(-np.arange(len(x)) / SR / 0.14), 0.28); put(sfx, H["ten2"][0], boom(0.6), 0.6)
x = flt(noise(0.35), 1500, 7000); put(sfx, at["list"] + 0.05, x * np.sin(np.linspace(0, np.pi, len(x))), 0.2)
put(sfx, at["sub"] + E["sub"], tone(1800, 0.05, 0.01), 0.4); put(sfx, at["sub"] + E["sub"] + 0.06, tone(1568, 0.9, 0.3), 0.16); put(sfx, at["sub"] + E["sub"] + 0.18, tone(2093, 0.9, 0.3), 0.14)
put(sfx, H["like"][0], tone(880, 0.25, 0.06), 0.28); put(sfx, H["like"][0] + 0.08, tone(1319, 0.5, 0.14), 0.24)
pts = [(0, 0), (at["ten"], 0), (at["ten"] + .6, .06), (at["ten2"], .1), (at["ten2"] + .12, .3), (at["list"], .12), (at["list"] + .3, .02), (at["end"] - .05, .02), (at["end"] + .3, .07), (E["card"] + .3, .22), (END, 0)]
c = np.stack([flt(rng.standard_normal(N), 300, 2300, 2) for _ in range(2)], 1); px, py = zip(*pts); crowd = c * np.interp(T, px, py)[:, None]
# ---------- mix ----------
v, sr = sf.read(voice); v = resample_poly(v, SR // sr, 1); v = flt(v, lo=70); v = np.pad(v, (0, max(0, N - len(v))))[:N]
v = np.tanh(1.5 * v / np.abs(v).max()) / np.tanh(1.5); lv = np.sqrt(np.convolve(v ** 2, np.ones(4800) / 4800, "same")); duck = 1 - 0.5 * np.clip(lv / 0.12, 0, 1)
duck = np.convolve(duck, np.ones(7200) / 7200, "same")[:, None]
rms = lambda x: np.sqrt((x[np.abs(x) > 1e-4] ** 2).mean()); vr = rms(v[np.abs(v) > 0.02]); mus *= vr * 10 ** (-9 / 20) / rms(mus)
x = v[:, None] * 0.9 + mus * duck + sfx * (0.55 + 0.45 * duck) * 0.62 + crowd * duck * 0.55
x[-int(0.7 * SR):] *= np.linspace(1, 0, int(0.7 * SR))[:, None]; x = np.tanh(x * 1.05); x *= 0.89 / np.abs(x).max()
sf.write(out, x, SR); db = lambda a: round(20 * np.log10(rms(a) + 1e-9), 1); print("voice", db(v * .9), "music(ducked)", db(mus * duck), "dur", len(x) / SR)
