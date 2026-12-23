"""DENMARK 1992 soundtrack: narration + synthesized music and effects (no samples). usage: mix.py <voice.wav> <events.json> <out.wav>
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
END = E["total"] / 30; L = E["lines"]
groove(0.1, L["phone"] - 0.15, 0.8, PROG_M, 0.5, 0)
groove(L["news"], L["year"] - 0.1, 0.7, PROG_m, 0.0, 0)
groove(L["year"], L["war"] - 0.1, 0.8, PROG_m, 0.7)
for i, k in enumerate(("war", "un", "out")):  # low pulses while the place is lost
    put(mus, L[k], brass([38 + (1 if i == 1 else 0), 45, 50 + (1 if i == 1 else 0)], 2.0), 0.55)
groove(L["in"] + 0.35, L["semi"] - 0.1, 0.85, PROG_m, 0.9)
put(mus, L["semi"], brass([38, 45, 50, 53], 2.4), 0.5)
for i, t in enumerate(np.arange(L["pens"], L["save"] - 0.1, 0.5)): put(mus, t, kick(45, 0.25, 60), 0.6 + 0.05 * i); put(mus, t + 0.17, kick(42, 0.2, 40), 0.35)
put(mus, L["final"], brass([36, 43, 48, 51], 1.8), 0.6); put(mus, L["final"] + 1.6, brass([38, 45, 50, 54], 1.7), 0.5)
groove(L["jensen"], L["goal2"] - 0.05, 0.95, PROG_m, 1.1)
groove(L["goal2"] + 0.42, L["end"] - 0.25, 1.25, PROG_M, 1.2)
for t, c in ((0, [50, 57, 62, 66]), (B * 2, [55, 59, 62, 67]), (B * 4, [57, 61, 64, 69]), (B * 5, [62, 66, 69, 74])): put(mus, L["win"] + t, brass(c, 0.95 if t < B * 5 else 1.5), 0.6)
groove(L["end"], END - 0.6, 0.8, PROG_M, 0.4, 0)
# ---------- effects ----------
for t in E["whips"]: put(sfx, t - 0.08, whoosh(), 0.38, rng.uniform(-0.4, 0.4))
for t in np.arange(0.15, L["phone"] - 0.2, 0.924): x = flt(noise(0.42), 900, 3500); put(sfx, t, x * np.sin(np.linspace(0, np.pi, len(x))) ** 2, 0.09)
for k in range(3):
    t0 = at["phone"] + 0.02 + 0.62 * k
    if t0 + 0.4 < at["call"]:
        t = np.arange(int(0.55 * SR)) / SR; r = sum(np.sin(2 * np.pi * f * t) for f in (1180, 1475, 2950)) * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 22 * t))) * np.minimum(1, (0.55 - t) / 0.16); put(sfx, t0, flt(r, lo=700), 0.13)
put(sfx, at["call"] + 0.05, thump(), 0.3)
for i in range(5): put(sfx, at["holo"] + i * 0.09, tone(700 + 120 * i, 0.18, 0.05), 0.1)
put(sfx, L["see2"] + 0.1, tone(1320, 0.4, 0.12), 0.13); put(sfx, L["see3"] + 0.45, tone(990, 0.5, 0.15), 0.13); put(sfx, L["see3"] + 0.57, tone(1485, 0.6, 0.2), 0.12)
r = flt(noise(1.2), hi=130); put(sfx, at["flags"] + 0.6, r * np.sin(np.linspace(0, np.pi, len(r))), 1.0)
H = E["hits"]
put(sfx, H["gate"][0], tone(310, 0.8, 0.16, (1, .8, .6, .7, .5)) + 0, 0.22); put(sfx, H["gate"][0], thump(), 0.6)
put(sfx, H["fall"][0], boom(), 1.0); put(sfx, H["drop"][0], boom(0.7), 1.1); put(sfx, H["drop"][0], tone(196, 0.6, 0.14, (1, .6, .5)), 0.18)
put(sfx, at["vb"] - 0.45, whistle(), 0.12); put(sfx, at["final"] if "final" in at else at["ger"], whistle(0.6), 0.07)
for s, d in (("vb", 1.0), ("shot", 0.6), ("vil", H["vk"][0] - at["vil"])):
    for t in np.arange(0.05, d, 0.19): put(sfx, at[s] + t, flt(kick(70, 0.08, 40), hi=900), 0.25)
put(sfx, at["save"] - 0.06, thump(), 0.9); put(sfx, H["shot"][0], thump(), 1.0); put(sfx, H["vk"][0], thump(), 1.0)
for s in ("save", "att1", "att2", "att3"): put(sfx, H[s][0], thump(), 0.95); put(sfx, H[s][0] - 0.25, whoosh(0.28), 0.3)
put(sfx, H["goal2"][0], tone(620, 0.7, 0.2, (1, .5, .7, .3)), 0.28)
for t in (H["goal1"][0], H["goal2"][1]): x = flt(noise(0.35), lo=2500); put(sfx, t, x * np.exp(-np.arange(len(x)) / SR / 0.09), 0.28); put(sfx, t, boom(0.6), 0.6)
for i, f in enumerate((1568, 1976, 2349, 3136)): put(sfx, L["win"] + 1.55 + i * 0.07, tone(f, 0.9, 0.3), 0.06)
put(sfx, L["end2"] + 1.25, tone(2093, 0.8, 0.25), 0.1)
# ---------- crowd ----------
c = np.stack([flt(rng.standard_normal(N), 300, 2300, 2) for _ in range(2)], 1); wob = flt(rng.standard_normal(N), hi=2.5); c *= (0.8 + 0.2 * wob / np.abs(wob).max())[:, None]
pts = [(0, 0), (at["team"] - 0.1, 0), (at["team"] + 0.2, .05), (at["holo"] - .1, .05), (at["holo"] + .1, .0), (at["flags"], .0), (at["flags"] + .2, .035), (at["drop"], .035), (H["drop"][0], .05), (H["drop"][0] + .4, .16), (at["speech"], .035), (at["eng"], .06), (at["fra"], .07), (at["fra"] + .3, .2), (at["ned"], .08), (at["spot"], .03), (at["vb"] + .8, .06), (H["save"][0], .05), (H["save"][0] + .15, .42), (at["ger"], .16), (at["ger"] + .5, .06), (at["shot"], .08), (H["goal1"][0], .1), (H["goal1"][0] + .15, .5), (at["att1"], .22), (at["wall"], .14), (at["vil"], .12), (H["goal2"][0], .14), (H["goal2"][1] + .12, .55), (at["win"], .32), (at["after"] - .15, .3), (at["after"] + .05, 0), (END, 0)]
px, py = zip(*sorted(pts)); crowd = c * np.interp(T, px, py)[:, None]
# ---------- mix ----------
v, sr = sf.read(voice); v = resample_poly(v, SR // sr, 1); v = flt(v, lo=70); v = np.pad(v, (0, max(0, N - len(v))))[:N]
v = np.tanh(1.5 * v / np.abs(v).max()) / np.tanh(1.5); lv = np.sqrt(np.convolve(v ** 2, np.ones(4800) / 4800, "same")); duck = 1 - 0.5 * np.clip(lv / 0.12, 0, 1)
duck = np.convolve(duck, np.ones(7200) / 7200, "same")[:, None]
rms = lambda x: np.sqrt((x[np.abs(x) > 1e-4] ** 2).mean()); vr = rms(v[np.abs(v) > 0.02]); mus *= vr * 10 ** (-9 / 20) / rms(mus)
x = v[:, None] * 0.9 + mus * duck + sfx * (0.55 + 0.45 * duck) * 0.62 + crowd * duck * 0.55
x[-int(0.7 * SR):] *= np.linspace(1, 0, int(0.7 * SR))[:, None]; x = np.tanh(x * 1.05); x *= 0.89 / np.abs(x).max()
sf.write(out, x, SR); db = lambda a: round(20 * np.log10(rms(a) + 1e-9), 1); print("voice", db(v * .9), "music(ducked)", db(mus * duck), "dur", len(x) / SR)
