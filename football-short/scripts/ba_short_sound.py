"""Sound design + mix for the Bad Aibling Short (synthesised, no samples).
usage: python3 scripts/ba_short_sound.py cues.json voice.wav out.wav"""
import json, sys, numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
SR = 48000
J = json.load(open(sys.argv[1])); C, Q = J["CUT"], J["CUE"]; LEAD = 0.12
N = int(C["end"] * SR); X = np.zeros((N, 2)); rng = np.random.default_rng(2016)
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
def horn(d): t = T(d); return fade(norm(sum(np.sin(2 * np.pi * f * t + .3 * np.sin(2 * np.pi * 5 * t)) * a for f, a in ((370, 1), (466, .8), (740, .35), (932, .25)))), .03, .12)
def clack(f=1900): return norm(bp(noise(.05), f * .5, f * 2) * np.exp(-T(.05) * 120) + .7 * np.sin(2 * np.pi * 170 * T(.05)) * np.exp(-T(.05) * 60))
def buzz(d=.3): t = T(d); return fade(norm(lp(np.sign(np.sin(2 * np.pi * 108 * t)) + .6 * np.sign(np.sin(2 * np.pi * 163 * t)), 1500)), .004, .04)
def blips(a, b, g):  # the puzzle game
    u, k, F = a + .1, 0, (784, 988, 1175, 1319, 1568, 1319, 1175, 1760)
    while u < b - .08: add(u, fade(np.sin(2 * np.pi * F[k % 8] * T(.11)) + .3 * np.sin(4 * np.pi * F[k % 8] * T(.11)), .004, .07), g, .15); u += .205; k += 1
def motor(d, a, b): t = T(d); f = np.linspace(a, b, len(t)); ph = 2 * np.pi * np.cumsum(f) / SR; return norm(.5 * np.sin(ph) + .3 * np.sin(2.01 * ph) + .2 * np.sin(3.98 * ph) + lp(noise(d), 380) * 1.5)
t = T(C["end"])[:N]; bed = norm(np.sin(2 * np.pi * 41.2 * t) + .6 * np.sin(2 * np.pi * 61.8 * t) + .35 * np.sin(2 * np.pi * 82.7 * t) + lp(noise(C["end"])[:N], 500) * .5)
lvl = np.interp(t, [0, 2, 5, 10, 16, 25, C["toll"] - .05, C["toll"]], [.35, .7, .55, .65, .8, 1, 1.3, .12]); add(0, bed * lvl, db(-17))
seg = lambda a, b: C[b] - C[a]
# signal box, game, first train
d = seg("hook", "rush"); add(0, fade(hum(d), .02, .03), db(-27)); blips(0, C["rush"], db(-19)); add(0, boom(1.3, 52), db(-12))
d = seg("rush", "date"); x = train(d) * np.linspace(.1, 1, int(d * SR)) ** 1.6; add(C["rush"], fade(x, .05, .02), db(-7)); add(C["date"] - 1.25, horn(1.15) * np.linspace(.5, 1, int(1.15 * SR)), db(-15)); add(C["rush"] - .15, whoosh(.45), db(-15)); add(C["date"] - .1, whoosh(.5), db(-8))
d = seg("date", "track"); add(C["date"], fade(train(d) * np.linspace(1, .7, int(d * SR)), .02, .15), db(-13), np.linspace(-.3, .3, int(d * SR))); add(C["date"] + .02, boom(1.6, 46), db(-9))
add(C["track"] - .15, whoosh(.4), db(-17)); add(C["track"] + .05, pluck(330, 1.6), db(-20)); add(Q["two"], pluck(392, 1.6), db(-19), -.3); add(Q["two"] + .16, pluck(466, 1.6), db(-19), .3); add(Q["two"] + .3, norm(thump()), db(-9))
# red signal, refusal
d = seg("red", "tech"); add(C["red"], boom(1.5, 50), db(-7)); add(C["red"], fade(hum(d), .05, .05), db(-26)); add(C["red"], clack(), db(-14))
d = seg("tech", "man"); add(C["tech"], fade(hum(d), .05, .05), db(-23)); u = C["tech"] + .12
while u < Q["refuse"] - .1: add(u, clack(2400), db(-20), .3); u += .19
add(Q["refuse"], buzz(.2), db(-13)); add(Q["refuse"] + .27, buzz(.34), db(-13)); add(Q["refuse"], norm(thump()), db(-6))
d = seg("man", "press"); add(C["man"], fade(hum(d), .05, .05), db(-25)); blips(C["man"], Q["look"], db(-25))
d = seg("press", "lamps"); add(C["press"], fade(hum(d), .05, .05), db(-24)); add(Q["press"] - .9, riser(.9), db(-20)); add(Q["press"], clack(1300), db(-6)); add(Q["press"], norm(thump()), db(-4)); add(Q["press"] + .07, clack(2600), db(-15))
# substitute signal: one relay click, then a steady tone (it does not blink)
add(Q["lamps"], clack(1700), db(-8)); add(Q["lamps"], boom(1.3, 56), db(-9)); d = C["darf"] - Q["lamps"]
for f, p in ((880, -.3), (1108.7, 0), (1318.5, .3)): add(Q["lamps"], fade(np.sin(2 * np.pi * f * T(d + .6)) * np.exp(-T(d + .6) * 1.1), .01, .3), db(-27), p)
d = seg("darf", "go"); add(C["darf"], fade(motor(d, 58, 62), .1, .05), db(-17)); add(C["darf"] - .15, whoosh(.4), db(-18))
d = seg("go", "other"); add(C["go"], fade(motor(d, 90, 330) * np.linspace(.6, 1.1, int(d * SR)), .03, .08), db(-12)); add(C["go"] + .02, clack(700), db(-10))
d = seg("other", "curve"); m = int(d * SR); pk = np.exp(-((T(d) - .82 * d) / .42) ** 2); add(C["other"], fade(train(d, 455, 425)[:m] * (.18 + pk[:m]), .03, .06), db(-6), np.linspace(-.5, .5, m)); add(C["other"] - .15, whoosh(.4), db(-15))
d = seg("curve", "err"); add(C["curve"] - .15, whoosh(.5), db(-13)); add(C["curve"], boom(2, 44), db(-6)); add(C["curve"], fade(norm(bp(noise(d), 200, 900)), .1, .1), db(-24)); add(C["curve"] + .3, riser(d - .3), db(-19))
# mistake, wrong key
add(C["err"], boom(1.4, 54), db(-5)); u = C["err"] + .1
while u < C["call"] - .1: add(u, norm(thump()), db(-5)); add(u + .16, norm(thump()), db(-10)); u += .5
d = seg("err", "call"); add(C["err"], fade(np.sin(2 * np.pi * 2900 * T(d)) + .6 * np.sin(2 * np.pi * 2917 * T(d)), .2, .2), db(-36))
add(C["call"], radio(.12), db(-16)); u = C["call"] + .1
while u < Q["wrong"] - .1: add(u, beep(1318, .09), db(-17)); u += .18
add(Q["wrong"], buzz(.55), db(-10)); add(Q["wrong"], norm(thump()), db(-4)); add(Q["wrong"] + .02, clack(1200), db(-9))
# cab, both trains
d = seg("deaf", "hit"); add(C["deaf"], fade(train(d), .05, .05), db(-19)); add(C["deaf"], radio(.08), db(-24))
d = C["toll"] - C["hit"]; g = np.linspace(.35, 1.15, int(d * SR)); add(C["hit"], fade(train(d) * g, .02, .005), db(-8), -.2); add(C["hit"], fade(train(d, 480, 500) * g, .02, .005), db(-9), .3); add(C["hit"] + .35, horn(d - .35) * np.linspace(.3, 1.1, int((d - .35) * SR)), db(-11), .2); add(C["toll"] - 1.5, riser(1.5), db(-7)); add(C["toll"] - 1.3, scrape(1.3) * np.linspace(.2, 1, int(1.3 * SR)), db(-14))
i = int(C["toll"] * SR); X[i:] *= 0
add(C["toll"], boom(2.8, 40), db(-2)); add(C["toll"] + .35, np.sin(2 * np.pi * 3100 * T(1.2)) * np.exp(-T(1.2) * 2.2), db(-40)); add(C["toll"], (bed * .14)[: int((C["why"] - C["toll"]) * SR)], db(-17)); d = C["end"] - C["why"]; add(C["why"], (bed * .5)[: int(d * SR)] * np.interp(T(d)[: int(d * SR)], [0, 5, 8, 14], [1, 1, .5, .3]), db(-17))
add(C["toll"] + .25, pluck(220, 3), db(-20)); add(C["toll"] + .25, pluck(261.6, 3), db(-23))
# questions
d = seg("why", "who"); add(C["why"], fade(hum(d), .1, .1), db(-26))
for j, (at, f) in enumerate(((C["why"] + .1, 220.0), (C["why"] + 1.2, 261.6), (C["why"] + 2.4, 246.9), (C["who"] + .1, 196.0))): add(at, pluck(f), db(-18), (-.25, .25)[j % 2])
add(Q["man"] - .1, whoosh(.4), db(-14), -.4); add(Q["man"] + .15, norm(thump()), db(-6), -.2); add(Q["sys"] - .1, whoosh(.4), db(-14), .4); add(Q["sys"] + .15, norm(thump()), db(-6), .2); add(Q["sys"] + .2, pluck(174.6), db(-17))
# long video, subscribe
add(C["long"] - .25, whoosh(.55), db(-15)); add(C["long"] + .1, boom(1.2, 55), db(-16)); add(C["sub"] - .2, whoosh(.45), db(-18))
add(Q["click"], norm(bp(noise(.03), 1500, 6000) * np.exp(-T(.03) * 200)), db(-10))
for o, f in ((.05, 1318.5), (.05, 1661), (.17, 1975.5)): add(Q["click"] + o, pluck(f, 1.6), db(-22))
for o, f in ((.75, 220.0), (1.15, 329.6), (1.6, 311.1)): add(Q["click"] + o, pluck(f, 2.2), db(-19))
X[-int(.35 * SR):] *= np.linspace(1, 0, int(.35 * SR))[:, None]
sr, v = wavfile.read(sys.argv[2]); assert sr == SR; v = v.astype(float) / 32768; vv = np.zeros(N); i = int(LEAD * SR); m = min(len(v), N - i); vv[i:i + m] = v[:m]
vv = hp(vv, 75); vv /= np.sqrt(np.mean(vv[np.abs(vv) > .02] ** 2)); vv *= .16; vv = np.tanh(vv * 1.3) / 1.3
e = np.sqrt(np.clip(lp(vv ** 2, 7), 0, None)); duck = 1 - .62 * np.clip(e / .1, 0, 1); duck = np.clip(lp(duck, 6), .3, 1)
mix = np.tanh((X * .8) * duck[:, None] + vv[:, None]) ; mix *= .9 / np.abs(mix).max()
wavfile.write(sys.argv[3], SR, (mix * 32767).astype(np.int16)); print("ok", N / SR, "bed/voice dB", 20 * np.log10(np.sqrt(np.mean((X * .8 * duck[:, None]) ** 2)) / np.sqrt(np.mean(vv ** 2))))
