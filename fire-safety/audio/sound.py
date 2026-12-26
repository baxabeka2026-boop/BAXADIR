"""Original score + SFX for the fire-safety short, all synthesized (numpy), timed by timeline.json, mixed under voice/voice_final.wav.
python audio/sound.py -> audio/mix.wav (48 kHz stereo, -14 LUFS, true peak <= -1 dB)"""
import json, os, re, subprocess, wave
import numpy as np
SR = 48000; H = os.path.dirname(os.path.abspath(__file__)); R0 = os.path.dirname(H); TL = json.load(open(os.path.join(R0, "timeline.json"), encoding="utf-8"))
FPS, DUR = TL["fps"], TL["dur"]; N = int(DUR * SR); rng = np.random.default_rng(101); ST = {s["id"]: s["a"] / FPS for s in TL["shots"]}; EN = {s["id"]: (s["b"] + 1) / FPS for s in TL["shots"]}
def word(w, n=0): return [q for q in TL["words"] if q["w"].strip(".,!?:").lower() == w.lower()][n]["s"]
MUS, SFX = np.zeros((N, 2)), np.zeros((N, 2)); db = lambda x: 10 ** (x / 20); tt = lambda d: np.arange(int(d * SR)) / SR
def put(buf, x, t0, g=1., pan=0.):
    i = int(t0 * SR); x = x[max(0, -i):]; i = max(0, i); n = min(len(x), N - i)
    if n > 0: buf[i:i + n, 0] += g * x[:n] * np.sqrt((1 - pan) / 2) * 1.414; buf[i:i + n, 1] += g * x[:n] * np.sqrt((1 + pan) / 2) * 1.414
def filt(x, lo=0, hi=1e9):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / np.sqrt(1 + (f / hi) ** 6)
    if lo: X *= (f / lo) ** 3 / np.sqrt(1 + (f / lo) ** 6)
    return np.fft.irfft(X, len(x))
def noise(d): return rng.standard_normal(int(d * SR))
def fade(x, a=.01, r=.05): n = len(x); A, Q = max(1, int(a * SR)), max(1, int(r * SR)); e = np.ones(n); e[:A] = np.linspace(0, 1, A)[:n]; e[-Q:] *= np.linspace(1, 0, Q)[-n:]; return x * e
f_ = lambda m: 440 * 2 ** ((m - 69) / 12)
# ---- instruments
def marimba(m, v=1.): t = tt(.7); f = f_(m); return v * (np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + .35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 22) + .12 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 45))
def bell(m, v=1., d=2.2): t = tt(d); f = f_(m); return v * sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * q) for k, a, q in ((1, 1, 2.2), (2.01, .45, 3.4), (3.02, .22, 5), (5.4, .1, 9)))
def bass(m, d=.4, v=1.): t = tt(d); f = f_(m); return v * fade((np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 3), .005, .06)
def kick(v=1.): t = tt(.28); return v * np.sin(2 * np.pi * (48 * t + 60 * (1 - np.exp(-t * 32)) / 32)) * np.exp(-t * 14)
def shaker(v=1.): return v * fade(filt(noise(.06), 6000), .012, .04) * .35
def sleigh(v=1.): t = tt(.22); return v * .12 * sum(np.sin(2 * np.pi * f * t + p) for f, p in ((5230, 0), (6120, 1), (7410, 2), (8300, 3))) * np.exp(-t * 20) + v * .1 * filt(noise(.22), 7000) * np.exp(-t * 25)
def pad(ms, d, v=1., hi=900): t = tt(d); x = sum(np.sin(2 * np.pi * f_(m) * t * (1 + k) + m) + .3 * np.sin(4 * np.pi * f_(m) * t * (1 + k)) for m in ms for k in (-.002, .002)); return v * fade(filt(x, 0, hi), min(.6, d / 3), min(.8, d / 3)) / len(ms) / 2
# ---- sfx
def boom(v=1., f=52): t = tt(1.3); return v * (np.sin(2 * np.pi * (f * t + 40 * (1 - np.exp(-t * 18)) / 18)) * np.exp(-t * 4.2) + .5 * filt(noise(1.3), 0, 500) * np.exp(-t * 12))
def whoosh(d=.5, up=True, v=1.):
    n = int(d * SR); x = np.zeros(n); src = noise(d); u = np.linspace(0, 1, n)
    for k in range(6): c = 400 * 2 ** (k * .8); w = np.exp(-((u if up else 1 - u) * 6 - k) ** 2 / 1.2); x += filt(src, c * .7, c * 1.4) * w
    return v * x * np.sin(np.pi * u) ** 1.3
def pop(v=1., f=520): t = tt(.12); return v * np.sin(2 * np.pi * (f * t + 260 * t * t * 8)) * np.exp(-t * 38)
def ding(v=1., m=84): return v * (bell(m, .8, 1.1) + .6 * np.concatenate([np.zeros(int(.09 * SR)), bell(m + 7, .8, 1.01)])[:int(1.1 * SR)])
def buzz(v=1.): t = tt(.32); return v * fade(np.sign(np.sin(2 * np.pi * 116 * t)) * .5 + np.sign(np.sin(2 * np.pi * 123 * t)) * .5, .005, .08) * .4
def tick(v=1., hi=False): t = tt(.05); return v * (np.sin(2 * np.pi * (2600 if hi else 1900) * t) * np.exp(-t * 130) + .5 * filt(noise(.05), 2500) * np.exp(-t * 180))
def click(v=1.): t = tt(.09); return v * (filt(noise(.09), 900, 6000) * np.exp(-t * 90) * .7 + np.sin(2 * np.pi * 240 * t) * np.exp(-t * 60))
def zap(d=.18, v=1.): t = tt(d); return v * fade(filt(noise(d), 1500) * (np.sin(2 * np.pi * 100 * t) > .2) * (rng.random(len(t)) > .3), .002, .05) * .8
def crackle(d, v=1.):
    base = filt(noise(d), 40, 320) * .5; lfo = 1 + .35 * np.sin(2 * np.pi * 1.7 * tt(d)) + .2 * np.sin(2 * np.pi * 4.3 * tt(d) + 1); x = base * lfo[:len(base)] + .12 * filt(noise(d), 1200, 6000)
    for _ in range(int(d * 26)): i = rng.integers(0, max(1, len(x) - 1500)); L = rng.integers(120, 1400); x[i:i + L] += filt(noise(L / SR + 1e-4)[:L], 900) * np.exp(-np.arange(L) / (L / 5)) * rng.uniform(.4, 2.2)
    return v * x
def alarm(v=1.): t = tt(.42); s = np.zeros(len(t)); [s.__setitem__(slice(int(k * .14 * SR), int((k * .14 + .09) * SR)), 1) for k in range(3)]; return v * fade(np.sin(2 * np.pi * 3050 * t) * filt(s, 0, 400), .003, .02)
def siren(d, v=1.): t = tt(d); return v * fade(np.sin(2 * np.pi * np.cumsum(620 + 240 * np.sin(2 * np.pi * .8 * t)) / SR), .4, .6)
# ---- 1. fire
a, b = 0., ST["stop"]; put(SFX, fade(crackle(b + .15), .01, .1), 0, .3); put(MUS, boom(1.), 0, .5); put(MUS, pad((38, 41, 45), b, 1.), 0, .5)
for k in range(int(b / .5) + 1): put(MUS, bass(26 if k % 4 else 33, .45), k * .5, .5); put(MUS, tick(.5), k * .5 + .25, .12)
t = .5
while t < b - .4: put(SFX, alarm(), t, .035 if t < ST["sleep"] else .055, .4); t += .85
put(SFX, whoosh(.3, True), ST["sleep"] - .22, .12)
# ---- 2. stop and rewind
put(SFX, boom(1., 60), ST["stop"], .55); put(SFX, whoosh(.35, False), ST["stop"] - .1, .22)
a, b = ST["rewind"], EN["rewind"]; put(SFX, fade(crackle(1.6)[::-1], .02, .25) * np.linspace(1, 0, int(1.6 * SR)), a, .35); put(SFX, whoosh(b - a, True), a, .32); put(MUS, bell(74, 1, 1.6)[::-1], b - 1.6, .22); put(MUS, bell(81, 1, 1.3)[::-1], b - 1.3, .16)
u = 0.
while u < 1: tm = a + (b - a) * u; put(SFX, tick(1, int(u * 60) % 2 == 0), tm, .3 * (1 - .4 * u), .3 * np.sin(u * 20)); u += .035 + .05 * abs(u - .45)
put(SFX, ding(1, 79), b, .16)
# ---- 3. lesson groove (A minor, 108 bpm, sparse so the voice stays on top)
def groove(a, b, g=1., tr=0, light=False):
    q = 60 / 108 / 2; ch = [(57, 60, 64, 67), (53, 57, 60, 65), (55, 59, 62, 67), (52, 56, 59, 64)]; pat = [0, None, 2, 1, None, 3, 1, None]; i = 0; t = a
    while t < b - .05:
        c = ch[(i // 8) % 4]; s = i % 8; p = pat[s]
        if p is not None: put(MUS, marimba(c[p] + 12 + tr, .8 if s in (0, 5) else .55), t, .2 * g, .25 * (-1) ** i)
        if s in (0, 3, 6) and not light: put(MUS, bass(c[0] - 24 + tr, .38), t, .42 * g)
        if s in (0, 4) and not light: put(MUS, kick(), t, .3 * g)
        put(MUS, shaker(.8 if s % 2 else .5), t, .16 * g, .2)
        if s in (2, 6): put(MUS, sleigh(), t, .3 * g, -.2)
        i += 1; t += q
    return i
groove(ST["teach"] + .05, ST["clock3"] - .15)
for k in range(8): put(MUS, pad([(45, 52, 57), (41, 48, 53), (43, 50, 55), (40, 47, 52)][k % 4], 4.8, 1.), ST["teach"] + k * 4.44, .13) if ST["teach"] + k * 4.44 < ST["clock3"] - 4 else None
# mistakes: buzz + pop; fixes: ding
B5 = word("to'rtta"); [put(SFX, pop(1, 420 + 60 * k), B5 + .11 * k, .22, -.3 + .2 * k) for k in range(4)]
MIS = [ST["heater"], ST["wire"], ST["strip"], ST["five"]]; FIX = [ST["meter"] + .85, word("almashtiring") + .1, ST["outlet"] + 1.2, word("uzing") + .2]
for t in MIS: put(SFX, buzz(), t + .12, .13); put(SFX, whoosh(.28), t - .16, .13)
for t in FIX: put(SFX, ding(), t, .17)
for s in ("wide", "clock6", "melt", "meter", "newwire", "outlet", "unplug"): put(SFX, whoosh(.24), ST[s] - .15, .08)
for k in range(5): put(SFX, tick(1, k % 2 == 0), ST["clock6"] + .1 + .28 * k, .16)
d = EN["melt"] - word("Issiqda"); put(SFX, fade(crackle(d), d * .5, .15), word("Issiqda"), .13)
put(SFX, filt(noise(.8), 200, 900) * np.sin(np.linspace(0, np.pi, int(.8 * SR))), ST["meter"] + .05, .12)
t = ST["xray"] + .2
while t < EN["xray"] - .15: put(SFX, zap(rng.uniform(.06, .2)), t, rng.uniform(.12, .24), rng.uniform(-.4, .4)); t += rng.uniform(.12, .38)
put(SFX, fade(np.sin(2 * np.pi * 100 * tt(EN["xray"] - ST["xray"])) + .4 * np.sin(2 * np.pi * 200 * tt(EN["xray"] - ST["xray"])), .3, .1), ST["xray"], .07)
for w in (word("girlyanda"), word("televizor") - .1, word("isitgich", 1) - .1): put(SFX, click(), w + .02, .4)
d = EN["overload"] - ST["overload"]; put(SFX, fade(crackle(d), .4, .1), ST["overload"], .16); [put(SFX, zap(.12), ST["overload"] + .3 + .33 * k, .16) for k in range(int(d / .33) - 1)]
put(SFX, click(), ST["outlet"] + 1.18, .5); tp = word("uzing") + .1; put(SFX, click(1.2), tp + .04, .6); put(SFX, pop(1, 180), tp + .08, .3)
# ---- 4. quiet night
a, b = ST["clock3"], EN["sleep2"]; k = 0; t = a + .05
while t < a + .95: put(SFX, tick(1, k % 2 == 0), t, .22); k += 1; t += .07
while t < b: put(SFX, tick(1, k % 2 == 0), t, .1); k += 1; t += .5
put(SFX, fade(filt(noise(b - a), 150, 600), .8, .6), a, .012)
for k, m in enumerate((76, 72, 69, 74, 71, 67, 72, 69, 76)): (put(MUS, bell(m, .8), a + 1.05 + k * .62, .085, .3 * (-1) ** k) if a + 1.05 + k * .62 < b - .3 else None)
put(MUS, pad((45, 52, 57, 60), b - a - 1, 1.), a + 1, .13)
# ---- 5. if it burns anyway
a, b = ST["bucket"], ST["final"]; put(SFX, boom(.8), a, .35); put(SFX, fade(crackle(EN["run"] + .25 - a), .02, .2), a, .17); put(SFX, buzz(), word("suv"), .2); [put(SFX, zap(.12), a + .6 + .4 * k, .1) for k in range(5)]
q = 60 / 132 / 2; t = a; k = 0
while t < b - .1: put(MUS, bass((33, 33, 36, 33, 31, 31, 28, 28)[(k // 4) % 8], .2), t, .3); (put(MUS, kick(), t, .26) if k % 4 == 0 else None); put(MUS, shaker(.6), t, .14); (put(MUS, marimba((69, 72, 76, 72)[(k // 2) % 4], .6), t, .13) if k % 2 == 0 else None); k += 1; t += q
t = ST["run"]
while t < EN["run"]: put(SFX, filt(kick(.7), 0, 300), t, .35, rng.uniform(-.3, .3)); t += .115
put(SFX, boom(1., 75), ST["door"] + .58, .5); put(SFX, click(1.), ST["door"] + .6, .5)
for k, (f1, f2) in enumerate(((697, 1209), (941, 1336), (697, 1209))): x = tt(.11); put(SFX, fade(np.sin(2 * np.pi * f1 * x) + np.sin(2 * np.pi * f2 * x), .004, .01), ST["call"] + .28 + .17 * k, .1)
put(SFX, filt(siren(1.7), 0, 1500), ST["call"] + .8, .035, .5)
# ---- 6. ending
e = TL["off"]; groove(ST["final"] + .02, e - .1, .9); put(SFX, pop(), word("Izohga"), .25); put(SFX, whoosh(.24), ST["socket"] - .14, .1); put(SFX, click(1.2), e, .6)
for m in (57, 64, 69, 73, 76): put(MUS, bell(m, .8, 1.6), e + .05, .1)
groove(ST["sub"], DUR - .5, .7); put(SFX, whoosh(.24), ST["sub"] - .12, .1); put(SFX, pop(), ST["sub"] + .2, .25); put(SFX, click(1.2), word("a'zo"), .5); [put(SFX, bell(m, .5, .9), word("a'zo") + .16 + .09 * k, .12) for k, m in enumerate((88, 93))]
# ---- mix: duck under the voice, limit, normalise
def load(p): w = wave.open(p); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768; return x[:N] if len(x) >= N else np.pad(x, (0, N - len(x)))
vo = load(os.path.join(R0, "voice", "voice_final.wav")); hop = 480; e_ = np.sqrt(np.convolve(vo ** 2, np.ones(2400) / 2400, "same"))[::hop]; g = np.where(e_ > .012, 1., 0.); s = np.zeros(len(g)); y = 0.
for i in range(len(g)): y += (g[i] - y) * (.35 if g[i] > y else .035); s[i] = y
duck = np.interp(np.arange(N), np.arange(len(s)) * hop, s); vo = vo / (np.sqrt(np.mean(vo[np.abs(vo) > .01] ** 2)) + 1e-9) * .135
seg = lambda x, a, b: 20 * np.log10(np.sqrt(np.mean(x[int(a * SR):int(b * SR)] ** 2)) + 1e-9)
BED = MUS * (db(-3.5) * db(-7.5 * duck))[:, None] + SFX * db(-5 * duck)[:, None]; TARGET = dict(stop=5, rewind=8, door=6, socket=8)      # voice this many dB above the bed in every shot
pts = [(0, 0)]
for k in ST: cut = min(0, seg(vo, ST[k], EN[k]) - seg(BED.mean(1), ST[k], EN[k]) - TARGET.get(k, 10)); pts += [(ST[k] + .12, cut), (EN[k] - .12, cut)]
pts[0] = (0, pts[1][1]); BED *= db(np.interp(np.arange(N) / SR, *zip(*pts)))[:, None]; M = BED + vo[:, None]
M = np.tanh(M * 1.05) / 1.05; M[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))[:, None]
raw = os.path.join(H, "mix_raw.wav"); o = wave.open(raw, "w"); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((np.clip(M / max(1, np.abs(M).max()) * .97, -1, 1) * 32767).astype(np.int16).tobytes()); o.close()
m = subprocess.run(["ffmpeg", "-hide_banner", "-i", raw, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; j = json.loads(m[m.rindex("{"):])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}", "-ar", "48000", os.path.join(H, "mix.wav")]); os.remove(raw)
print("voice over bed, dB:", {k: float(round(seg(vo, ST[k], EN[k]) - seg(BED.mean(1), ST[k], EN[k]), 1)) for k in ST})
