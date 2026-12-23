"""Sound design + mix for the Überlingen Short (synthesised, no samples).
usage: python3 scripts/ue_short_sound.py cues.json voice.wav out.wav"""
import json, sys, numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
SR = 48000
J = json.load(open(sys.argv[1])); C, Q = J["CUT"], J["CUE"]; LEAD = 0.12
N = int(C["end"] * SR); X = np.zeros((N, 2)); rng = np.random.default_rng(2002)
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
def jet(d, f=92): t = T(d); return norm(lp(noise(d), 420) * 3 + bp(noise(d), 500, 2600) * .55 + .05 * np.sin(2 * np.pi * f * 6 * t) + .16 * np.sin(2 * np.pi * f * t))
def hum(d): t = T(d); return norm(np.sin(2 * np.pi * 50 * t) + .4 * np.sin(2 * np.pi * 100 * t) + lp(noise(d), 700) * .8)
def beep(f, d=.09): return fade(np.sin(2 * np.pi * f * T(d)), .004, .02)
def radio(d): return fade(norm(bp(noise(d), 900, 2800)), .004, .01)
t = T(C["end"])[:N]; bed = norm(np.sin(2 * np.pi * 41.2 * t) + .6 * np.sin(2 * np.pi * 61.8 * t) + .35 * np.sin(2 * np.pi * 82.7 * t) + lp(noise(C["end"])[:N], 500) * .5)
lvl = np.interp(t, [0, 4, 7, 12, 16, C["toll"] - .05, C["toll"], C["why"], C["long"], C["long"] + 1, C["end"]], [.5, .6, .7, .9, .9, 1.25, .12, .5, .55, .3, .15]); add(0, bed * lvl, db(-17))
# outside
d = C["two"]; add(0, fade(jet(d) * np.linspace(.6, 1, int(d * SR)), .02, .1), db(-13), np.linspace(-.4, .4, int(d * SR)))
d = C["path"] - C["two"]; add(C["two"] - .2, whoosh(.5), db(-15)); add(C["two"], fade(jet(d, 80), .05, .1), db(-14))
d = C["lotse"] - C["path"]; add(C["path"], fade(jet(d, 70), .05, .1), db(-22)); add(C["path"] + .1, riser(.9), db(-19))
u = Q["ring"]
while u < C["lotse"] - .1: add(u, beep(1046, .12), db(-19)); u += .36
add(Q["ring"], boom(1.4, 52), db(-9))
# radar room: hum, sweep ticks, radio click
d = C["sink"] - C["lotse"]; add(C["lotse"], fade(hum(d), .05, .05), db(-22)); add(C["lotse"] + .02, radio(.11), db(-20)); add(C["sink"] - .14, radio(.1), db(-20))
for i in range(4): add(C["lotse"] + .25 + i * .42, beep(1760, .04), db(-28), .3)
add(Q["sink"], boom(1.3, 50), db(-5)); add(Q["sink"], fade(jet(C["tcas"] - Q["sink"]), .02, .06), db(-14))
# cockpit: TCAS warning
d = C["obey"] - C["tcas"]; add(C["tcas"], fade(jet(d, 60), .05, .1), db(-23))
for o in (.05, .3, 1.0, 1.25, 1.95, 2.2): add(C["tcas"] + o, beep(880, .13), db(-17))
add(C["climb"] - .7, riser(.75), db(-17)); add(Q["climb"], boom(1.2, 58), db(-6))
for i in range(4): add(Q["climb"] + i * .2, beep(1318 if i % 2 else 988, .13), db(-15))
add(C["pilots"], norm(thump()), db(-10)); add(C["pilots"] + .6, norm(thump()), db(-10)); add(C["pilots"], beep(330, .16), db(-18), -.4); add(C["pilots"] + .6, beep(990, .16), db(-18), .4)
u = C["crew"]
while u < C["obey"] - .1: add(u, norm(thump()), db(-8)); add(u + .17, norm(thump()), db(-13)); u += .56
# both sink
add(C["obey"] - .2, whoosh(.5), db(-13)); d = C["other"] - C["obey"]; add(C["obey"], fade(jet(d, 96), .04, .1), db(-12)); add(C["other"] - .2, whoosh(.5), db(-13)); d = C["toll"] - C["other"]
add(C["other"], fade(jet(d, 110) * np.linspace(.5, 1.1, int(d * SR)), .04, .01), db(-10)); add(C["meet"] - .1, riser(C["toll"] - C["meet"] + .1), db(-7))
u = C["meet"]
while u < C["toll"] - .05: add(u, beep(1318, .06), db(-17)); u += .14
i = int(C["toll"] * SR); X[i:] *= 0
add(C["toll"], boom(2.6, 40), db(-3)); add(C["toll"] + .4, np.sin(2 * np.pi * 3100 * T(1.3)) * np.exp(-T(1.3) * 2.2), db(-40)); add(C["toll"], (bed * .14)[: int((C["why"] - C["toll"]) * SR)], db(-17)); add(C["why"], (bed * .5)[: int((C["end"] - C["why"]) * SR)] * np.interp(T(C["end"] - C["why"])[: int((C["end"] - C["why"]) * SR)], [0, 4, 6, 13], [1, 1, .5, .3]), db(-17))
# questions
d = C["who"] - C["why"]; add(C["why"], fade(hum(d), .1, .1), db(-24))
for j, (at, f) in enumerate(((C["why"], 220.0), (C["why"] + 1.0, 261.6), (C["who"], 246.9), (C["who"] + 1.05, 196.0))): add(at, pluck(f), db(-18), (-.25, .25)[j % 2])
add(C["who"] - .15, whoosh(.45), db(-16)); add(C["who"] + .5, norm(thump()), db(-9))
# long video, subscribe
add(C["long"] - .25, whoosh(.55), db(-15)); add(C["long"] + .1, boom(1.2, 55), db(-16)); add(C["sub"] - .2, whoosh(.45), db(-18))
add(Q["click"], norm(bp(noise(.03), 1500, 6000) * np.exp(-T(.03) * 200)), db(-10))
for o, f in ((.05, 1318.5), (.05, 1661), (.17, 1975.5)): add(Q["click"] + o, pluck(f, 1.6), db(-22))
for o, f in ((.7, 220.0), (1.2, 329.6), (1.7, 311.1), (2.6, 220.0)): add(Q["click"] + o, pluck(f, 2.2), db(-19))
X[-int(.35 * SR):] *= np.linspace(1, 0, int(.35 * SR))[:, None]
sr, v = wavfile.read(sys.argv[2]); assert sr == SR; v = v.astype(float) / 32768; vv = np.zeros(N); i = int(LEAD * SR); m = min(len(v), N - i); vv[i:i + m] = v[:m]
vv = hp(vv, 75); vv /= np.sqrt(np.mean(vv[np.abs(vv) > .02] ** 2)); vv *= .16; vv = np.tanh(vv * 1.3) / 1.3
e = np.sqrt(np.clip(lp(vv ** 2, 7), 0, None)); duck = 1 - .62 * np.clip(e / .1, 0, 1); duck = np.clip(lp(duck, 6), .3, 1)
mix = np.tanh((X * .8) * duck[:, None] + vv[:, None]) ; mix *= .9 / np.abs(mix).max()
wavfile.write(sys.argv[3], SR, (mix * 32767).astype(np.int16)); print("ok", N / SR, "bed/voice dB", 20 * np.log10(np.sqrt(np.mean((X * .8 * duck[:, None]) ** 2)) / np.sqrt(np.mean(vv ** 2))))
