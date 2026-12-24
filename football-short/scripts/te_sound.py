"""Synthesised sound design for Teneriffa 1977 (no samples): jet engines, wet rollout, fog wind, flight-deck and tower ambience, radio clicks,
the heterodyne squeal, distant bomb, riser, tail scrape, black silence, investigation bed, bell. Quoted radio calls of the narrator get a radio filter.
Reads out/teneriffa/cuts.json + voice.wav -> out/teneriffa/mix.wav (48 kHz stereo).   usage: python3 scripts/te_sound.py"""
import json, re, numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt
from scipy.io import wavfile
SR = 48000; J = json.load(open("out/teneriffa/cuts.json")); TOT = J["total"]; N = int((TOT + 0.2) * SR)
L = np.zeros(N); R = np.zeros(N); rng = np.random.default_rng(1977)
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
for k, v in dict(hookTwo=.7, hookRunway=.75, hookFog=.8, hookDeck=.6, hookRush=1, flash=0, title=.5, map=.45, klm=.35, pan=.35, both=.35, airport=.4, towerExt=.55, apron=.45, fogRoll=.65, taxiK=.6, turnK=.6, taxiP=.65, blindTower=.6, blindPlanes=.75, ctlRoute=.65, levers=.8, fo=.8, ctlOkay=.8, panRolls=.85, squeal=.7, speed=.9, engineer=.8, captain=.7, lights=.9, panTurn=1, rotate=1, liftoff=1, black=0, toll=.4, how=.45, s1=.5, s2=.5, s3=.5, clue4a=.5, clue4b=.4, clue4c=.35, modern=.3, crewNow=.3, memorial=.35).items(): lvl[int(T[k][0] * SR):int(T[k][1] * SR)] = v
lvl = lp(lvl, 0.8, 2); dr = .5 * np.sin(2 * np.pi * 41.2 * t) + .32 * np.sin(2 * np.pi * 61.7 * t + .4 * np.sin(.3 * t)) + .16 * np.sin(2 * np.pi * 82.7 * t); pad = (dr + lp(hp(rng.standard_normal(N), 160), 800) * .22) * lvl; L += pad * db(-17); R += np.roll(pad, 260) * db(-17)

# ---- engines, rolling, wind, rooms
def jet(d, f0, f1, g, buzz=.12):
    n = int(d * SR); q = np.linspace(0, 1, n); ph = 2 * np.pi * np.cumsum(f0 + (f1 - f0) * q) / SR
    whine = np.sin(ph) + .5 * np.sin(2.02 * ph + .4) + .2 * np.sin(3.05 * ph); saw = lp(np.sign(np.sin(ph * .11)) * 1.0, 700)
    return (lp(rng.standard_normal(n), 260) * 2.6 + bp(rng.standard_normal(n), 400, 3200) * .8 + whine * .07 + saw * buzz) * (np.broadcast_to(np.asarray(g, float), (n,)) if np.ndim(g) == 0 else np.interp(q, np.linspace(0, 1, len(g)), g))
def on(k, f0, f1, g, lev, a=.12, r=.15, pan=0, buzz=.06):
    x = jet(D(k) + .12, f0, f1, g, buzz); add(T[k][0] - .04, x * env(len(x), a, r), db(lev), pan)
def wind(k, lev, lo=150, hi=900):
    n = int(D(k) * SR); x = bp(rng.standard_normal(n), lo, hi) * (.6 + .4 * np.sin(np.arange(n) / SR * 1.3 + rng.uniform(0, 6))) * env(n, .3, .3); add(T[k][0], x, db(lev), rng.uniform(-.3, .3))
def room(k, lev, deck=True):
    d = D(k) + .06; x = (lp(nz(d), 240) * 1.6 + (.28 * np.sin(2 * np.pi * 400 * tv(d)) * .3 + .3 * np.sin(2 * np.pi * 98 * tv(d)) if deck else .1 * np.sin(2 * np.pi * 50 * tv(d)))) ; add(T[k][0], x * env(len(x), .06, .06), db(lev))
for k in ("hookTwo", "hookRunway", "hookFog"): on(k, 900, 930, .5, -20)
for k in ("hookTwo", "hookRunway", "hookFog", "title", "towerExt", "blindPlanes", "memorial"): wind(k, -23)
on("hookRush", 1500, 2600, [.12, .25, .5, 1.0], -5, .1, .02); on("klm", 1100, 1050, [.4, .7, .6], -17); on("pan", 1180, 1150, .7, -17); on("both", 700, 680, .3, -24); on("fogRoll", 1000, 1050, [.2, .6], -20); wind("fogRoll", -17, 120, 1400)
on("taxiK", 1100, 1050, [.5, .8], -16); on("turnK", 1200, 1300, .6, -17); on("panRolls", 1050, 1080, [.5, .8], -15); on("speed", 1700, 2300, [.6, 1], -7, .03, .03, buzz=.2)
on("levers", 900, 1900, [.1, .2, .8], -14, .05, .05); on("fo", 1900, 2100, [.5, .6], -19); on("engineer", 2300, 2500, .5, -17, buzz=.12); on("captain", 2500, 2600, .5, -17, buzz=.12)
on("panTurn", 1400, 2400, [.5, 1], -9, .03, .03, buzz=.2); on("rotate", 2500, 2700, 1, -6, .02, .02, buzz=.22); on("liftoff", 2600, 2900, [.7, 1, 1.4], -4, .02, 0, buzz=.24)
on("modern", 1900, 1500, [.5, 1, .5, .2], -15, .3, .8)
for k in ("hookDeck", "levers", "fo", "engineer", "captain", "lights", "clue4a", "clue4b", "clue4c", "crewNow"): room(k, -19)
for k in ("blindTower", "ctlRoute", "ctlOkay"): room(k, -24, False)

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
for a in (T["hookRunway"][0], T["hookFog"][0]): add(a, boom(1.6), db(-10))
beat(T["hookDeck"][0] + .2, T["hookRush"][0], 70, db(-13)); add(J["hit"] - 1.1, whoosh(1.1), db(-7)); add(J["hit"], boom(3.2, 42), db(0))
for i in range(15): add(T["hookRush"][0] + D("hookRush") * i / 15, click(2100), db(-23), .2 if i % 2 else -.2)
add(T["title"][0] + .5, boom(2.6, 50), db(-10)); add(J["bomb"], boom(2.8, 52), db(-3)); add(J["bomb"], bp(nz(1.2), 200, 2400) * np.exp(-tv(1.2) * 7), db(-12)); add(at("bomb", "Los"), click(1500), db(-18))
for k in ("map", "klm", "airport", "apron", "taxiK", "taxiP", "squeal", "toll", "how", "s1", "s2", "s3", "clue4a", "modern", "crewNow", "memorial"): add(T[k][0] - .4, whoosh(.9), db(-21), rng.uniform(-.4, .4))
add(at("airport", "kein") + .1, stamp(), db(-8)); add(T["apron"][0] + 1.0, stamp(), db(-10)); add(at("full", "muss"), whoosh(1.1), db(-16)); add(at("taxi", "verpasst"), stamp(), db(-10)); add(at("route", "Eine") + .35, stamp(), db(-7))
beat(T["blindPlanes"][0], T["ctlRoute"][0], 72, db(-13)); beat(T["levers"][0], T["fo"][1], 84, db(-12)); beat(T["engineer"][0], T["captain"][1], 92, db(-11)); beat(T["lights"][0], T["panTurn"][0], 110, db(-9)); beat(T["clue4a"][0] + .4, T["clue4b"][1], 60, db(-17))
# radio: key clicks + static around the calls, the squeal
sq = J["squeal"]
def call(a, b): add(a - .13, click(1500), db(-13)); add(a - .1, static(b - a + .2), db(-29)); add(b + .08, static(.12, 1.6), db(-22))
Q = [(at("route", "Wir"), max(x["end"] for x in W if x["seg"] == "route")), (at("okay", "Okay"), [x["end"] for x in W if x["seg"] == "okay" and "Sie" in x["text"]][-1]), (at("okay", "Wir"), max(x["end"] for x in W if x["seg"] == "okay")), (at("squeal", "Okay"), max(x["end"] for x in W if x["seg"] == "squeal"))]
for a, b in Q: call(a, b)
d = J["okay"] - sq - .1; x = tv(d); f = 2550 + 160 * np.sin(2 * np.pi * 1.1 * x) + 40 * np.sin(2 * np.pi * 31 * x); tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * (.7 + .3 * np.sin(2 * np.pi * 57 * x)); e = env(len(x), .03, .05) * np.interp(x, [0, .9, d], [1, .55, .5]); add(sq, tone * e, db(-20)); add(sq, static(d), db(-20))
c = at("s3", "Pfeifen"); x = tv(1.1); add(c, np.sin(2 * np.pi * np.cumsum(2550 + 120 * np.sin(7 * x)) / SR) * env(len(x), .05, .5), db(-29))
# riser into the lights and the collision that is never shown
a, b = T["lights"][0], J["black"]; x = tv(b - a); q = x / x[-1]; r = np.sin(2 * np.pi * np.cumsum(180 + 360 * q ** 2) / SR) + .6 * np.sin(2 * np.pi * np.cumsum(271 + 540 * q ** 2) / SR); add(a, lp(r, 2400) * q ** 2.2, db(-21)); add(b - 1.4, whoosh(1.4), db(-8))
a = T["rotate"][0] + .75; d = T["rotate"][1] + .9 - a; n = int(d * SR); x = bp(rng.standard_normal(n), 1500, 6500) * (.6 + .4 * np.abs(lp(rng.standard_normal(n), 30, 2)) * 18) + .3 * np.sin(2 * np.pi * np.cumsum(1900 + 260 * np.sin(np.arange(n) / SR * 5)) / SR); add(a, x * env(n, .04, .3), db(-13), -.3); add(a, lp(nz(.6), 200) * np.exp(-tv(.6) * 7), db(-5))
# investigation bed
notes = [220., 261.6, 329.6, 293.7, 246.9, 220., 196., 220.]; a, b = T["how"][0], T["clue4b"][0]; c = a + .5; k = 0
while c < b: add(c, click(2400 if k % 2 else 1900), db(-27), -.3 if k % 2 else .3); (k % 2 == 0) and add(c + .5, pluck(notes[(k // 2) % 8]), db(-29), rng.uniform(-.3, .3)); c += 1; k += 1
add(at("how", "nicht") + .72, stamp(), db(-8))
for i in range(4): add(at("how", "Sie") + .1 + i * .2, stamp(), db(-13 + i)); add(at("how", "Sie") + .1 + i * .2, pluck([880, 988, 1175, 1319][i], .7), db(-32))
for k in ("s1", "s2", "s3", "clue4a"): add(T[k][0] + .3, paper(), db(-21)); add(T[k][0] + .1, boom(1.8), db(-15))
for w_ in (at("s2", "Wir"), at("s2", "Wir", 1), at("s3", "löschten"), at("s1", "Druck")): add(w_, stamp(), db(-14))
for k, f in enumerate((392., 440., 523.3, 587.3, 523.3, 440.)): add(T["modern"][0] + 1 + k * 2.1, pluck(f, 3.6), db(-27), .2 if k % 2 else -.2)
for k, f in enumerate((392., 329.6, 293.7, 261.6)): add(T["memorial"][0] + 1 + k * 2.6, pluck(f, 4.5), db(-26))
def bell(f=196.): x = tv(6.); return (np.sin(2 * np.pi * f * x) + .4 * np.sin(2 * np.pi * f * 2.003 * x) + .2 * np.sin(2 * np.pi * f * 2.99 * x)) * np.exp(-x * .8)
add(at("toll", "583") - .4, bell(), db(-14)); add(at("toll", "61") - .1, bell(261.6), db(-18)); add(at("end", "583") - .3, bell(), db(-15)); add(max(x["end"] for x in W) + .5, bell(147.), db(-15))
# the last line belongs to the voice alone: the roar falls away before "Es reicht nicht"
i, j = int((at("lift", "Es") - .45) * SR), int(at("lift", "Es") * SR)
for ch in (L, R): ch[i:j] *= np.linspace(1, .16, j - i); ch[j:int(J["black"] * SR)] *= .16
# silences
def mute(a, b, f):
    i, j, k = int(a * SR), int(b * SR), int(f * SR)
    for ch in (L, R): ch[i:i + k] *= np.linspace(1, 0, k); ch[i + k:j] = 0
mute(J["black"], T["toll"][0] - .1, .015); add(J["black"] + .02, boom(2.2, 34), db(-9)); add(J["black"] + .1, np.sin(2 * np.pi * 3150 * tv(1.8)) * np.exp(-tv(1.8) * 1.6), db(-42))
k = int(2.5 * SR); L[-k:] *= np.linspace(1, 0, k); R[-k:] *= np.linspace(1, 0, k)

# ---- voice: place with the added gaps, mute the stray click, radio filter on the quoted calls
sr, v = wavfile.read("out/teneriffa/audio/voice.wav"); assert sr == SR; v = v.astype(float) / 32768; v[int(103.5 * SR):int(104.08 * SR)] = 0
out = np.zeros(N); src = 0.; vt = J["lead"]; G = [(g["after"], g["add"]) for g in J["gaps"]]
for i, c in enumerate([g[0] for g in G] + [len(v) / SR]):
    ch = v[int(src * SR):int(c * SR)]; j = int(vt * SR); out[j:j + len(ch)] += ch[: N - j]; vt += c - src + (G[i][1] if i < len(G) else 0); src = c
rad = np.tanh(sosfiltfilt(butter(3, [420, 3300], "band", fs=SR, output="sos"), out) * 5) / 2.6; m = np.zeros(N)
for a, b in Q: m[int((a - .03) * SR):int((b + .06) * SR)] = 1
m = np.clip(sosfiltfilt(butter(2, 25, "low", fs=SR, output="sos"), m), 0, 1); vr = np.sqrt(np.mean(out[np.abs(out) > .01] ** 2)); rr = np.sqrt(np.mean(rad[(m > .9) & (np.abs(rad) > .01)] ** 2)); out = out * (1 - .8 * m) + rad * m * .8 * vr / rr
e = np.sqrt(lp(out ** 2, 8, 2).clip(0)); e /= e.max(); duck = np.clip(sosfiltfilt(butter(2, 3, "low", fs=SR, output="sos"), 1 - .8 * np.clip(e * 5, 0, 1)), .15, 1); bed = np.stack([L, R], 1); bed = np.tanh(bed / np.abs(bed).max() * 2.4) / 2.4
bed *= vr / np.sqrt(np.mean(bed ** 2)) * db(-4.5); mix = bed * duck[:, None] + out[:, None]; mix /= np.abs(mix).max() / .9; wavfile.write("out/teneriffa/mix.wav", SR, (mix * 32767).astype(np.int16)); print("mix.wav", round(N / SR, 2), "s; radio calls:", [(round(a, 1), round(b, 1)) for a, b in Q])
