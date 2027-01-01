"""Synthesised sound design for the level crossing film (no samples, no music): evening wind, idling engine and its death, starter attempts, hazard relay, warning bell, barrier motor, rails singing, the train, horn,
brake squeal, impact, breaking barrier, doors, steps, phone, camera shutter for the real photos. Reads out/bahn/cuts.json + audio/voice.wav -> out/bahn/mix.wav (48 kHz stereo). usage: python3 scripts/bu_sound.py"""
import json, os, re, numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt
from scipy.io import wavfile
SR = 48000; J = json.load(open("out/bahn/cuts.json")); TOT = J["total"]; N = int((TOT + 0.2) * SR)
L = np.zeros(N); R = np.zeros(N); rng = np.random.default_rng(26)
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
    x = x[: max(0, N - i)]; L[i:i + len(x)] += x * g * (1 - max(0, pan)); R[i:i + len(x)] += x * g * (1 + min(0, pan))
C = J["cuts"]; T = {c["id"]: (c["from"], (C[i + 1]["from"] if i + 1 < len(C) else TOT)) for i, c in enumerate(C)}; D = lambda k: T[k][1] - T[k][0]; Q = J["cue"]
W = J["words"]; cl = lambda s: re.sub(r"[^\w-]", "", s)
def at(seg, w, n=0): return [x["start"] for x in W if x["seg"] == seg and cl(x["text"]).startswith(w)][n]
nn = lambda a, b: int((b - a) * SR)
def bed(a, b, x, lev, fa=.15, fr=.15, wide=True):
    x = x * env(len(x), fa, fr)
    if wide: add(a, x, db(lev), -.35); add(a, np.roll(x, 7000), db(lev), .35)
    else: add(a, x, db(lev))
# ---------------------------------------------------------------- ambiences
def wind(a, b, lev, f=480): n = nn(a, b); g = .55 + .45 * np.clip(lp(rng.standard_normal(n), .7, 2) * 160, -1, 1); bed(a, b, (bp(rng.standard_normal(n), 120, f) * 1.6 + bp(rng.standard_normal(n), 600, 1900) * .22) * g, lev, .3, .3)
def room(a, b, lev): n = nn(a, b); bed(a, b, lp(rng.standard_normal(n), 260) * 2 + bp(rng.standard_normal(n), 400, 900) * .1, lev, .1, .1)
def engine(a, b, lev, rpm0=850, rpm1=850, dead=False):
    n = nn(a, b); f = np.interp(np.linspace(0, 1, n), [0, 1], [rpm0, rpm1]) / 30; x = np.arange(n) / SR
    if dead: k = np.clip((x - (b - a - .55)) / .5, 0, 1); f = f * (1 - .75 * k); am = (1 - k) * (1 - .5 * k * (np.sin(2 * np.pi * 9 * x) > 0))
    else: am = 1
    p = 2 * np.pi * np.cumsum(f) / SR; y = np.sin(p) + .6 * np.sin(2 * p + .4) + .35 * np.sin(3 * p) + .2 * np.sin(4.5 * p); bed(a, b, (lp(np.tanh(y * 1.3), 420) + bp(rng.standard_normal(n), 200, 900) * .12 * (1 + np.sin(p))) * am, lev, .04, .02 if dead else .1, False)
def hazard(a, b, lev, ph=0.):
    """relay of the hazard lights, 1.5 Hz"""
    c = a + .05 + ph
    while c < b - .05: add(c, click(2300), db(lev)); add(c + .33, click(1500), db(lev - 3)); c += .667
def click(f=1800): x = tv(.03); return bp(nz(.03), f * .6, f * 1.6) * np.exp(-x * 170)
def bell_(a, b, lev, pan=.25):
    """electric warning bell at the crossing, 2 strokes a second"""
    c = a
    while c < b - .1: x = tv(.5); add(c, (np.sin(2 * np.pi * 1180 * x) + .55 * np.sin(2 * np.pi * 2090 * x + 1) + .3 * np.sin(2 * np.pi * 3260 * x)) * np.exp(-x * 11) + bp(nz(.5), 2000, 6000) * np.exp(-x * 120) * .5, db(lev), pan); c += .43
def boom_motor(a, b, lev): n = nn(a, b); x = np.arange(n) / SR; bed(a, b, .5 * np.sin(2 * np.pi * 118 * x + .6 * np.sin(2 * np.pi * 6 * x)) + .25 * np.sin(2 * np.pi * 236 * x) + bp(rng.standard_normal(n), 300, 1500) * .3, lev, .12, .1, False); add(b - .05, clank(.7), db(lev + 4))
def rails(a, b, g0, g1, lev):
    """rails singing ahead of a train"""
    n = nn(a, b); x = np.arange(n) / SR; g = np.linspace(g0, g1, n) ** 1.5; y = bp(rng.standard_normal(n), 2200, 2700) * 1.2 + bp(rng.standard_normal(n), 3600, 4300) * .8 + .1 * np.sin(2 * np.pi * 2450 * x + 3 * np.sin(2 * np.pi * 5 * x)); bed(a, b, y * g * (.7 + .3 * np.clip(lp(rng.standard_normal(n), 9, 2) * 40, -1, 1)), lev, .2, .03)
def train(a, b, g, lev, far=False):
    """electric train: rolling roar, traction hum, joints; g = loudness curve"""
    n = nn(a, b); q = np.linspace(0, 1, n); x = np.arange(n) / SR; G = np.interp(q, np.linspace(0, 1, len(g)), g); y = lp(rng.standard_normal(n), 210) * 2.8 + bp(rng.standard_normal(n), 350, 1400) * .5 + .14 * np.sin(2 * np.pi * 233 * x + .5 * np.sin(2 * np.pi * 2 * x)) + .08 * np.sin(2 * np.pi * 466 * x)
    if not far: y += bp(rng.standard_normal(n), 1800, 5200) * .2
    else: y = lp(y, 520)
    bed(a, b, y * G, lev, .06, .05)
def horn(d=1.2): x = tv(d); return lp(sum(np.tanh(2.2 * np.sin(2 * np.pi * f * x + i)) for i, f in enumerate((370., 660., 372.5))) * .33, 3200) * env(len(x), .05, .18)
def squeal(d, f0=2900, f1=1500): x = tv(d); f = np.linspace(f0, f1, len(x)) * (1 + .01 * np.sin(2 * np.pi * 6 * x)); p = 2 * np.pi * np.cumsum(f) / SR; return (np.sin(p) + .5 * np.sin(1.52 * p) + .25 * np.sin(2.01 * p)) * (.6 + .4 * np.clip(lp(nz(d)[:len(x)], 14, 2) * 30, -1, 1)) * env(len(x), .12, .3) + bp(nz(d)[:len(x)], 900, 5000) * .3 * env(len(x), .05, .3)
def starter(d=.75): x = tv(d); g = (np.sin(2 * np.pi * 9.5 * x) * .5 + .5) ** .6; return (bp(nz(d), 250, 1600) * .8 + lp(np.sign(np.sin(2 * np.pi * (78 + 10 * np.sin(2 * np.pi * 9.5 * x)) * x)), 900) * .5) * g * env(len(x), .02, .06)
def clank(f=1.): d = 1.1; x = tv(d); return sum(np.sin(2 * np.pi * f * h * x + h) * np.exp(-x * (5 + i * 2.2)) / (i + 1) for i, h in enumerate((412, 893, 1377, 2210, 3140, 4450))) + bp(nz(d), 1200, 6000) * np.exp(-x * 60) * .7
def thump(): x = tv(.35); return np.sin(2 * np.pi * (55 - 25 * x) * x) * np.exp(-x * 14)
def boom(d=2.5, f=46): x = tv(d); return np.sin(2 * np.pi * (f - 16 * x / d) * x) * np.exp(-x * 2.2) + lp(nz(d)[:len(x)], 300) * np.exp(-x * 6) * .6
def whoosh(d=.9):
    n = int(d * SR); x = rng.standard_normal(n); o = np.zeros(n); m = n // 48
    for i in range(0, n, m): f = 300 + 3300 * i / n; o[i:i + m] = bp(x[i:i + m], f * .7, f * 1.3)
    return o * np.sin(np.pi * np.linspace(0, 1, n)) ** 2
def stamp(): x = tv(.5); return np.sin(2 * np.pi * (90 - 40 * x) * x) * np.exp(-x * 16) + bp(nz(.5), 200, 2000) * np.exp(-x * 40) * .6
def shutter(): c = click(2600); o = np.zeros(int(.2 * SR)); o[:len(c)] += c * 1.4; j = int(.075 * SR); o[j:j + len(c)] += click(1500) * 1.1; return o
def paper(): n = int(.35 * SR); return bp(rng.standard_normal(n), 800, 6000) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2
def crash(d=3.2, slow=1.):
    """sheet metal, glass, debris; slow < 1 stretches it"""
    d = d / slow ** .5; x = tv(d); k = slow ** .7; y = np.sin(2 * np.pi * (70 - 30 * np.minimum(1, x)) * x) * np.exp(-x * 5 * k) * 1.5 + lp(nz(d), 900) * np.exp(-x * 7 * k) * 2.2 + bp(nz(d), 700, 5000) * np.exp(-x * 5 * k) * 1.1
    for _ in range(46): i = int(rng.uniform(.02, d * .6) ** 1.3 * SR); c = clank(rng.uniform(.6, 2.4))[: int(.5 * SR)]; c = c[: max(0, len(y) - i)]; y[i:i + len(c)] += c * rng.uniform(.05, .3) * np.exp(-i / SR * 1.2)
    for _ in range(160): i = int(rng.uniform(.03, d * .75) * SR); c = bp(nz(.03), 4000, 12000) * np.exp(-tv(.03) * 190); c = c[: max(0, len(y) - i)]; y[i:i + len(c)] += c * rng.uniform(.1, .8) * np.exp(-i / SR * 1.4)
    return np.tanh(y * .8) * env(len(y), .002, .5)
def snap(): x = tv(1.); y = bp(nz(1.), 900, 6500) * np.exp(-x * 26) * 1.5 + np.sin(2 * np.pi * (150 - 70 * x) * x) * np.exp(-x * 18) * 1.2; c = clank(1.9)[: int(.6 * SR)]; i = int(.09 * SR); y[i:i + len(c)] += .35 * c; return y
def door(): x = tv(.5); return np.sin(2 * np.pi * (110 - 60 * x) * x) * np.exp(-x * 20) * 1.2 + bp(nz(.5), 300, 2600) * np.exp(-x * 30) + np.pad(click(1200), (0, len(x)))[: len(x)] * .9
def step(f=1.): x = tv(.16); return lp(nz(.16), 700 * f) * np.exp(-x * 34) * 1.3 + bp(nz(.16), 1200, 5200) * np.exp(-x * 45) * .5
def steps(a, b, lev, rate=2.9, pan=0.):
    c = a; k = 0
    while c < b - .08: add(c, step(rng.uniform(.8, 1.2)), db(lev + rng.uniform(-2, 1)), pan + (.12 if k % 2 else -.12)); c += 1 / rate; k += 1
def breath(a, b, lev): 
    c = a
    while c < b - .5: n = int(.42 * SR); add(c, bp(rng.standard_normal(n), 700, 2600) * np.sin(np.pi * np.linspace(0, 1, n)) ** 1.6, db(lev)); c += .62
def beat(a, b, bpm, lev, bpm1=None):
    c = a
    while c < b - .2: add(c, thump(), db(lev)); add(c + .22, thump(), db(lev - 5)); c += 60 / (bpm + ((bpm1 or bpm) - bpm) * (c - a) / max(.01, b - a))
def tick(a, b, lev):
    """one dry tick for every second the clock bar passes"""
    last = None
    for T_, s in J["clock"]:
        if a <= T_ < b:
            k = int(s + 1e-6)
            if last is not None and k != last: add(T_, click(2000 if k % 2 else 1700), db(lev + (3 if k >= 18 else 0)))
            last = k
        else: last = None
# ---------------------------------------------------------------- wind under everything outdoors
OUT = "stuckTop farLight yellowBehind orbit golm golm2 driveDay mgWide mgWide2 mgTrain mgSafe rewind bue air contact air2 gelb rot stop boomUp boomDown closed eight hitCut speed dist steel topTrack freeze radar radarStop halfTop halfNight trainPov err3 err4 mine leave go gate brk brkTop solve after brk2 out4 way runCam hit2 way2 phone noLight again r1 r8 r12 rRun r18 r26 r27 back1 back2 back3 ruleA ruleB eight2 ruleC gold goldRail goldDrive end".split()
for k in OUT:
    if k in T: wind(T[k][0] - .05, T[k][1] + .1, -23 if k not in ("air", "air2", "dist", "rewind", "again") else -20)
for k in "dash face handle pedal insideH pov mgWheel insideC insideM cabPov cab300 err1 err2 head dead no2 noBag kid r0 final gas".split():
    if k in T: room(T[k][0] - .03, T[k][1] + .05, -25)
e0 = Q["engineOff"]
# ---- hook: the engine dies, the hazard relay, the bell, the train
engine(0, e0 + .55, -12, dead=True); add(e0 + .5, clank(.5), db(-24)); add(e0 + .6, boom(2.2, 42), db(-8)); hazard(T["stuckTop"][0], T["pov"][1], -25)
add(at("hook", "Ampel"), click(900), db(-8)); add(at("hook", "Ampel"), boom(1.6, 50), db(-10)); bell_(at("hook", "Ampel") + .1, T["handle"][0], -33); bell_(T["orbit"][0], T["pov"][1], -36)
add(at("hook", "Ab"), stamp(), db(-7)); tick(at("hook", "Ab"), T["blackT"][0], -15); beat(at("hook", "Ab"), T["blackT"][0], 76, -13, 118)
add(T["handle"][0] + .12, door(), db(-9)); engine(T["pedal"][0], T["pedal"][1], -19, 900, 2600); add(T["orbit"][0] - .3, whoosh(.9), db(-15)); rails(T["insideH"][0], T["pov"][1], .1, 1.1, -25); train(T["pov"][0], T["pov"][1], [.06, .12, .3, .8], -13); add(T["pov"][1] - 1.45, horn(1.4), db(-15), -.15); add(T["blackT"][0], boom(3., 36), db(-4))
# ---- Potsdam, Moenchengladbach: restrained, no impact sound in Potsdam
train(T["mapP"][0] - .6, T["golmPhoto"][0] + .6, [.0, .4, .5, .0], -24, True); engine(T["driveDay"][0], T["driveDay"][1], -24, 1500, 1700); hazard(T["mgWide"][0], T["mgPhoto"][0], -29); engine(T["mgWheel"][0] + .2, T["mgWheel"][0] + 1.5, -19, 1900, 2300); engine(T["mgWheel"][0] + 1.9, T["mgWheel"][0] + 3.6, -18, 2100, 2700)
n = int(1.3 * SR); add(T["mgWheel"][0] + 2.1, bp(rng.standard_normal(n), 1200, 4200) * env(n, .1, .2), db(-19)); steps(T["mgWide2"][0], T["mgWide2"][1], -19, 2.0); rails(T["mgTrain"][0], T["mgHit"][0], .1, .8, -28); train(T["mgTrain"][0], Q["mgHit"], [.1, .3, .7], -14); add(T["mgTrain"][0] + .5, horn(1.3), db(-17), .2); train(Q["mgHit"], T["mgSafe"][0] + 1.6, [.8, .5, .05], -14); add(Q["mgHit"], crash(2.6), db(-3)); add(Q["mgHit"], boom(3., 38), db(-4)); add(Q["mgHit"] + .3, squeal(2.2), db(-21))
# ---- contact and clock
train(at("contact", "Kontakt") - .8, T["contact"][0], [.1, .35], -19, True); train(T["contact"][0], T["contact"][1], [.3, 1., .5], -10); add(at("contact", "darüber") + .1, click(1100), db(-4)); add(at("contact", "darüber") + .1, boom(1.8, 48), db(-8)); add(at("contact", "Uhr") - .05, click(900), db(-7)); add(T["air"][0] - .3, whoosh(1.1), db(-17)); add(T["rewind"][0], whoosh(1.4), db(-14))
add(at("clock", "Gelb"), click(900), db(-5)); add(at("clock", "Gelb"), boom(1.7, 50), db(-9)); add(at("clock", "Rot"), click(900), db(-5)); add(at("clock", "Rot"), boom(1.7, 46), db(-8)); tick(at("clock", "Gelb"), T["blackC"][0], -14); bell_(at("clock", "Gelb") + .15, T["realCar"][0], -32); bell_(T["insideC"][0], T["hitCut"][1], -33)
engine(T["stop"][0], T["stop"][0] + 1.7, -19, 1700, 850); n = int(.7 * SR); add(T["stop"][0] + .6, bp(rng.standard_normal(n), 700, 2600) * env(n, .1, .4), db(-20)); boom_motor(T["boomDown"][0] + .1, T["realBoom"][1], -25); boom_motor(T["closed"][0], at("clock", "unten"), -26); hazard(T["boomUp"][0], T["realCar"][0], -28); hazard(T["insideC"][0], T["hitCut"][1], -27)
rails(T["closed"][0], T["hitCut"][1], .05, 1.3, -23); train(T["eight"][0], T["hitCut"][1], [.05, .1, .3, 1.3], -9); beat(T["eight"][0], T["hitCut"][0], 84, -9, 130); add(T["hitCut"][0] + .1, horn(1.75), db(-9), -.1); add(T["hitCut"][0] - .3, whoosh(.9), db(-14)); beat(T["insideM"][0], T["insideM"][1], 84, -14); hazard(T["insideM"][0], T["insideM"][1], -27)
# ---- the driver's view, braking
train(T["cabPov"][0], T["cabPov"][1], [.35, .35], -16); train(T["speed"][0], T["speed"][1], [.4, .6, .5], -13); [add(at("speed", "44") + i * .55, click(1300), db(-12)) for i in range(4)]; add(at("speed", "1100"), stamp(), db(-12)); add(at("speed", "350"), stamp(), db(-9)); engine(T["brake"][0] + .2, at("brake", "Vollbremsung"), -24, 2400, 2400); n = int(.9 * SR); add(at("brake", "Vollbremsung"), bp(rng.standard_normal(n), 600, 2400) * np.linspace(1, 0, n) ** .7, db(-16)); add(at("brake", "40"), stamp(), db(-10)); train(at("brake", "schwerer") - .1, T["steel"][0], [.5, .4, .2], -16); add(at("brake", "schwerer") + .2, squeal(2.4, 2500, 1300), db(-27)); add(at("brake", "1000"), stamp(), db(-8))
train(T["steel"][0], T["topTrack"][1], [.6, .6, .5, .5], -14); add(at("brake", "bremst") - .1, squeal(2.1), db(-20)); train(T["cab300"][0], T["spark"][1], [.35, .45, .6], -14); add(at("calc", "300") - .1, horn(1.1), db(-14)); add(at("calc", "sofort"), stamp(), db(-14)); add(at("calc", "sofort") + .1, squeal(T["curve"][0] - at("calc", "sofort") + .6, 3000, 2200), db(-26)); add(at("calc", "rund"), stamp(), db(-7)); beat(T["curve"][0], T["freeze"][0], 92, -13)
# ---- the crash
add(T["freeze"][0], boom(2.6, 40), db(-6)); add(at("crash", "eineinhalb") - .1, click(1200), db(-9)); n = nn(at("crash", "paar"), at("crash", "paar") + 1.3); q = tv(1.3); [add(at("crash", "paar") + i * .035, click(1500 + i * 25), db(-21)) for i in range(36)]
train(T["test"][0], T["test"][1], [.3, .7, .4], -18); add(T["test"][0] + .36 * D("test"), crash(1.5), db(-9)); [add(at("crash", w), stamp(), db(-13)) for w in ("Knautschzone", "Airbag", "Gurt")]; train(T["hit"][0], Q["hit"], [.4, 1.2], -11); add(T["hit"][0] + .05, horn(.95), db(-10)); add(Q["hit"], crash(3., .6), db(1)); add(Q["hit"], boom(3.4, 34), db(0)); train(Q["hit"], T["schranke"][0] + .3, [1., .6, .1], -12)
# ---- technology
n = nn(*T["radar"]); [add(T["radar"][0] + .6 + i * .9, np.sin(2 * np.pi * 1420 * tv(.07)) * env(int(.07 * SR), .005, .03), db(-28)) for i in range(int((D("radar") - .6) / .9))]; train(T["radarStop"][0], T["radarStop"][1], [.4, .2, .05], -17); add(T["radarStop"][0] + .2, squeal(1.9, 2200, 1100), db(-27)); add(at("tech", "keine", 1), stamp(), db(-11)); hazard(T["halfNight"][0], T["halfNight"][1], -26); bell_(T["halfNight"][0], T["halfNight"][1], -34); rails(T["halfNight"][0], T["kommt"][0], .1, .7, -28); add(T["kommt"][0] - .5, horn(1.3), db(-21)); train(T["kommt"][0], T["trainPov"][1], [.15, .4, 1.3], -14); add(T["trainPov"][1] - .02, boom(2.4, 38), db(-7))
# ---- mistakes
E1 = [at("errs", "startet", i) + .1 for i in range(3)] + [at("errs", "Drei") + .3, at("errs", "vier") + .5, at("errs", "die", 2) + .35]; [add(a, starter(.5 if i < 5 else .9), db(-10)) for i, a in enumerate(E1)]; [add(at("errs", "Fehler", i), stamp(), db(-9)) for i in (1, 2, 3, 4)]; tick(T["err1"][0], T["err1"][1], -13); beat(T["err1"][0], T["err4"][1], 80, -15, 124); bell_(T["err1"][0], T["err4"][1], -36); rails(T["err2"][0], T["err4"][1], .1, .9, -29); n = int(.5 * SR); add(at("errs", "Tasche") - .1, paper(), db(-14)); [add(T["err3"][0] + .4 + i * .9, bp(nz(.5), 150, 700) * np.sin(np.pi * np.linspace(0, 1, n)), db(-15)) for i in range(3)]; add(at("errs", "bleibt"), whoosh(1.1), db(-11)); hazard(T["mine"][0], T["mine"][1], -25); steps(T["leave"][0], T["leave"][1], -20, 1.9)
# ---- gas
add(at("ask", "Raus"), stamp(), db(-7)); add(at("ask", "Gas"), stamp(), db(-7)); add(T["ask"][0] + .05, boom(2.6, 42), db(-8)); a = at("ask", "Fährt") + .45; add(a - .45, starter(.5), db(-11)); engine(a, T["ask"][1] + .05, -15, 700, 950); engine(T["gas"][0], T["gas"][1], -12, 950, 3200); engine(T["go"][0], T["go"][0] + .5, -14, 1400, 2600); engine(T["go"][0] + .45, T["go"][1], -11, 2400, 4200); engine(T["gate"][0], T["gate"][1], -15, 900, 1900); bell_(T["gate"][0], T["gate"][1], -32); beat(T["gate"][0], T["brk"][0], 96, -11); engine(T["brk"][0], Q["brk"] + .2, -9, 2600, 4200); add(Q["brk"], snap(), db(3)); add(Q["brk"], boom(1.8, 48), db(-4)); engine(Q["brk"] + .1, T["brkTop"][1], -12, 3600, 4400); add(T["brkTop"][0] + .25, snap(), db(-5))
add(at("really", "Sollbruchstelle") - .05, click(1000), db(-7)); add(at("really", "Sollbruchstelle") - .05, boom(1.6, 50), db(-11)); hazard(T["after"][0], T["after"][1], -24); engine(T["after"][0], T["after"][1], -24, 850, 850); engine(T["head"][0], T["head"][1], -20, 850, 850); beat(T["head"][0], T["head"][1], 84, -13); engine(T["brk2"][0], Q["brk2"] + .1, -12, 2400, 4000); add(Q["brk2"], snap(), db(1)); add(Q["brk2"], boom(1.8, 46), db(-6)); add(at("really", "nicht", 2) - .1, stamp(), db(-8))
# ---- out
add(at("out", "nicht") + .05, starter(.8), db(-9)); q = at("out", "Raus") - .1; [add(q + d, door(), db(-7 - i), (-.4, .4, -.3, .3)[i]) for i, d in enumerate((0, .12, .2, .28))]; [add(at("out", w), stamp(), db(-6)) for w in ("Raus", "Sofort", "Alle")]; steps(q + .6, T["out4"][1], -15, 6.5); add(T["no2"][0] + .35, stamp(), db(-6)); steps(T["way"][0] + 1.2, T["way"][1], -24, 2.6); steps(T["runCam"][0], T["runCam"][1], -12, 5.6); breath(T["runCam"][0], T["runCam"][1], -24); rails(T["runCam"][0], T["runCam"][1], .2, .8, -28); add(at("where", "schräg") - .3, whoosh(1.2), db(-13))
train(T["hit2"][0], Q["hit2"], [.15, .4, 1.2], -12); add(Q["hit2"] - 1.5, horn(1.5), db(-11)); add(Q["hit2"], crash(3.2, .7), db(0)); add(Q["hit2"], boom(3.4, 34), db(-1)); train(Q["hit2"], T["way2"][0] + .6, [1., .8, .4, .1], -12); add(Q["hit2"] + .4, squeal(3.), db(-22)); add(T["way2"][0] + .3, whoosh(1.1), db(-14))
# ---- phone
for i, (a, b) in enumerate(((697, 1209), (697, 1209), (697, 1336))): x = tv(.14); add(at("phone", ("Eins", "eins", "zwei")[i]) - .02, (np.sin(2 * np.pi * a * x) + np.sin(2 * np.pi * b * x)) * env(len(x), .01, .02), db(-22))
x = tv(1.); add(at("phone", "zwei") + .35, np.sin(2 * np.pi * 425 * x) * env(len(x), .02, .03), db(-29)); breath(T["phone"][0], at("phone", "Sag"), -27); hazard(T["phone"][0], T["phone"][1], -33)
add(at("phone", "Erst", 2), stamp(), db(-11)); add(at("phone", "Dann", 1), stamp(), db(-11))
# ---- the same 26 seconds
add(T["again"][0], whoosh(1.4), db(-12)); add(at("again", "26"), boom(2.4, 42), db(-8)); add(at("replay", "Gelb"), click(900), db(-5)); add(at("replay", "Gelb"), boom(1.7, 50), db(-8)); tick(T["r0"][0], T["r27"][0], -13); add(at("replay", "Startversuch") + .1, starter(.95), db(-8)); add(at("replay", "Raus") - .15, door(), db(-5)); steps(at("replay", "Raus") + .4, T["r8"][0], -14, 3.2); steps(T["r8"][0], T["r8"][1], -15, 2.6); steps(T["r12"][0], T["rRun"][0], -14, 3.); steps(T["rRun"][0], T["rRun"][1], -12, 3.); breath(T["r12"][0], T["r18"][0] + 2.5, -25)
bell_(at("replay", "Gelb") + .2, T["r26"][0], -35); boom_motor(T["r12"][0] + .1, T["rRun"][0], -27); hazard(T["r8"][0], T["r18"][0], -31); beat(T["r0"][0], T["r26"][0], 76, -14, 128); rails(T["rRun"][0], Q["r26"], .05, 1.2, -25); train(T["r18"][0], Q["r26"], [.02, .06, .2, .5, 1.3], -10); add(Q["r26"] - 2.6, horn(2.2), db(-12), -.3); add(Q["r26"], crash(3.4), db(2)); add(Q["r26"], boom(3.6, 32), db(0)); train(Q["r26"], T["r27"][0] + 2.4, [1.2, .9, .5, .1], -11); add(Q["r26"] + .5, squeal(3.), db(-20))
# ---- Moenchengladbach again, rules
steps(T["back1"][0], T["back1"][1], -19, 1.9); steps(T["back2"][0], T["back2"][0] + 2.4, -19, 1.9); train(T["rb"][0], T["back3"][1], [.5, .3, .1, 0], -19); add(T["rb"][0], squeal(3.2, 2300, 900), db(-29)); [add(at("rules", w), stamp(), db(-8)) for w in ("Erstens", "Zweitens", "Drittens")]; engine(T["ruleA"][0], T["ruleA"][1], -26, 850, 850); add(at("rules", "Gelb"), click(900), db(-6)); engine(T["ruleB"][0], T["ruleB"][0] + 2.4, -20, 1700, 850); bell_(at("rules", "Gelb") + .2, T["ruleB"][1], -32); rails(T["eight2"][0], T["eight2"][1], .2, .8, -27); train(T["eight2"][0], T["eight2"][1], [.1, .2, .4], -15); train(T["realTrain"][0], T["realTrain"][1], [.6, .9, .7, .2], -14); train(T["ruleC"][0], T["ruleC"][1], [.2, 1., .8], -12); bell_(T["ruleC"][0], T["ruleC"][1], -32)
# ---- harmless, the question, the end: birds and wind, then the engine idles in front of the barrier
for k in ("gold", "goldRail", "goldDrive"):
    for _ in range(int(D(k) * 2)): d = rng.uniform(.06, .14); x = tv(d); f = rng.uniform(3200, 5200); add(rng.uniform(T[k][0], T[k][1] - .2), np.sin(2 * np.pi * (f + rng.uniform(-900, 900) * x / d) * x) * np.sin(np.pi * x / d) ** 2, db(-33), rng.uniform(-.7, .7))
engine(T["goldDrive"][0], T["goldDrive"][1], -21, 1500, 1700); add(at("harm", "Und"), boom(2.8, 38), db(-9)); engine(T["final"][0], T["final"][1] + .3, -17, 850, 850); bell_(T["final"][0], T["final"][1], -33); beat(at("final", "Der"), at("final", "Gas") + .6, 76, -11, 116); rails(at("final", "Vor"), T["final"][1], .1, .9, -28); train(at("final", "Hättest") - .6, T["final"][1], [.02, .1, .3], -15); add(at("final", "Gas") + 1.0, horn(1.3), db(-19), -.2); hazard(T["end"][0], T["end"][1] - 3, -33)
# ---- a shutter for every real photo, a soft paper sound for the source cards, whooshes into the drawings
REAL = dict(golmPhoto=-12, golmHaus=-14, leerG=-11, schildG=-11, mgPhoto=-9, erndte1=-8, icPhoto=-9, waldPhoto=-10, realCar=-10, realBoom=-14, zuPhoto=-12, rettung=-9, cockpit=-9, icePhoto=-9, fahrer=-10, testEnd=-9, schranke=-12, realMan=-10, halb=-10, kommt=-15, lichtspur=-10, schr2=-10, zu2=-10, where=-11, kreuz=-10, winter=-12, rb=-11, nacht=-14, regen=-13, kreuz2=-10, realUp=-10, realTrain=-10, erndte2=-13)
[add(T[k][0], shutter(), db(g)) for k, g in REAL.items() if k in T]
for k in ("oebb", "kapo", "db", "oli"): add(T[k][0], paper(), db(-15)); add(T[k][0] + .05, boom(1.5, 50), db(-15))
for k in ("mapP", "year", "bars", "brake", "curve", "mass", "xray", "moto", "mapMG"): add(T[k][0] - .35, whoosh(.9), db(-19), rng.uniform(-.4, .4))
a = T["year"][0] + .15; b = at("stats", "Im") - .2; [add(a + (b - a) * i / 60, click(1500 + 12 * i), db(-22)) for i in range(60)]; add(at("stats", "1993"), whoosh(1.1), db(-15)); add(at("stats", "1993") + 1.0, stamp(), db(-10))
def mute(a, b, f):
    i, j, k = int(a * SR), int(b * SR), int(f * SR)
    for ch in (L, R): ch[i:i + k] *= np.linspace(1, 0, k); ch[i + k:j] = 0
mute(T["blackC"][0], T["zuPhoto"][0] - .05, .03)
k = int(2.5 * SR); L[-k:] *= np.linspace(1, 0, k); R[-k:] *= np.linspace(1, 0, k)
# ---------------------------------------------------------------- voice: place with the added gaps, duck the bed
sr, v = wavfile.read("out/bahn/audio/voice.wav"); assert sr == SR; v = v.astype(float) / 32768
out = np.zeros(N); src = 0.; vt = J["lead"]; G = [(g["after"], g["add"]) for g in J["gaps"]]
for i, c in enumerate([g[0] for g in G] + [len(v) / SR]):
    ch = v[int(src * SR):int(c * SR)]; j = int(vt * SR); ch = ch[: max(0, N - j)]; out[j:j + len(ch)] += ch; vt += c - src + (G[i][1] if i < len(G) else 0); src = c
vr = np.sqrt(np.mean(out[np.abs(out) > .01] ** 2)); e = np.sqrt(lp(out ** 2, 8, 2).clip(0)); e /= e.max(); duck = np.clip(sosfiltfilt(butter(2, 3, "low", fs=SR, output="sos"), 1 - .92 * np.clip(e * 9, 0, 1)), .075, 1); bd = np.stack([L, R], 1); bd = np.tanh(bd / np.abs(bd).max() * 2.4) / 2.4
bd *= vr / np.sqrt(np.mean(bd ** 2)) * db(float(os.environ.get("BED", "-6.5"))); mix = bd * duck[:, None] + out[:, None]; pk = np.abs(mix).max() / .9; mix /= pk
if os.environ.get("STEMS"): np.savez("out/bahn/stems.npz", v=(out / pk)[::4].astype(np.float32), b=(bd * duck[:, None] / pk).mean(1)[::4].astype(np.float32))
wavfile.write("out/bahn/mix.wav", SR, (mix * 32767).astype(np.int16)); print("mix.wav", round(N / SR, 2), "s; NaN", np.isnan(mix).any())
