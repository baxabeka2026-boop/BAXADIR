"""Soundtrack for the 10 s Blender push-up film. Hits come from timeline.json, the same file build.py animates from."""
import json, subprocess, os, numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt
from scipy.io import wavfile
ROOT = os.path.dirname(os.path.abspath(__file__)); TL = json.load(open(os.path.join(ROOT, "timeline.json"))); B = 60 / TL["bpm"]; FIN = TL["finish"]
SR = 48000; N = int(SR * TL["seconds"]); rng = np.random.default_rng(3)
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
CH = [(45, [57, 60, 64]), (41, [53, 57, 60]), (43, [55, 59, 62]), (48, [55, 60, 64])]
NOTES = TL["notes"]; H = NOTES[-1]; H0, H1 = H["t"], H["t"] + H["hold"]; K, CL = kick(), clap(); kicks = []
ch_at = lambda t: CH[int(t // (4 * B)) % 4] if t < FIN else [(48, [60, 64, 67]), (43, [55, 59, 62]), (48, [60, 64, 67])][min(2, int((t - FIN) // (2 * B)))]
for i in range(int(TL["seconds"] / B)):
    t = i * B; ch = ch_at(t); hold = H0 - .01 <= t < H1 + .4; lift = 1 if t < 1.5 else 3 if t < H0 else 5
    if t > 9.2: continue
    if hold:
        if i % 2 == 1 or t >= H1: put("drums", K, t, .7); put("drums", K, t + .24, .4)
        continue
    if t < .9: put("drums", K, t, .7); kicks.append(t); put("bass", bass(m(ch[0] - 12), .22), t, .6); put("keys", pluck(m(ch[1][i % 3] + 12), .2, .8), t, .3); continue
    put("drums", K, t, .75); kicks.append(t)
    if i % 2 == 0: put("drums", CL, t, .55)
    for q in (.25, .5, .75): put("bass", bass(m(ch[0] - 12) * (2 if q == .75 else 1), B * .23), t + B * q, .6); put("drums", hat(.028 if q == .5 else .014), t + B * q, .46 if q == .5 else .24, .3 * (-1) ** int(q * 4))
    if i % 4 == 0 or t == FIN: put("keys", pad([m(n) for n in ch[1]] + [m(ch[1][0] + 12)], B * 4), t, .42)
    arp = [ch[1][0], ch[1][2], ch[1][1] + 12, ch[1][2]]
    for q in range(4): put("keys", pluck(m(arp[(q + i) % 4] + 12), .15, .55 + .1 * lift), t + B * q / 4, .14 + .015 * lift, .45 * (-1) ** q)
for n in NOTES:
    t = n["t"]; ch = ch_at(t); k = ch[1][{"L": 0, "D": 1, "R": 2}[n["k"]]] + 12
    for o, g in ((0, .55), (12, .28)): put("lead", pluck(m(k + o), .5, 1.3), t, g)
    put("lead", pluck(m(k + 7), .4, 1), t + B / 2, .22, .3); put("fx", thud(), t, .7)
    if n.get("clap"): put("fx", CL, t + B, 1.1); put("fx", clap(), t + B + .012, .55); put("lead", pluck(m(ch[1][2] + 24), .45, 1.4), t + B, .36); put("fx", whoosh(.4), t + B - .4, .3)
put("fx", whoosh(1.3, False), 0, .34); put("fx", impact(), 0, .5); put("fx", whoosh(.5), 1.0, .3); put("fx", crash(), 1.5, .26); put("fx", impact(), 1.5, .4)
put("fx", whoosh(.45), H0 - .45, .36); put("fx", impact(), H0, .9)
u = tt(H1 + .45 - H0); r = u / u[-1]; put("fx", (filt(rng.standard_normal(len(u)), [900, 7000], "band") * .5 + .35 * (2 * ((np.cumsum(110 * 2 ** (r * 2)) / SR) % 1) - 1)) * r ** 2, H0, .34)
put("keys", pad([m(45), m(52), m(57)], H1 - H0), H0, .34)
for q in np.arange(H0, H1, .25): put("fx", hat(.01), q, .26, .3)
put("fx", impact(), FIN, .85); put("fx", crash(), FIN, .5); put("fx", thud(), FIN + .56, .95)
for i, n in enumerate([72, 76, 79, 84, 88]): put("fx", pluck(m(n), .3, 1.2), FIN + .75 + i * .07, .26, -.4 + .2 * i)
put("fx", pluck(m(96), .5, 1.4), FIN + 1.15, .3); put("keys", pad([m(n) for n in (48, 55, 60, 64, 67, 72)], .75) * np.exp(-tt(.75) / .4), 9.25, .85); put("drums", K, 9.25, .9); put("bass", bass(m(36), .7) * np.exp(-tt(.7) / .3), 9.25, .7)
t = np.arange(N) / SR; pts = [(0, .3), (1.5, .26), (4.6, .32), (5.0, .5), (H0, .36), (H0 + .2, .12), (H1, .3), (FIN, 1.0), (9.0, .75), (9.7, .3), (10, 0)]; lvl = np.interp(t, [p[0] for p in pts], [p[1] for p in pts])
for c in range(2): n = rng.standard_normal(N); x = filt(n, [380, 1150], "band") + .35 * filt(n, [1500, 3400], "band"); g = np.arange(0, 11, .13); BUS["crowd"][:, c] = x * lvl * (1 + .3 * np.interp(t, g, rng.standard_normal(len(g)))) * .36
duck = np.ones(N); sh = 1 - .62 * np.exp(-tt(.3) / .085)
for k in kicks: i = int(k * SR); j = min(N, i + len(sh)); duck[i:j] = np.minimum(duck[i:j], sh[: j - i])
D = duck[:, None]; mix = BUS["drums"] * .82 + BUS["bass"] * D * .34 + BUS["keys"] * D * 1.25 + BUS["lead"] * (.35 + .65 * D) * 1.3 + BUS["fx"] * .7 + BUS["crowd"] * (.5 + .5 * D)
dl = int(.25 * SR); wet = np.zeros_like(mix); srcb = BUS["lead"] + .4 * BUS["keys"]
for r_ in range(1, 4): wet[dl * r_:, r_ % 2] += srcb[: N - dl * r_].mean(1) * .26 * .5 ** (r_ - 1)
mix = sosfiltfilt(butter(2, 42, "high", fs=SR, output="sos"), mix + wet * D, axis=0); mix = np.tanh(mix * .62); mix *= .9 / np.abs(mix).max(); mix[-int(.1 * SR):] *= np.linspace(1, 0, int(.1 * SR))[:, None]
wavfile.write(os.path.join(ROOT, "out/raw.wav"), SR, (mix * 32767).astype(np.int16))
def ln(extra=""): return subprocess.run(["ffmpeg", "-hide_banner", "-y", "-i", "out/raw.wav", "-af", "loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json" + extra] + (["-ar", "48000", "-c:a", "pcm_s16le", "out/mix.wav"] if extra else ["-f", "null", "-"]), cwd=ROOT, capture_output=True, text=True).stderr
e = ln(); j = json.loads(e[e.rindex("{"):]); ln(f":measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}")
print(subprocess.run("ffmpeg -hide_banner -i out/mix.wav -af ebur128=peak=true -f null - 2>&1 | tail -14 | grep -E 'I:|LRA:|Peak:'", shell=True, cwd=ROOT, capture_output=True, text=True).stdout)
