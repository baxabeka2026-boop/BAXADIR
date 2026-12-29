"""Synthesised sound design for Kaprun 2000 (no samples): mountain wind, heater hum, funicular, crowd murmur, fire, hydraulic hiss, brake, power loss, dull blows, siren, helicopter,
steel door, investigation bed, gavel, bell, camera shutter for the real photos. No screams. Reads out/kaprun/cuts.json + audio/voice.wav -> out/kaprun/mix.wav (48 kHz stereo). usage: python3 scripts/ka_sound.py"""
import json, os, re, numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt
from scipy.io import wavfile
SR = 48000; J = json.load(open("out/kaprun/cuts.json")); TOT = J["total"]; N = int((TOT + 0.2) * SR)
L = np.zeros(N); R = np.zeros(N); rng = np.random.default_rng(2000)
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



MUSIC = int(os.environ.get("MUSIC", "0"))  # the owner wants no background music (2026-12-29): no notes, no drone, heartbeat only in the hook and in the second before
# ---- drone bed with a level per scene
t = np.arange(N) / SR; lvl = np.full(N, 0.4)
for k, v in dict(blumenPhoto=.4, oldCar=.3, talPhoto=.25, platform2=.25, bergungPhoto=.5, wrackPhoto=.7, drachenPhoto=.5, torPhoto=.3, mauerPhoto=.2, bandPhoto=.2, sumPhoto=.4, callFire=.95, fistsB=.9, fists2=.9, adviceB=.7, advice2=.8, mountIn=.5, fleeB=.9, nothing=.45, sinceIn=.35, hornPhoto=.2, herbstPhoto=.2, skiPhoto=.2, ortPhoto=.2, timelapse=.2, tafelPhoto=.25, courtPhoto=.35, heilPhoto=.35, todayPhoto=.25, topPhoto=.5, hookHome=.6, hookCab=.8, hookPhoto=.7, hookHole=.9, hookTwelve=1, black0=0, title=.5, glacier=.25, through=.4, bahn=.25, compare=.25, cable=.3, winch=.4, bridge=.25, lineMap=.4, tube=.7, newCars=.3, cabNew=.45, platform=.2, boarding=.2, depart=.35, ends=.45, cabEmpty=.75, smoke20=.75, inSmoke=.8, ahead=.8, holePhoto=.9, ahead2=.9, swallow=1, black1=0, fireStart=.8, hose=1, fireGrow=1, brake=1, deep=.6, cabTop=.7, doors=.8, black=.6, fists=.95, window=.9, twelve=.95, advice=.8, chimney=.5, daylight=.45, free=.15, engine=.5, helis=.45, flee=.7, rope=.6, counter=.7, topDoor=.75, topSmoke=.7, toll=.35, how=.45, ruled=.6, word=.45, since=.25, closed=.35, memorial=.25, memIn=.2, memPhoto=.2, items=.6, ask=.8, end=.35).items():
    if k in T: lvl[int(T[k][0] * SR):int(T[k][1] * SR)] = v
lvl = lp(lvl, 0.8, 2); dr = MUSIC * .5 * np.sin(2 * np.pi * 41.2 * t) + MUSIC * .32 * np.sin(2 * np.pi * 61.7 * t + .4 * np.sin(.3 * t)) + MUSIC * .16 * np.sin(2 * np.pi * 82.4 * t); pad = (dr + lp(hp(rng.standard_normal(N), 160), 800) * .2) * lvl; L += pad * db(-17); R += np.roll(pad, 260) * db(-17)

# ---- ambiences per cut
def bed_(k, x, lev, a=.15, r=.15, wide=True):
    x = x * env(len(x), a, r)
    if wide: add(T[k][0], x, db(lev), -.35); add(T[k][0], np.roll(x, 7000), db(lev), .35)
    else: add(T[k][0], x, db(lev))
nn = lambda k: int((D(k) + .12) * SR)
def wind(k, lev, f=480): n = nn(k); g = .55 + .45 * np.clip(lp(rng.standard_normal(n), .7, 2) * 160, -1, 1); bed_(k, (bp(rng.standard_normal(n), 120, f) * 1.6 + bp(rng.standard_normal(n), 600, 1900) * .25) * g, lev, .3, .3)
def heater(k, lev): n = nn(k); x = np.arange(n) / SR; bed_(k, .5 * np.sin(2 * np.pi * 100 * x) + .22 * np.sin(2 * np.pi * 200 * x + .5) + .08 * np.sin(2 * np.pi * 412 * x) + bp(rng.standard_normal(n), 300, 2600) * .8, lev, .06, .06, False)
def train(k, g, lev, tun=False):
    """funicular: no motor, wheels and rollers on steel, humming rope"""
    n = nn(k); q = np.linspace(0, 1, n); x = np.arange(n) / SR; y = lp(rng.standard_normal(n), 230) * 2.4 + bp(rng.standard_normal(n), 500, 1700) * .35 + .12 * np.sin(2 * np.pi * 147 * x + 2 * np.sin(2 * np.pi * 3.1 * x)) + .07 * np.sin(2 * np.pi * 221 * x)
    if tun: y = y + .5 * np.roll(y, 2600) + .3 * np.roll(y, 5900)
    y = y * np.interp(q, np.linspace(0, 1, len(g)), g); bed_(k, y, lev, .08, .1); c = .2
    while c < D(k) - .15: add(T[k][0] + c, lp(nz(.1), 700) * np.exp(-tv(.1) * 45), db(lev + 5) * np.interp(c / D(k), np.linspace(0, 1, len(g)), g), .2); c += .47
def crowd(k, lev):
    n = nn(k); o = np.zeros(n)
    for v in range(9): f = rng.uniform(260, 900); o += bp(rng.standard_normal(n), f, f * 1.5) * np.clip(lp(rng.standard_normal(n), rng.uniform(3, 5), 2) * 60, 0, 1.6)
    bed_(k, o * .5, lev, .3, .3)
def fire(k, g, lev):
    n = nn(k); q = np.linspace(0, 1, n); e = np.interp(q, np.linspace(0, 1, len(g)), g); x = lp(rng.standard_normal(n), 330) * 2.6 * (.75 + .25 * np.clip(lp(rng.standard_normal(n), 6, 2) * 50, -1, 1)) + bp(rng.standard_normal(n), 700, 3200) * .22
    for _ in range(int(D(k) * 16)): i = rng.integers(0, max(1, n - 1500)); c = bp(rng.standard_normal(1400), 1600, 7000) * np.exp(-np.arange(1400) / 1400 * rng.uniform(6, 14)) * rng.uniform(.4, 2.6); x[i:i + 1400] += c
    bed_(k, x * e, lev, .1, .12)
def groan(d, f=95): n = int(d * SR); x = np.arange(n) / SR; ph = 2 * np.pi * np.cumsum(f * (1 + .35 * np.sin(2 * np.pi * .7 * x) + .5 * lp(rng.standard_normal(n), 3, 2) * 30)) / SR; return lp(np.sign(np.sin(ph)) * .5 + np.sin(2.7 * ph) * .4, 1400) * env(n, .15, .3)
def clank(f=1.): d = 1.1; x = tv(d); return sum(np.sin(2 * np.pi * f * h * x + h) * np.exp(-x * (5 + i * 2.2)) / (i + 1) for i, h in enumerate((412, 893, 1377, 2210, 3140, 4450))) + bp(nz(d), 1200, 6000) * np.exp(-x * 60) * .7
def hall(x, d=1.8):
    """tunnel echo"""
    o = np.zeros(len(x) + int(d * SR)); o[:len(x)] += x
    for i in range(1, 9): j = int(.13 * i * SR * (1 + .07 * i % .11)); y = lp(x, 2600 / i ** .6) * .5 * .72 ** i; m = max(0, min(len(x), len(o) - j)); o[j:j + m] += y[:m]
    return o
def dull(): x = tv(.28); return np.sin(2 * np.pi * (120 - 60 * x) * x) * np.exp(-x * 26) + bp(nz(.28), 180, 900) * np.exp(-x * 34) * 1.1
# ---- hits, risers, whooshes, ticks
def thump(): x = tv(.35); return np.sin(2 * np.pi * (55 - 25 * x) * x) * np.exp(-x * 14)
def beat(a, b, bpm, g):
    if not MUSIC and a > T["black1"][0]: return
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
def pluck(f, d=3.): x = tv(d); return x * 0 if not MUSIC else sum(np.sin(2 * np.pi * f * h * x) * np.exp(-x * (1.2 + h * .8)) / h for h in (1, 2, 3, 4))


def shutter(): c = click(2600); o = np.zeros(int(.2 * SR)); o[:len(c)] += c * 1.4; j = int(.075 * SR); o[j:j + len(c)] += click(1500) * 1.1; return o
def bell(f=196.): x = tv(6.); return (np.sin(2 * np.pi * f * x) + .4 * np.sin(2 * np.pi * f * 2.003 * x) + .2 * np.sin(2 * np.pi * f * 2.99 * x)) * np.exp(-x * .8)
def gavel(): return stamp() + lp(nz(.5), 900) * np.exp(-tv(.5) * 45) * 1.4
def hits(l, x, g): [add(a, x(), db(g)) for a in l]

for k, lv in dict(title=-21, glacier=-19, through=-22, cable=-22, winch=-34, bridge=-25, deep=-22, helis=-24, closed=-20, memorial=-25, end=-23, free=-23, lineMap=-32).items(): wind(k, lv)
for k, lv in dict(hookHome=-21, hookCab=-22, cabNew=-25, cabEmpty=-19, oilLines=-26, cabAgain=-22, items=-25).items(): heater(k, lv)
for k, g, lv, u in (("hookHole", [.6, 1.1, .5], -15, False), ("bahn", [.5, .7], -20, False), ("bridge", [.5, .6], -22, False), ("depart", [.05, .3, .8], -16, False), ("ends", [.7, .7], -19, False), ("smoke20", [.7, .8], -19, False), ("inSmoke", [.7, .8], -19, False), ("ahead", [.7, .8], -18, False), ("ahead2", [.8, 1.], -17, False), ("swallow", [.8, 1.1, 1.3, .8], -13, True), ("how", [.4, .4], -27, False), ("fireStart", [.6, .6], -20, True), ("hose", [.6, .6], -20, True), ("fireGrow", [.7, .7], -18, True), ("brake", [.9, .7, .1, 0], -14, True)): train(k, g, lv, u)
for k, lv in dict(platform=-22, boarding=-20, inSmoke=-23).items(): crowd(k, lv)
for k, g, lv in (("hookTwelve", [.6, 1.1], -14), ("fireStart", [.15, .7, 1.], -15), ("hose", [.8, 1.3], -13), ("fireGrow", [1., 1.5], -10), ("window", [.5, .7], -20), ("twelve", [.9, .5], -16), ("advice", [.5, .5], -21), ("pass", [.9, 1.2, .5], -14), ("ask", [1., .5, .2], -17), ("doors", [.1, .25], -24), ("callFire", [.7, .9], -14), ("flee", [.4, .3], -21), ("fleeB", [.6, .1], -18)): fire(k, g, lv)
# hook
add(.02, boom(2.4, 42), db(-7)); add(.02, click(900), db(-6)); add(at("hook", "nicht"), stamp(), db(-6)); add(at("hook", "Trotzdem") - .9, whoosh(.9), db(-14)); beat(T["hookCab"][0], T["hookPhoto"][0], 76, db(-11))
add(T["hookPhoto"][0], shutter(), db(-3)); add(T["hookPhoto"][0], boom(1.8, 48), db(-10)); add(T["hookHole"][0], boom(3., 38), db(-3)); beat(at("hook", "Nur"), T["black0"][0], 96, db(-9)); add(T["black0"][0] - 1.1, whoosh(1.1), db(-9))
# photos: a shutter each time
for k, g in (("newCars", -6), ("holePhoto", -6), ("memOut", -11), ("memPhoto", -11), ("hornPhoto", -8), ("herbstPhoto", -11), ("skiPhoto", -11), ("courtPhoto", -9), ("heilPhoto", -9), ("todayPhoto", -10), ("topPhoto", -9), ("ortPhoto", -9), ("timelapse", -11), ("blumenPhoto", -13), ("oldCar", -8), ("talPhoto", -9), ("bergungPhoto", -10), ("wrackPhoto", -7), ("drachenPhoto", -8), ("torPhoto", -10), ("mauerPhoto", -10)):
    if k in T: add(T[k][0], shutter(), db(g))
add(at("bahn", "die") - .05, shutter(), db(-6)); add(at("ahead", "schwarzes"), boom(2.2, 40), db(-7))
# line and trains
add(T["title"][0] + .4, boom(2.8, 46), db(-9)); add(at("glacier", "Er"), whoosh(1.4), db(-15)); add(at("glacier", "mitten"), boom(2., 44), db(-12)); add(at("bahn", "Stahlseil"), hall(clank(.45)), db(-20))
n = nn("winch"); x = np.arange(n) / SR; bed_("winch", .5 * np.sin(2 * np.pi * 58 * x) + .3 * np.sin(2 * np.pi * 87 * x + np.sin(2 * np.pi * 1.1 * x)) + lp(rng.standard_normal(n), 300) * 1.2, -18); c = .3
while c < D("winch") - .2: add(T["winch"][0] + c, clank(.5), db(-31), .2); c += .62
add(at("line", "drei") - .5, whoosh(1.6), db(-18)); add(at("line", "Ohne"), stamp(), db(-13)); add(at("line", "Ohne", 1), stamp(), db(-13)); add(at("cars", "kleine"), click(1300), db(-10)); add(at("cars", "kleine") + .05, pluck(440, 2), db(-25))
for k, f in enumerate((329.6, 392., 440., 493.9, 440., 392., 329.6, 293.7, 329.6, 392.)): add(T["glacier"][0] + .6 + k * 1.45, pluck(f, 3.4), db(-28), .25 if k % 2 else -.25)
for k, f in enumerate((392., 493.9, 587.3, 493.9, 440., 392.)): add(T["platform"][0] + .5 + k * 1.7, pluck(f, 3.2), db(-28), .25 if k % 2 else -.25)
add(at("board", "Die"), clank(.8), db(-15)); add(at("board", "Die") + .35, bp(nz(.5), 900, 5000) * np.exp(-tv(.5) * 7), db(-22)); add(at("board", "Der") - .1, clank(.4), db(-14)); add(at("ends", "Er"), boom(1.8, 44), db(-9))
# the smoke, the last second
beat(T["cabEmpty"][0], T["ahead"][0], 66, db(-14)); beat(T["ahead"][0], at("ahead", "Das"), 84, db(-11)); add(at("smoke", "20"), boom(1.6, 48), db(-11)); add(at("smoke", "Eine"), stamp(), db(-12)); add(at("smoke", "Eine", 1), stamp(), db(-12)); beat(at("ahead", "Das"), at("ahead", "Dann"), 54, db(-6)); add(at("ahead", "Dann") - .6, whoosh(1.5), db(-6)); add(at("ahead", "verschluckt") + .2, boom(3.2, 36), db(-2))
# fire, oil, brake
a = at("fire", "platzen"); add(a, dull(), db(0)); add(a, clank(.9), db(-14)); h_ = at("fire", "Hydrauliköl"); d = max(1., T["hose"][1] - h_); add(h_, hp(bp(nz(d), 1500, 7500), 1200) * env(int(d * SR), .02, .3) * (.8 + .2 * np.sin(2 * np.pi * 13 * tv(d))), db(-15)); add(T["fireGrow"][0], boom(2.4, 38), db(-5)); a = at("fire", "Sie"); d = 2.6; x = tv(d); f = 1900 - 700 * x / d; sq = (np.sin(2 * np.pi * np.cumsum(f) / SR) + .6 * np.sin(2 * np.pi * np.cumsum(f * 1.51) / SR)) * (.6 + .4 * np.abs(lp(nz(d), 30, 2)) * 14) * np.exp(-x * 1.1) * env(len(x), .06, .5); add(a, hall(sq), db(-23)); add(a + .1, groan(2.2, 70), db(-14)); add(a + d - .5, hall(clank(.4)), db(-9)); add(a + d - .5, boom(2.4, 40), db(-7)); add(at("fire", "Rund"), pluck(196, 4), db(-20))
# the call, then no contact; darkness
for i in range(3): add(T["cabTop"][0] + .5 + i * .28, np.sin(2 * np.pi * 1150 * tv(.13)) * env(int(.13 * SR), .01, .02), db(-23))
add(at("call", "Warum") - .1, static(.35), db(-27)); add(at("call", "angehalten") + .3, static(.3), db(-28)); a = at("call", "Dann"); add(a, static(1.3), db(-19)); add(at("call", "bricht") + .3, click(800), db(-5))
a, b = T["black"][0], at("dark", "fällt"); n = int((b - a) * SR); x = np.arange(n) / SR; add(a, (lp(np.sign(np.sin(2 * np.pi * 50 * x)), 1800) * .4 + hp(rng.standard_normal(n), 2000) * .15) * (np.repeat(rng.random(n // 2400 + 1), 2400)[:n] > .4) * env(n, .02, .01), db(-18)); add(b, hall(stamp()), db(-3)); add(b, click(600), db(-3)); x = tv(2.2); add(b + .05, np.sin(2 * np.pi * np.cumsum(90 * np.exp(-x * 1.4)) / SR) * np.exp(-x * 1.2), db(-13))
c = T["fists"][0] + .4; b = at("fists", "Nothämmer") - .2
while c < b: add(c, hall(dull(), .7), db(rng.uniform(-15, -8)), rng.uniform(-.6, .6)); c += rng.uniform(.16, .5)
beat(T["fists"][0], b, 92, db(-13)); add(at("fists", "Nothämmer"), stamp(), db(-7)); a = at("window", "gibt"); add(a, hall(dull()), db(1)); add(a, bp(nz(.7), 1800, 8000) * np.exp(-tv(.7) * 9), db(-11)); beat(T["twelve"][0], T["advice"][1], 70, db(-14)); add(at("window", "Nach"), boom(1.8, 46), db(-12)); add(at("window", "Oder"), boom(1.8, 40), db(-12)); add(at("choice", "Nach"), stamp(), db(-6)); add(at("choice", "Nach"), boom(2.6, 40), db(-6))
# chimney
for w, g in (("Heiße", -15), ("zieht", -15)): d = 2.2; add(at("chimney", w) - .2, whoosh(d), db(g), .3 if w == "Heiße" else -.3)
add(at("chimney", "Kamin"), stamp(), db(-8)); add(at("chimney", "Oberhalb"), boom(2., 44), db(-13)); add(at("chimney", "Unterhalb"), pluck(587.3, 2.6), db(-22))
c = T["pass"][0] + .3
while c < T["daylight"][1] - .4: add(c, hall(clank(1.6) * .35 + np.pad(dull(), (0, int(1.1 * SR) - int(.28 * SR)))[:int(1.1 * SR)], .8), db(-22), rng.uniform(-.3, .3)); c += .58
beat(T["pass"][0], T["daylight"][0], 88, db(-12)); a, b = T["daylight"][0], T["free"][0] + .6; x = tv(b - a); q = x / x[-1]; add(a, MUSIC * sum(np.sin(2 * np.pi * f * x) for f in (293.7, 440., 587.3)) * q ** 1.6 * env(len(x), .3, .4), db(-27)); wind("daylight", -29)
for k, f in enumerate((587.3, 493.9, 440.)): add(T["free"][0] + .3 + k * .9, pluck(f, 4), db(-23))
# rescue
d = D("engine") + 1.2; x = tv(d); f = np.where((x % 1.5) < .75, 435., 580.); add(T["engine"][0] - .2, lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .5, 1500) * env(len(x), .4, 1.3), db(-27), -.3)
n = nn("helis"); x = np.arange(n) / SR; bed_("helis", (lp(rng.standard_normal(n), 420) * 2.6 + .4 * np.sin(2 * np.pi * 66 * x)) * (.35 + .65 * np.maximum(0, np.sin(2 * np.pi * 11.5 * x)) ** 2), -13, .5, .8)
beat(T["flee"][0], at("flee", "Der") + 1.2, 58, db(-12)); add(at("flee", "Der"), boom(3.4, 34), db(-6)); add(at("counter", "steht"), hall(clank(.45)), db(-10)); add(at("counter", "steht"), boom(2.2, 42), db(-8)); add(at("counter", "Auch"), bell(147.), db(-17)); add(at("top", "automatisch"), hall(clank(.35)), db(-5)); add(at("top", "automatisch"), boom(2., 46), db(-7)); add(at("top", "geöffnet") - .3, groan(1.4, 60), db(-19)); add(at("top", "Der") - .3, whoosh(2.4), db(-13)); add(at("top", "Drei"), bell(165.), db(-18))
add(at("toll", "155") - .1, bell(), db(-12)); [add(at("toll", w), boom(1.6, 50), db(-15)) for w in ("92", "37", "die")]; add(at("toll", "Zwölf") - .1, bell(261.6), db(-17))
# investigation bed
notes = [220., 261.6, 329.6, 293.7, 246.9, 220., 196., 220.]; a, b = T["how"][0], T["since"][0] - .3; c = a + .5; k = 0
while c < b: add(c, click(2400 if k % 2 else 1900), db(-27), -.3 if k % 2 else .3); (k % 2 == 0) and add(c + .5, pluck(notes[(k // 2) % 8]), db(-29), rng.uniform(-.3, .3)); c += 1; k += 1
for k in ("order", "oilLines", "silence", "word", "manual", "court", "two"): add(T[k][0] + .3, paper(), db(-21)); add(T[k][0] + .1, boom(1.8), db(-15))
for i in range(5): add(T["strip"][0] + .3 + i * .26, clank(1.4 + .1 * i), db(-24), rng.uniform(-.3, .3))
hits([at("s1", "nicht"), at("s1", "erloschen"), at("s3", "ausgeschlossen"), at("s4", "Fahrzeug")], stamp, -7); hits([at("s3", "Kein"), at("s3", "Kein", 1), at("s3", "Keine"), at("s3", "Keine", 1)], stamp, -10); add(at("s4", "Fahrzeug"), boom(2.4, 42), db(-8)); add(at("s4", "kein", 1), whoosh(.7), db(-12)); add(at("s4", "sondern"), stamp(), db(-11)); add(at("s4", "er") + .3, stamp(), db(-7)); add(at("s2", "Reste"), boom(2., 46), db(-11))
hits([at("court", "16", 1), at("heil", "niemand")], gavel, -5); hits([at("heil", "keinen"), at("heil", "Falsch")], stamp, -13); add(at("since", "Gesetz") - .05, gavel(), db(-11))
for k, f in enumerate((329.6, 392., 493.9)): add(at("since", ("Brandmelder", "automatische", "Verbindung")[k]), pluck(f, 3), db(-21))
for k in ("through", "lineMap", "chimney", "rope", "how", "order", "oilLines", "silence", "word", "court", "two", "since", "memorial"): add(T[k][0] - .4, whoosh(.9), db(-21), rng.uniform(-.4, .4))
# memorial, question, end
for k, f in enumerate((329.6, 293.7, 246.9, 293.7, 329.6, 392., 329.6, 293.7, 246.9, 220.)): add(T["memorial"][0] + .4 + k * 1.35, pluck(f, 4.5), db(-24), .25 if k % 2 else -.25)
hits([at("sum", "Ein"), at("sum", "Ein", 1), at("sum", "Ein", 2)], stamp, -12); add(at("sum", "Zusammen"), boom(3., 38), db(-7)); beat(T["ask"][0], at("ask", "In") - .3, 60, db(-10)); add(at("ask", "In") - 1.2, whoosh(1.2), db(-13)); add(at("ask", "gelaufen") + .45, bell(147.), db(-11)); e = T["end"][0]
for k, f in enumerate((329.6, 293.7, 246.9, 220., 246.9, 220.)): add(e + .8 + k * 1.9, pluck(f, 4.8), db(-25))
def mute(a, b, f):
    i, j, k = int(a * SR), int(b * SR), int(f * SR)
    for ch in (L, R): ch[i:i + k] *= np.linspace(1, 0, k); ch[i + k:j] = 0
mute(T["black0"][0], T["title"][0] - .02, .03); mute(T["black1"][0] + .1, T["fireStart"][0] - .02, .1); mute(T["fleeB"][1] - 1.1, T["rope"][0] - .05, .7)
k = int(2.2 * SR); L[-k:] *= np.linspace(1, 0, k); R[-k:] *= np.linspace(1, 0, k)

import os
if not os.path.exists("out/kaprun/audio/voice.wav"): bed = np.stack([L, R], 1); bed = np.tanh(bed / np.abs(bed).max() * 2.4) / 2.4; print("no voice yet: bed only, NaN", np.isnan(bed).any()); wavfile.write("out/kaprun/bed.wav", SR, (bed / np.abs(bed).max() * .9 * 32767).astype(np.int16)); raise SystemExit
# ---- voice: place with the added gaps, duck the bed
sr, v = wavfile.read("out/kaprun/audio/voice.wav"); assert sr == SR; v = v.astype(float) / 32768
out = np.zeros(N); src = 0.; vt = J["lead"]; G = [(g["after"], g["add"]) for g in J["gaps"]]
for i, c in enumerate([g[0] for g in G] + [len(v) / SR]):
    ch = v[int(src * SR):int(c * SR)]; j = int(vt * SR); out[j:j + len(ch)] += ch[: N - j]; vt += c - src + (G[i][1] if i < len(G) else 0); src = c
vr = np.sqrt(np.mean(out[np.abs(out) > .01] ** 2)); e = np.sqrt(lp(out ** 2, 8, 2).clip(0)); e /= e.max(); duck = np.clip(sosfiltfilt(butter(2, 3, "low", fs=SR, output="sos"), 1 - .8 * np.clip(e * 5, 0, 1)), .15, 1); bed = np.stack([L, R], 1); bed = np.tanh(bed / np.abs(bed).max() * 2.4) / 2.4
bed *= vr / np.sqrt(np.mean(bed ** 2)) * db(-4.5); mix = bed * duck[:, None] + out[:, None]; mix /= np.abs(mix).max() / .9; wavfile.write("out/kaprun/mix.wav", SR, (mix * 32767).astype(np.int16)); print("mix.wav", round(N / SR, 2), "s")
