"""Soundtrack for the push-up challenge: every hit is read from assets/chart.js, so sound and picture share one clock."""
import json, subprocess, os, numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt
from scipy.io import wavfile
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
C = json.loads(subprocess.check_output(["node", "-e", "process.stdout.write(JSON.stringify(require('./assets/chart.js')))"], cwd=ROOT))
SR = 48000; N = int(SR * C["DURATION"]); rng = np.random.default_rng(3)
tt = lambda d: np.arange(int(d * SR)) / SR
def filt(x, f, kind, o=2): return sosfilt(butter(o, f, kind, fs=SR, output="sos"), x)
def env(n, a, d):  # attack, exponential decay
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def saw(f, t, det=0.0): p = (f * (1 + det) * t) % 1; return 2 * p - 1
BUS = {k: np.zeros((N, 2)) for k in ("drums", "bass", "keys", "lead", "fx", "crowd")}
def put(bus, x, t, g=1.0, pan=0.0):
    i = int(round(t * SR)); 
    if i < 0: x = x[-i:]; i = 0
    x = x[: max(0, N - i)]
    if len(x) == 0: return
    l, r = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    BUS[bus][i:i + len(x), 0] += x * g * l; BUS[bus][i:i + len(x), 1] += x * g * r

# ---- instruments
def kick():
    t = tt(0.34); f = 46 + 130 * np.exp(-t / 0.028); b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.13)
    return np.tanh(1.8 * b + 0.35 * rng.standard_normal(len(t)) * np.exp(-t / 0.004))
def clap():
    t = tt(0.26); n = filt(filt(rng.standard_normal(len(t)), 900, "high"), 6500, "low"); e = sum(np.where(t >= d, np.exp(-(t - d) / (0.008 if d < .02 else 0.075)), 0) for d in (0, .009, .018, .027)); return np.tanh(n * e * 1.1)
def hat(d=0.03): t = tt(0.12); return filt(rng.standard_normal(len(t)), 7500, "high") * np.exp(-t / d)
def pluck(f, d=0.32, br=1.0):
    t = tt(d * 2.4); x = sum(saw(f, t, k) for k in (-.004, 0, .004)) / 3 + 0.5 * np.sign(np.sin(np.pi * f * t))
    lo = filt(x, min(9000, f * 2.2), "low"); hi = filt(x, min(14000, f * 9), "low"); k = np.exp(-t / 0.05); return (hi * k * br + lo * (1 - k)) * env(len(t), .002, d * 0.62)
def bass(f, d):
    t = tt(d); x = 0.6 * saw(f, t) + 0.5 * np.sin(2 * np.pi * f * t) + 0.3 * saw(f, t, .006); return np.tanh(1.5 * filt(x, 520, "low")) * np.minimum(1, t / .004) * np.minimum(1, (d - t) / .012)
def pad(fs, d):
    t = tt(d); x = sum(saw(f, t, k) for f in fs for k in (-.005, .0015, .006)) / (3 * len(fs)); return filt(filt(x, 2600, "low"), 180, "high") * np.minimum(1, t / .02) * np.minimum(1, (d - t) / .03)
def whoosh(d, up=True):
    t = tt(d); n = rng.standard_normal(len(t)); a, b = filt(n, [250, 900], "band"), filt(n, [1800, 7000], "band"); k = t / d if up else 1 - t / d; return (a * (1 - k) + b * k) * (k ** 2.2 if up else k ** 1.6)
def thud(): t = tt(0.22); return np.sin(2 * np.pi * np.cumsum(62 + 70 * np.exp(-t / .02)) / SR) * np.exp(-t / .06) + 0.35 * filt(rng.standard_normal(len(t)), 700, "low") * np.exp(-t / .03)
def impact(): t = tt(1.6); return np.tanh(2 * np.sin(2 * np.pi * np.cumsum(34 + 60 * np.exp(-t / .07)) / SR) * np.exp(-t / .5)) + 0.5 * filt(rng.standard_normal(len(t)), 2500, "low") * np.exp(-t / .22)
def crash(): t = tt(1.7); return filt(rng.standard_normal(len(t)), 4200, "high") * np.exp(-t / .5)
def beep(f, d): t = tt(d); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / .003) * np.exp(-t / (d * .5))
def whistle(d): t = tt(d); f = 2350 + 45 * np.sign(np.sin(2 * np.pi * 34 * t)); return (np.sin(2 * np.pi * np.cumsum(f) / SR) + .12 * filt(rng.standard_normal(len(t)), [2000, 5000], "band")) * np.minimum(1, t / .01) * np.minimum(1, (d - t) / .03)

m = lambda n: 440 * 2 ** ((n - 69) / 12)
CH = [(45, [57, 60, 64]), (41, [53, 57, 60]), (48, [55, 60, 64]), (43, [55, 59, 62])]           # Am F C G
UP = lambda ch, s: (ch[0] + s, [n + s for n in ch[1]])
LANE_NOTE = {"L": 0, "D": 1, "R": 2}
acts, notes, beats, FIN = C["acts"], C["notes"], C["beats"], C["FIN"]
plank = next(n for n in notes if n.get("plank")); P0, P1 = plank["t"], plank["t"] + plank["hold"]
holds = [(n["t"], n["t"] + n["hold"]) for n in notes if n["hold"] and not n.get("plank")]
last = notes[-1]["t"]; hush = (last - 2 * notes[-1]["d"] + 0.12, last - .02)
inside = lambda t, a, b: a - 1e-3 <= t < b - 1e-3
K, CL = kick(), clap(); kicks = []

seg_beat = {}
for b in beats:
    s, i, t, d = b["seg"], b["i"], b["t"], b["d"]
    ch = CH[(i // 4) % 4] if s < 4 else UP(CH[(i // 4) % 4], 2)          # the last rank lifts a tone
    quiet = inside(t, P0, P1 + .1) or inside(t, *hush); held = any(inside(t, a + .02, b_) for a, b_ in holds); fin = t >= FIN
    lift = {-1: 0, 0: 1, 1: 2, 2: 3, 3: 4, 4: 5, 5: 5}[s]
    if s == -1:
        put("bass", bass(m(33), d * .5), t, .5); put("keys", pluck(m(69 if i % 2 else 57), .2, .5), t, .28)
        if i in (0, 2): put("drums", K, t, .8); kicks.append(t)
        continue
    if quiet:                                                             # plank: heartbeat, clock, rising noise
        if inside(t, P0, P1) and i % 2 == 0: put("drums", K, t, .85); put("drums", K, t + d * .55, .5)
        continue
    if fin and t > C["DURATION"] - 1.3: continue
    put("drums", K, t, .72); kicks.append(t)
    if i % 2 == 1 and not held: put("drums", CL, t, .44 + .06 * lift)
    if lift >= 2 and not held:
        put("drums", hat(.028), t + d / 2, .46, .25)
        if lift >= 3: [put("drums", hat(.014), t + d * q, .26, -.3) for q in (.25, .75)]
    root = m(ch[0] - 12)
    for q in ((.5,) if lift == 1 else (.25, .5, .75)): put("bass", bass(root * (2 if q == .75 and lift > 3 else 1), d * .23 if lift > 1 else d * .4), t + d * q, .62)
    if i % 4 == 0: put("keys", pad([m(n) for n in ch[1]] + ([m(ch[1][0] + 12)] if lift > 3 else []), d * (4 if not fin else 4)), t, .30 + .05 * lift)
    arp = [ch[1][0], ch[1][2], ch[1][1] + 12, ch[1][2]]                    # sixteenth pattern
    if not held:
        for q in range(4 if lift > 1 else 2):
            put("keys", pluck(m(arp[(q + i) % 4] + 12), .15, .55 + .1 * lift), t + d * q / (4 if lift > 1 else 2), .13 + .018 * lift, .45 * (-1) ** q)

# the viewer's moves ARE the tune
for a in acts:
    t, s, d = a["t"], a["rank"], a["d"]; b = max((x for x in beats if x["t"] <= t + 1e-3), key=lambda x: x["t"]); ch = CH[(b["i"] // 4) % 4] if s < 4 else UP(CH[(b["i"] // 4) % 4], 2)
    if a["lane"] in LANE_NOTE:
        n = ch[1][LANE_NOTE[a["lane"]]] + 12; [put("lead", pluck(m(n + o), .5, 1.3), t, g) for o, g in ((0, .5), (12, .25))]; put("lead", pluck(m(n + 7), .4, 1), t + d * .5, .2, .3); put("fx", thud(), t, .55)
        if a["hold"]:
            u = tt(a["hold"]); f = np.cumsum(m(n) * 2 ** (u / a["hold"] * 5 / 12)) / SR; put("lead", filt(2 * (f % 1) - 1, 2400, "low") * (.5 + .5 * np.sin(2 * np.pi * u * 4 / d)) * np.minimum(1, (a["hold"] - u) / .02) * (u / a["hold"]), t, .26)
    elif a["lane"] == "C": put("fx", CL, t, 1.0); put("fx", clap(), t + .012, .5); put("lead", pluck(m(ch[1][2] + 24), .45, 1.4), t, .34)
put("fx", whoosh(1.1), P0 - 1.1, .22); put("fx", impact(), P0, .75)
for k in range(3): put("fx", beep(880, .16), P1 - 3 + k, .34)
for q in np.arange(P0, P1, .25): put("fx", hat(.01), q, .22, .3)
u = tt(P1 - P0); put("fx", (filt(rng.standard_normal(len(u)), [900, 7000], "band") * .5 + .35 * (2 * ((np.cumsum(110 * 2 ** (u / u[-1] * 2)) / SR) % 1) - 1)) * (u / u[-1]) ** 2.4, P0, .26)
put("keys", pad([m(45), m(52), m(57)], P1 - P0), P0, .32)
for i in range(3): put("fx", beep(660, .2), (3 + i) * C["ib"], .42)
put("fx", whistle(.3), C["RANKS"][0]["t0"] - .02, .10)
for r in C["RANKS"]: put("fx", crash(), r["t0"], .24); put("fx", whoosh(.42), r["t0"] - .42, .28); put("fx", impact(), r["t0"], .38)
# last one: silence, one heartbeat, then the slow push
put("drums", K, hush[0] + .28, .5); put("fx", whoosh(FIN - last - .05), last + .05, .34)
put("fx", impact(), FIN, .8); put("fx", crash(), FIN, .42); put("fx", thud(), FIN + .68, .8); put("fx", whoosh(.4), FIN - .1, .3)
for i in range(5): put("fx", pluck(m([69, 72, 76, 81, 84][i] + 2), .3, 1.2), FIN + .55 + i * .07, .22, -.4 + .2 * i)
put("fx", pluck(m(93), .5, 1.4), FIN + 1.02, .3)
tc = C["DURATION"] - 1.3; put("keys", pad([m(n) for n in (47, 54, 59, 62, 66, 71)], 1.25) * np.exp(-tt(1.25) / .5), tc, .85); put("drums", K, tc, 1); put("fx", crash(), tc, .3); put("bass", bass(m(35), 1.1) * np.exp(-tt(1.1) / .4), tc, .7)

# crowd: a bed of filtered noise that swells with the climb
t = np.arange(N) / SR; pts = [(0, .16), (2.8, .2), (10, .24), (15.5, .3), (P0, .32), (P0 + .3, .10), (P1 - .2, .22), (P1, .5), (hush[0], .42), (hush[0] + .15, .07), (last, .09), (FIN - .1, .35), (FIN + .1, 1.0), (28, .7), (29.4, .35), (30, 0)]
lvl = np.interp(t, [p[0] for p in pts], [p[1] for p in pts])
for ch_ in range(2):
    n = rng.standard_normal(N); x = filt(n, [380, 1150], "band") + .35 * filt(n, [1500, 3400], "band"); wob = 1 + .3 * np.interp(t, np.arange(0, 31, .13), rng.standard_normal(len(np.arange(0, 31, .13)))); BUS["crowd"][:, ch_] = x * lvl * wob * .36

# sidechain: bed ducks under each kick
duck = np.ones(N); sh = 1 - .62 * np.exp(-tt(.3) / .085)
for k in kicks: i = int(k * SR); j = min(N, i + len(sh)); duck[i:j] = np.minimum(duck[i:j], sh[: j - i])
mix = BUS["drums"] * .82 + BUS["bass"] * duck[:, None] * .34 + BUS["keys"] * duck[:, None] * 1.25 + BUS["lead"] * (.35 + .65 * duck[:, None]) * 1.3 + BUS["fx"] * .7 + BUS["crowd"] * (.5 + .5 * duck[:, None])
dl = int(.27 * SR); wet = np.zeros_like(mix); src = BUS["lead"] + .4 * BUS["keys"]                 # short ping-pong echo
for r in range(1, 4): wet[dl * r:, r % 2] += src[: N - dl * r].mean(1) * .26 * .5 ** (r - 1)
mix += wet * duck[:, None]; mix = sosfiltfilt(butter(2, 42, "high", fs=SR, output="sos"), mix, axis=0)
mix = np.tanh(mix * .62) ; mix *= .9 / np.abs(mix).max(); mix[-int(.12 * SR):] *= np.linspace(1, 0, int(.12 * SR))[:, None]
wavfile.write(os.path.join(ROOT, "out/raw.wav"), SR, (mix * 32767).astype(np.int16))
def ln(extra=""): return subprocess.run(["ffmpeg", "-hide_banner", "-y", "-i", "out/raw.wav", "-af", "loudnorm=I=-14:TP=-1.2:LRA=9:print_format=json" + extra] + (["-ar", "48000", "-c:a", "pcm_s16le", "assets/mix.wav"] if extra else ["-f", "null", "-"]), cwd=ROOT, capture_output=True, text=True).stderr
j = json.loads(ln()[ln().rindex("{"):]); print({k: j[k] for k in ("input_i", "input_tp", "input_lra")})
ln(f":measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}")
print(subprocess.run("ffmpeg -hide_banner -i assets/mix.wav -af ebur128=peak=true -f null - 2>&1 | tail -14 | grep -E 'I:|LRA:|Peak:' ; ffmpeg -v error -y -i assets/mix.wav -lavfi showspectrumpic=s=1500x420:legend=0:stop=10000 out/spec.png", shell=True, cwd=ROOT, capture_output=True, text=True).stdout)
