"""Synthesised sound design for Wuppertal 1999 (no samples): river, night, work site, suspended train (motor hum, rail roll), lamp switch, 1901 bell, elephant and splash,
impact, falling silence, two-tone sirens far away, investigation bed, gavel, bell. Reads out/wuppertal/cuts.json + audio/voice.wav -> out/wuppertal/mix.wav (48 kHz stereo).   usage: python3 scripts/wu_sound.py"""
import json, re, numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt
from scipy.io import wavfile
SR = 48000; J = json.load(open("out/wuppertal/cuts.json")); TOT = J["total"]; N = int((TOT + 0.2) * SR)
L = np.zeros(N); R = np.zeros(N); rng = np.random.default_rng(1999)
def flt(x, f, kind, o): return sosfilt(butter(o, f, kind, fs=SR, output="sos"), x)
lp = lambda x, f, o=3: flt(x, f, "low", o); hp = lambda x, f, o=3: flt(x, f, "high", o); bp = lambda x, a, b, o=2: flt(x, [a, b], "band", o)
db = lambda x: 10 ** (x / 20); tv = lambda d: np.arange(int(d * SR)) / SR; nz = lambda d: rng.standard_normal(int(d * SR))
def env(n, a, r):
    e = np.ones(n); a = min(n, int(a * SR)); r = min(n, int(r * SR)); e[:a] = np.linspace(0, 1, a)
    if r: e[-r:] *= np.linspace(1, 0, r)
    return e
def add(t0, x, g=1.0, pan=0.0):
    i = int(t0 * SR)
    if i < 0: x = x[-i:]; i = 0
    x = x[: max(0, N - i)]
    L[i:i + len(x)] += x * g * (1 - max(0, pan)); R[i:i + len(x)] += x * g * (1 + min(0, pan))
C = J["cuts"]; T = {c["id"]: (c["from"], (C[i + 1]["from"] if i + 1 < len(C) else TOT)) for i, c in enumerate(C)}
D = lambda k: T[k][1] - T[k][0]
W = J["words"]; cl = lambda s: re.sub(r"[^\w-]", "", s)
def at(seg, w, n=0): return [x["start"] for x in W if x["seg"] == seg and cl(x["text"]).startswith(w)][n]


# ---- drone bed with a level per scene
t = np.arange(N) / SR; lvl = np.full(N, 0.4)
for k, v in dict(hookClaw=.75, hookNight=.65, hookHang=.9, hookRush=1, flash=0, title=.5, titleB=.55, old1901=.2, hangs=.25, riverUp=.25, elephant=.2, eleStand=.12, glide=.25, rust=.4, renew=.35, aux=.4, clawInfo=.5, nightWide=.6, crew=.65, removing=.7, oneLeft=.9, gap26=.95, release=.95, station=.7, dark=.75, approach=.75, inside=.6, cab=.85, clawNear=1, impact=1, tilt=.9, fall=.9, black1=0, ripples=.12, black=0, toll=.35, rescue=.4, how=.45, s1=.5, clue2=.5, s3=.5, clue3b=.8, xray=.55, court1=.4, court2=.45, duty=.45, court3=.4, back=.25, today=.2, end1=.5, end2=.5, memorial=.35).items(): lvl[int(T[k][0] * SR):int(T[k][1] * SR)] = v
lvl = lp(lvl, 0.8, 2); dr = .5 * np.sin(2 * np.pi * 43.65 * t) + .32 * np.sin(2 * np.pi * 65.4 * t + .4 * np.sin(.3 * t)) + .16 * np.sin(2 * np.pi * 87.3 * t); pad = (dr + lp(hp(rng.standard_normal(N), 160), 800) * .2) * lvl; L += pad * db(-17); R += np.roll(pad, 260) * db(-17)

# ---- ambiences
def river(k, lev):
    n = int((D(k) + .1) * SR); x = bp(rng.standard_normal(n), 500, 2600) * (.6 + .4 * np.abs(lp(rng.standard_normal(n), 7, 2)) * 30) + lp(rng.standard_normal(n), 350) * .8
    for p in (-.5, .5): add(T[k][0], np.roll(x, int(p * 9000)) * env(n, .15, .15), db(lev), p)
def train(k, g, lev, f0=310, f1=330, inside=False):
    """hanging train: motor whine, wheel roll on the rail, soft joints"""
    n = int((D(k) + .1) * SR); q = np.linspace(0, 1, n); f = np.interp(q, [0, 1], [f0, f1]); ph = 2 * np.pi * np.cumsum(f) / SR; x = lp(np.sign(np.sin(ph * .5)) * .22 + np.sin(ph) * .16 + np.sin(3 * ph) * .07, 1500) + lp(rng.standard_normal(n), 200) * 2.2 + bp(rng.standard_normal(n), 700, 2100) * (.16 if inside else .4)
    x = x * np.interp(q, np.linspace(0, 1, len(g)), g); add(T[k][0] - .03, x * env(n, .1, .12), db(lev)); c = .25
    while c < D(k) - .15: add(T[k][0] + c, lp(nz(.12), 420) * np.exp(-tv(.12) * 38), db(lev + 6) * np.interp(c / D(k), np.linspace(0, 1, len(g)), g)); add(T[k][0] + c + .13, lp(nz(.12), 420) * np.exp(-tv(.12) * 38), db(lev + 3)); c += .86
def clank(f=1.): d = 1.1; x = tv(d); return sum(np.sin(2 * np.pi * f * h * x + h) * np.exp(-x * (5 + i * 2.2)) / (i + 1) for i, h in enumerate((412, 893, 1377, 2210, 3140, 4450))) + bp(nz(d), 1200, 6000) * np.exp(-x * 60) * .7

def ratchet(n=5):
    o = np.zeros(int((n * .07 + .1) * SR))
    for i in range(n): c = bp(nz(.05), 1800, 5200) * np.exp(-tv(.05) * 130); j = int(i * .07 * SR); o[j:j + len(c)] += c
    return o
def groan(d, f=95): n = int(d * SR); x = np.arange(n) / SR; ph = 2 * np.pi * np.cumsum(f * (1 + .35 * np.sin(2 * np.pi * .7 * x) + .5 * lp(rng.standard_normal(n), 3, 2) * 30)) / SR; return lp(np.sign(np.sin(ph)) * .5 + np.sin(2.7 * ph) * .4, 1400) * env(n, .15, .3)
# ---- hits, risers, whooshes, ticks
def thump(): x = tv(.35); return np.sin(2 * np.pi * (55 - 25 * x) * x) * np.exp(-x * 14)
def beat(a, b, bpm, g):
    while a < b - .2: add(a, thump(), g); add(a + .24, thump(), g * .55); a += 60 / bpm
def boom(d=2.5, f=46): x = tv(d); return np.sin(2 * np.pi * (f - 16 * x / d) * x) * np.exp(-x * 2.2) + lp(nz(d)[:len(x)], 300) * np.exp(-x * 6) * .6
def whoosh(d=.9):
    n = int(d * SR); x = rng.standard_normal(n); o = np.zeros(n); m = n // 48
    for i in range(0, n, m): f = 300 + 3300 * i / n; o[i:i + m] = bp(x[i:i + m], f * .7, f * 1.3)
    return o * np.sin(np.pi * np.linspace(0, 1, n)) ** 2
def click(f=1800): x = tv(.03); return bp(nz(.03), f * .6, f * 1.6) * np.exp(-x * 170)
def paper(): n = int(.35 * SR); return bp(rng.standard_normal(n), 800, 6000) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2
def stamp(): x = tv(.5); return np.sin(2 * np.pi * (90 - 40 * x) * x) * np.exp(-x * 16) + bp(nz(.5), 200, 2000) * np.exp(-x * 40) * .6
def static(d, g=1.): n = int(d * SR); return bp(rng.standard_normal(n), 900, 3800) * (.55 + .45 * np.abs(lp(rng.standard_normal(n), 22, 2)) * 14) * env(n, .01, .03) * g
def pluck(f, d=3.): x = tv(d); return sum(np.sin(2 * np.pi * f * h * x) * np.exp(-x * (1.2 + h * .8)) / h for h in (1, 2, 3, 4))

for k in ("titleB", "riverUp", "eleStand", "ripples", "memorial", "back", "today", "glide", "elephant"): river(k, -29 if k in ("glide", "elephant", "back", "today") else -26)
for k in ("hookClaw", "hookHang", "title", "nightWide", "oneLeft", "gap26", "clue3b", "end1", "end2"):
    n = int(D(k) * SR); x = bp(rng.standard_normal(n), 140, 700) * (.6 + .4 * np.sin(np.arange(n) / SR * 1.2 + rng.uniform(0, 6))) * env(n, .3, .3); add(T[k][0], x, db(-24), rng.uniform(-.3, .3))
# hook
add(0.02, clank(.62), db(-9)); add(0.02, boom(2.4, 44), db(-6)); add(at("hook", "Rund") - .05, stamp(), db(-13))
for a, p in ((.25, -.4), (.95, .3), (1.5, -.2)): add(T["hookNight"][0] + a, ratchet(4), db(-17), p)
add(T["hookNight"][0] + 1.9, clank(1.15), db(-23), .3); add(J["lampOff"] - .02, click(900), db(-4)); add(J["lampOff"], stamp(), db(-9)); beat(J["lampOff"] + .25, J["hit"], 84, db(-9))
train("hookRush", [.15, .35, .65, 1.3], -9, 330, 620); add(J["hit"] - 1.1, whoosh(1.1), db(-7)); add(J["hit"], boom(3.2, 40), db(-3)); add(J["hit"], clank(.5), db(-6))
for i in range(3): add(T["hookRush"][0] + D("hookRush") * i / 3, click(2100), db(-14))
# title and history
add(T["title"][0] + .5, boom(2.6, 50), db(-10)); train("titleB", [.2, .5], -20)
for i in range(2): add(T["old1901"][0] + .55 + i * .34, (np.sin(2 * np.pi * 1318 * tv(1.6)) + .5 * np.sin(2 * np.pi * 2637 * tv(1.6)) + .3 * np.sin(2 * np.pi * 3560 * tv(1.6))) * np.exp(-tv(1.6) * 4), db(-23), .3)
train("old1901", [.3, .6], -21, 190, 200); train("hangs", [.7, .6], -17, 300, 305); train("riverUp", [.4, .8], -19, 300, 290); train("elephant", [.5, .25], -22, 200, 195); train("glide", [.6, .5], -19, 310, 315)
x = tv(.85); f = 420 + 330 * np.sin(np.pi * x / .85) ** .7 + 18 * np.sin(2 * np.pi * 27 * x); ph = 2 * np.pi * np.cumsum(f) / SR; tr = lp(np.sign(np.sin(ph)) * .5 + np.sin(2 * ph) * .4 + .35 * np.sin(3 * ph), 3800) * (.75 + .25 * np.sin(2 * np.pi * 27 * x)) * env(len(x), .07, .25); add(at("history", "springt") + .55, tr, db(-19), .15)
add(J["splash"], bp(nz(1.6), 300, 5200) * np.exp(-tv(1.6) * 3.2) + lp(nz(1.6), 200) * np.exp(-tv(1.6) * 6) * 3, db(-8)); add(at("history", "stirbt") - .1, pluck(587.3, 2.5), db(-23))
for k, f in enumerate((392., 440., 523.3, 587.3, 523.3, 440., 392., 440.)): add(T["old1901"][0] + .4 + k * 2.05, pluck(f, 3.4), db(-28), .25 if k % 2 else -.25)
# work
for a, k_, p in ((.3, "renew", -.5), (1.4, "renew", .4), (2.5, "renew", -.2), (1.2, "aux", .3)): add(T[k_][0] + a, clank(rng.uniform(.8, 1.3)), db(-24), p)
add(T["renew"][0] + 1.9, ratchet(7), db(-21), .3); add(at("work", "Hilfskonstruktionen") - .1, groan(1.4, 70), db(-27)); add(at("work", "Krallen"), clank(.62), db(-13)); add(at("work", "Krallen"), stamp(), db(-13))
# night
add(T["nightWide"][0] + .2, bell_ := (np.sin(2 * np.pi * 220 * tv(4)) + .4 * np.sin(2 * np.pi * 441 * tv(4))) * np.exp(-tv(4) * 1.1), db(-25), -.4); beat(T["crew"][0], T["removing"][0], 72, db(-14)); add(T["crew"][0] + .7, ratchet(4), db(-21), .3)
for j in range(3): a = T["removing"][0] + .35 + j * ((D("removing") - 1.1) / 3); add(a, clank(1.0 - .1 * j), db(-15), .3 - .3 * j); add(a + .12, pluck(880 + 110 * j, .7), db(-26))
add(T["oneLeft"][0] + .3, boom(2., 42), db(-6)); add(T["oneLeft"][0] + .3, clank(.55), db(-14)); beat(T["oneLeft"][0], T["release"][0], 80, db(-11)); add(at("night", "26"), stamp(), db(-9)); add(at("night", "26"), clank(.7), db(-17))
add(J["free"], stamp(), db(-5)); add(J["free"], click(1200), db(-10)); add(J["free"] + .05, pluck(659.3, 1.2), db(-24))
# ride
train("station", [.1, .5], -15, 120, 300); train("dark", [.6, 1.1], -12, 310, 335); train("approach", [.7, .6], -16, 320, 330); train("inside", [.8, .8], -16, 325, 330, True); train("cab", [.7, .9], -15, 330, 345, True); train("clawNear", [.4, .9], -12, 335, 380)
beat(T["inside"][0], T["cab"][0], 78, db(-13)); beat(T["cab"][0], T["impact"][0] + .3, 104, db(-9)); a, b = T["cab"][0], T["impact"][0] + .42; x = tv(b - a); q = x / x[-1]; r = np.sin(2 * np.pi * np.cumsum(170 + 330 * q ** 2) / SR) + .6 * np.sin(2 * np.pi * np.cumsum(256 + 500 * q ** 2) / SR); add(a, lp(r, 2400) * q ** 2.2, db(-20))
# crash: hit, tearing metal, groan, then nothing before the water
h = T["impact"][0] + .42; add(h, boom(3., 38), db(9)); add(h, clank(.42), db(4)); add(h, clank(.8), db(-7), -.4); add(h + .09, clank(1.3), db(-10), .4); add(h, bp(nz(2.2), 1200, 7000) * np.exp(-tv(2.2) * 1.9) * (.6 + .4 * np.abs(lp(nz(2.2), 28, 2)) * 18), db(-9)); add(h + .5, groan(2.4, 88), db(-12)); add(T["tilt"][0] + .5, clank(.5), db(-10), .3); add(T["tilt"][0] + .4, groan(2.6, 62), db(-9)); add(T["fall"][0] + .1, groan(1.9, 48), db(-10)); add(T["fall"][0] + .5, whoosh(1.7), db(-5)); add(T["tilt"][0] + 1.5, clank(.7), db(-13), -.4)
# toll, rescue, investigation
def bell(f=196.): x = tv(6.); return (np.sin(2 * np.pi * f * x) + .4 * np.sin(2 * np.pi * f * 2.003 * x) + .2 * np.sin(2 * np.pi * f * 2.99 * x)) * np.exp(-x * .8)
add(at("toll", "sterben") - .2, bell(), db(-14)); add(at("toll", "47") - .1, bell(261.6), db(-18))
d = D("rescue") + .6; x = tv(d); f = np.where((x % 1.5) < .75, 435., 580.); s = lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .5, 1100) * env(len(x), 1., 1.2); add(T["rescue"][0], s, db(-34), .5); river("rescue", -29)
notes = [220., 261.6, 329.6, 293.7, 246.9, 220., 196., 220.]; a, b = T["how"][0], T["back"][0] - .3; c = a + .5; k = 0
while c < b: add(c, click(2400 if k % 2 else 1900), db(-27), -.3 if k % 2 else .3); (k % 2 == 0) and add(c + .5, pluck(notes[(k // 2) % 8]), db(-29), rng.uniform(-.3, .3)); c += 1; k += 1
add(at("how", "nicht") + .7, stamp(), db(-8))
for i in range(4): add(at("how", "Sie") + .1 + i * .2, clank(.8 + .12 * i), db(-19 + i)); add(at("how", "Sie") + .1 + i * .2, pluck([880, 988, 1175, 1319][i], .7), db(-32))
for k in ("s1", "clue2", "s3", "xray", "court1"): add(T[k][0] + .3, paper(), db(-21)); add(T[k][0] + .1, boom(1.8), db(-15))
beat(at("s1", "großem"), T["s1"][1], 110, db(-14)); add(at("s2", "Wer") + .1, stamp(), db(-15)); add(J["stampFree"] + .05, stamp(), db(-6)); add(T["clue3b"][0], clank(.55), db(-13)); train("clue3b", [.2, .45], -18, 320, 340); add(J["noTest"], stamp(), db(-8)); train("xray", [.4, .4], -24, 320, 322)
def gavel(): return stamp() + lp(nz(.5), 900) * np.exp(-tv(.5) * 45) * 1.4
for a, g in ((at("court", "verurteilt"), -8), (at("court", "freigesprochen"), -11), (J["annul"], -4), (J["annul"] + .16, -9), (J["sentence"], -8)): add(a, gavel(), db(g))
for k in ("title", "renew", "aux", "approach", "how", "s1", "clue2", "s3", "xray", "court1", "duty", "back", "memorial"): add(T[k][0] - .4, whoosh(.9), db(-21), rng.uniform(-.4, .4))
train("back", [.5, .8], -18, 300, 315); train("today", [.4, .7], -21, 420, 460)
for k, f in enumerate((392., 440., 523.3, 587.3)): add(T["back"][0] + .7 + k * 1.5, pluck(f, 3.6), db(-27), .2 if k % 2 else -.2)
add(at("end", "Hundert"), clank(.55), db(-17)); beat(at("end", "Sind") - .2, J["endVoice"] + .1, 60, db(-14)); add(J["endVoice"] + .35, bell(147.), db(-13))
for k, f in enumerate((392., 329.6, 293.7, 261.6)): add(T["memorial"][0] + .9 + k * 1.3, pluck(f, 4.5), db(-26))
# silences: after the flash, before and after the water line
def mute(a, b, f):
    i, j, k = int(a * SR), int(b * SR), int(f * SR)
    for ch in (L, R): ch[i:i + k] *= np.linspace(1, 0, k); ch[i + k:j] = 0
mute(T["black1"][0], T["ripples"][0] + .05, .03); river("ripples", -25); mute(T["black"][0] - .5, T["toll"][0] + .05, .5); add(T["black1"][0] + .02, np.sin(2 * np.pi * 3150 * tv(2.4)) * np.exp(-tv(2.4) * 1.3), db(-43))
k = int(2.2 * SR); L[-k:] *= np.linspace(1, 0, k); R[-k:] *= np.linspace(1, 0, k)

# ---- voice: place with the added gaps, duck the bed
sr, v = wavfile.read("out/wuppertal/audio/voice.wav"); assert sr == SR; v = v.astype(float) / 32768
out = np.zeros(N); src = 0.; vt = J["lead"]; G = [(g["after"], g["add"]) for g in J["gaps"]]
for i, c in enumerate([g[0] for g in G] + [len(v) / SR]):
    ch = v[int(src * SR):int(c * SR)]; j = int(vt * SR); out[j:j + len(ch)] += ch[: N - j]; vt += c - src + (G[i][1] if i < len(G) else 0); src = c
vr = np.sqrt(np.mean(out[np.abs(out) > .01] ** 2)); e = np.sqrt(lp(out ** 2, 8, 2).clip(0)); e /= e.max(); duck = np.clip(sosfiltfilt(butter(2, 3, "low", fs=SR, output="sos"), 1 - .8 * np.clip(e * 5, 0, 1)), .15, 1); bed = np.stack([L, R], 1); bed = np.tanh(bed / np.abs(bed).max() * 2.4) / 2.4
bed *= vr / np.sqrt(np.mean(bed ** 2)) * db(-4.5); mix = bed * duck[:, None] + out[:, None]; mix /= np.abs(mix).max() / .9; wavfile.write("out/wuppertal/mix.wav", SR, (mix * 32767).astype(np.int16)); print("mix.wav", round(N / SR, 2), "s")
