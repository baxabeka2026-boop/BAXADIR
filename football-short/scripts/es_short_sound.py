"""Sound design + mix for the Eschede Short (synthesised, no samples).
usage: python3 scripts/es_short_sound.py cues.json voice.wav out.wav"""
import json, sys, numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
SR = 48000
J = json.load(open(sys.argv[1])); C, Q = J["CUT"], J["CUE"]; LEAD = 0.12
N = int(C["end"] * SR); X = np.zeros((N, 2)); rng = np.random.default_rng(884)
def filt(x, f, k, o=3): return sosfilt(butter(o, f, k, fs=SR, output="sos"), x)
lp = lambda x, f: filt(x, f, "low"); hp = lambda x, f: filt(x, f, "high"); bp = lambda x, a, b: filt(x, [a, b], "band")
noise = lambda d: rng.standard_normal(int(d * SR)); T = lambda d: np.arange(int(d * SR)) / SR; db = lambda x: 10 ** (x / 20)
norm = lambda x: x / (np.abs(x).max() + 1e-9)
def add(t0, x, g, pan=0.0):
    i = int(max(0, t0) * SR); x = x[: max(0, N - i)]; p = np.broadcast_to(pan, x.shape)
    X[i:i + len(x), 0] += x * g * np.sqrt((1 - p) / 2) * 1.41; X[i:i + len(x), 1] += x * g * np.sqrt((1 + p) / 2) * 1.41
def fade(x, a=0.02, r=0.05):
    x = x.copy(); a, r = int(a * SR), int(r * SR); x[:a] *= np.linspace(0, 1, a); x[-r:] *= np.linspace(1, 0, r); return x
def train(d, f0=430, f1=440):
    t = T(d); ph = 2 * np.pi * np.cumsum(np.linspace(f0, f1, len(t))) / SR
    x = 0.16 * (np.sin(ph) + 0.4 * np.sin(2 * ph)) + lp(noise(d), 350) * 2.2 + lp(hp(noise(d), 500), 4500) * 0.9
    k = np.zeros(len(t))
    for c in np.arange(0.08, d, 0.47):
        for o in (0, 0.075):
            i = int((c + o) * SR); m = min(2600, len(k) - i)
            if m > 0: k[i:i + m] += np.exp(-np.arange(m) / 260)
    return norm(x + lp(k * noise(d), 1600) * 3)
def boom(d=2.5, f=46): t = T(d); return norm(np.sin(2 * np.pi * (f * t - 5 * t * t)) * np.exp(-t * 2) + lp(noise(d), 260) * np.exp(-t * 5) * 1.6)
def bang(d=1.5, fs=(780, 1310, 2090, 3170)): t = T(d); return norm(sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (4 + 2.5 * i)) for i, f in enumerate(fs)) * 0.35 + bp(noise(d), 250, 7000) * np.exp(-t * 20) * 1.6)
def scrape(d): return norm(bp(noise(d), 1700, 6500) * (0.5 + np.abs(lp(noise(d), 24)) * 14))
def whoosh(d): t = T(d) / d; return norm(bp(noise(d), 300, 3800) * np.sin(np.pi * t ** 1.8) ** 2)
def riser(d): t = T(d) / d; return norm((bp(noise(d), 500, 6000) * 0.8 + np.sin(2 * np.pi * np.cumsum(90 + 260 * t ** 2) / SR)) * t ** 3)
def pluck(f, d=2.6): t = T(d); return norm(sum(np.sin(2 * np.pi * f * h * t) * np.exp(-t * (1.4 + h)) / h for h in (1, 2, 3)))
def thump(): t = T(0.3); return np.sin(2 * np.pi * (58 - 30 * t) * t) * np.exp(-t * 13)
# low bed
t = T(C["end"])[:N]; bed = norm(np.sin(2 * np.pi * 41.2 * t) + 0.6 * np.sin(2 * np.pi * 61.8 * t) + 0.35 * np.sin(2 * np.pi * 82.7 * t) + lp(noise(C["end"])[:N], 500) * 0.5)
lvl = np.interp(t, [0, 7, 11, 13, 17, 19.6, C["toll"] - .05, C["toll"], C["after"], C["long"], C["long"] + 1, C["end"]], [.5, .5, .7, .9, .8, 1, 1.2, .12, .5, .55, .3, .15]); add(0, bed * lvl, db(-17))
# outside: approach, chase
d = C["chase"] + .1; g = np.exp(-((np.linspace(0, d, int(d * SR)) - C["chase"] * .82) / .95) ** 2) * .9 + .12; add(0, train(d, 470, 400) * g, db(-8), np.linspace(-.1, .6, int(d * SR)) * -1)
add(C["chase"] - .25, whoosh(.6), db(-13)); d = C["wheel"] - C["chase"]; add(C["chase"], fade(train(d), .05, .25), db(-13))
# wheel: slowed-down metal ring; crack ticks
d = C["crack"] - C["wheel"]; add(C["wheel"], fade(lp(train(d, 150, 130), 700), .1, .1), db(-14)); add(C["wheel"], pluck(1174, 2.0), db(-29))
for i in range(9): add(C["crack"] + .08 + i * .1 + rng.uniform(0, .03), norm(bp(noise(.05), 1500, 9000) * np.exp(-T(.05) * 90)), db(-15 - (i % 3) * 3), rng.uniform(-.4, .4))
add(C["crack"], boom(1.6), db(-15)); add(Q["nail"], norm(thump()), db(-16)); add(C["burst"] - .9, riser(.95 + Q["burst"] - C["burst"]), db(-15))
# burst, floor
d = C["floor"] - C["burst"]; add(C["burst"], fade(train(d), .02, .05), db(-13)); add(Q["burst"], bang(), db(-4)); add(Q["burst"], boom(1.2, 60), db(-6)); add(Q["burst"], fade(scrape(C["floor"] - Q["burst"]), .01, .05), db(-13))
d = C["switch"] - C["floor"]; add(C["floor"], fade(norm(lp(noise(d), 240) + .25 * np.sin(2 * np.pi * 98 * T(d))), .03, .1), db(-14))
add(Q["spike"], bang(1.1, (420, 730, 1240)), db(-3)); add(Q["spike"], boom(1.4, 58), db(-5))
for i in range(12): add(Q["spike"] + .12 + rng.uniform(0, .9), norm(bp(noise(.05), 900, 6000) * np.exp(-T(.05) * 80)), db(-24), rng.uniform(-.7, .7))
c = Q["spike"] + .55
while c < C["switch"] - .1: add(c, norm(thump()) + 0 * T(.3), db(-13), .15); add(c + .02, norm(bp(noise(.2), 300, 1500) * np.exp(-T(.2) * 25)), db(-23), .2); c += rng.uniform(.34, .52)
# handle: heartbeat + clock
c = C["handle"]; k = 0
while c < C["switch"]: add(c, norm(bp(noise(.03), 1600, 4200) * np.exp(-T(.03) * 170)), db(-16), .3 * (-1) ** k); c += .45; k += 1
# switch, bridge, cut to silence
d = C["toll"] - C["switch"]; add(C["switch"], fade(train(d, 400, 560) * np.linspace(.35, 1, int(d * SR)) ** 1.4, .05, .01), db(-8)); add(C["switch"], fade(scrape(d) * np.linspace(.2, 1, int(d * SR)), .1, .01), db(-17))
add(C["switch"] + 1.45, bang(.8, (310, 620, 1210)), db(-6)); add(C["switch"] + 1.62, bang(.7, (360, 700, 1400)), db(-8)); add(C["toll"] - 1.3, riser(1.3), db(-9))
i = int(C["toll"] * SR); X[i:i + int(.0 * SR)] = 0
add(C["toll"], boom(2.6, 40), db(-3)); add(C["toll"], bang(1.0, (240, 430, 760)), db(-10)); add(C["toll"] + .5, np.sin(2 * np.pi * 3100 * T(1.3)) * np.exp(-T(1.3) * 2.2), db(-40))
# questions
for j, (at, f) in enumerate(((C["after"], 220.0), (C["after"] + 1.0, 261.6), (C["who"], 246.9), (C["who"] + 1.05, 196.0))): add(at, pluck(f), db(-18), (-.25, .25)[j % 2])
add(C["who"] - .2, whoosh(.5), db(-20)); s = T(C["who"] - C["after"]); fr = np.where((s % 1.4) < .7, 440, 587.3); add(C["after"], fade(lp(np.sin(2 * np.pi * np.cumsum(fr) / SR), 900), .5, .5), db(-31), -.4)
# long video, subscribe
add(C["long"] - .25, whoosh(.55), db(-15)); add(C["long"] + .1, boom(1.2, 55), db(-16)); add(C["sub"] - .2, whoosh(.45), db(-18))
add(Q["click"], norm(bp(noise(.03), 1500, 6000) * np.exp(-T(.03) * 200)), db(-10))
for o, f in ((.05, 1318.5), (.05, 1661), (.17, 1975.5)): add(Q["click"] + o, pluck(f, 1.6), db(-22))
for o, f in ((.7, 220.0), (1.2, 329.6), (1.7, 311.1)): add(Q["click"] + o, pluck(f, 2.2), db(-19))
X[-int(.35 * SR):] *= np.linspace(1, 0, int(.35 * SR))[:, None]
sr, v = wavfile.read(sys.argv[2]); assert sr == SR; v = v.astype(float) / 32768; vv = np.zeros(N); i = int(LEAD * SR); m = min(len(v), N - i); vv[i:i + m] = v[:m]
vv = hp(vv, 75); vv /= np.sqrt(np.mean(vv[np.abs(vv) > .02] ** 2)); vv *= .16; vv = np.tanh(vv * 1.3) / 1.3
e = np.sqrt(np.clip(lp(vv ** 2, 7), 0, None)); duck = 1 - .62 * np.clip(e / .1, 0, 1); duck = np.clip(lp(duck, 6), .3, 1)
mix = np.tanh((X * .8) * duck[:, None] + vv[:, None]) ; mix *= .9 / np.abs(mix).max()
wavfile.write(sys.argv[3], SR, (mix * 32767).astype(np.int16)); print("ok", N / SR, "bed/voice dB", 20 * np.log10(np.sqrt(np.mean((X * .8 * duck[:, None]) ** 2)) / np.sqrt(np.mean(vv ** 2))))
