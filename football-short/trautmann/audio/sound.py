#!/usr/bin/env python3
"""Trautmann reel: original synthesized score (pizzicato + light percussion, 96 BPM) + SFX + mix under the narrator.
librosa beat-tracks the finished score and every picture cut that falls within 4 frames of a beat gets its whoosh
snapped onto that beat (narration stays first: cuts themselves are not moved). Output: mix.wav (48 kHz stereo,
69.0 s), cues.md. Loudness: ffmpeg loudnorm to -14 LUFS / -1 dBTP (done in master step).  Run: python3 -I sound.py"""
import json, os
import numpy as np, soundfile as sf, librosa

SR = 48000
DUR = 2070 / 30
N = int(round(DUR * SR))
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
R = np.random.default_rng(1956)
t_ = lambda s: int(round(s * SR))
CUES = []

def put(buf, x, t0, g=1.0, pan=0.0):
    i = t_(t0)
    if x.ndim == 1: x = np.stack([x * np.sqrt(0.5 * (1 - pan)), x * np.sqrt(0.5 * (1 + pan))], 1) * np.sqrt(2)
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), N - i)
    if n > 0: buf[i:i + n] += g * x[:n]
def db(x): return 10 ** (x / 20)
def onepole(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s = (1 - a) * x[i] + a * s; y[i] = s
    return y
def lp(x, fc):  # fast one-pole via lfilter
    from scipy.signal import lfilter
    a = np.exp(-2 * np.pi * fc / SR); return lfilter([1 - a], [1, -a], x)
def hp(x, fc): return x - lp(x, fc)
def bp(x, lo, hi): return lp(hp(x, lo), hi)

# ---------------- instruments ----------------
def pluck(freq, dur=0.6, bright=0.5):
    n = int(dur * SR); p = max(2, int(SR / freq))
    buf = R.uniform(-1, 1, p) * 1.0; out = np.empty(n)
    for i in range(n):
        v = buf[i % p]; out[i] = v
        buf[i % p] = (v + buf[(i + 1) % p]) * 0.5 * (0.994 + 0.005 * bright)
    return out * np.exp(-np.arange(n) / SR * 3.5)
def kick(dur=0.35):
    t = np.arange(int(dur * SR)) / SR; f = 50 + 90 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
def hat(dur=0.06):
    n = int(dur * SR); return hp(R.standard_normal(n), 7000) * np.exp(-np.arange(n) / SR * 70)
def snare(dur=0.2):
    n = int(dur * SR); t = np.arange(n) / SR
    return (0.6 * bp(R.standard_normal(n), 1500, 6000) + 0.4 * np.sin(2 * np.pi * 190 * t)) * np.exp(-t * 22)

# ---------------- score: 96 BPM, D minor -> D major lift at "City win" ----------------
BPM = 96; B = 60 / BPM
music = np.zeros((N, 2))
A4 = 440
def hz(m): return A4 * 2 ** ((m - 69) / 12)
minor = [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 61]]   # Dm Bb C A
major = [[50, 57, 62, 66], [55, 59, 62, 67], [57, 61, 64, 69], [50, 57, 62, 66]]   # D G A D
t = 0.15; bar = 0
while t < DUR - 0.5:
    lift = t >= 50.4
    ch = (major if lift else minor)[bar % 4]
    for beat in range(4):
        tb = t + beat * B
        if tb >= DUR - 0.3: break
        put(music, pluck(hz(ch[0] - 12), 0.9, 0.2), tb, 0.55, 0.0)               # pizz bass on every beat
        for k, off in enumerate([0, 0.5]):                                         # off-beat plucked chord tones
            note = ch[1 + (beat + k) % 3]
            put(music, pluck(hz(note + 12), 0.45, 0.8), tb + off * B, 0.22, -0.4 + 0.8 * ((beat + k) % 2))
        if t > 7.8:
            if beat in (0, 2): put(music, kick(), tb, 0.5)
            if beat in (1, 3) and t > 18.5: put(music, snare(), tb, 0.22)
            put(music, hat(), tb + 0.5 * B, 0.12, 0.3)
    t += 4 * B; bar += 1
# X-ray insert: thin the band to bass + a held hum (no drums) for 30.7-40.5
def gate(a, b, depth, fade=0.25):
    e = np.ones(N); i0, i1, f = t_(a), t_(b), t_(fade)
    e[i0:i1] = depth; e[i0 - f:i0] = np.linspace(1, depth, f); e[i1:i1 + f] = np.linspace(depth, 1, f)
    return e
music *= gate(30.7, 40.5, 0.45)[:, None] * gate(47.2, 50.3, 0.35)[:, None] * gate(58.2, 61.9, 0.35)[:, None]
music[:t_(0.15)] = 0

# ---------------- librosa: beats of the finished score, snap whooshes ----------------
mono = music.mean(1).astype(np.float32)
tempo, beats = librosa.beat.beat_track(y=librosa.resample(mono, orig_sr=SR, target_sr=22050), sr=22050, units="time")
beats = np.asarray(beats)
CUTS = [3.6, 7.9, 10.5, 13.1, 15.8, 18.9, 20.4, 22.6, 23.4, 26.0, 28.6, 30.7, 40.5, 44.6, 47.2, 50.3, 54.5, 58.2, 61.9, 66.5]
snapped = []
for c in CUTS:
    j = np.argmin(np.abs(beats - c)) if len(beats) else None
    s = float(beats[j]) if j is not None and abs(beats[j] - c) <= 4 / 30 else c
    snapped.append((c, s))
CUES.append((0, "librosa", f"score tempo {float(np.atleast_1d(tempo)[0]):.1f} BPM, {len(beats)} beats; whooshes snapped on {sum(1 for c, s in snapped if s != c)}/{len(CUTS)} cuts"))

# ---------------- SFX ----------------
sfx = np.zeros((N, 2))
def whoosh(dur=0.35):
    n = int(dur * SR); x = R.standard_normal(n); tt = np.arange(n) / n
    y = bp(x, 400, 3500) * np.sin(np.pi * tt) ** 2
    return y / (np.abs(y).max() + 1e-9)
for c, s in snapped:
    if c in (22.6, 30.7, 58.2): continue
    put(sfx, whoosh(), s - 0.2, db(-17), R.uniform(-0.5, 0.5)); CUES.append((s, "whoosh", f"cut {c}"))
def crowd(dur, base=-30):
    n = int(dur * SR); x = R.standard_normal((n, 2))
    y = np.stack([bp(x[:, k], 250, 2500) for k in range(2)], 1)
    mod = 1 + 0.25 * np.sin(2 * np.pi * 0.23 * np.arange(n) / SR)[:, None]
    return y / np.abs(y).max() * mod * db(base)
bed = crowd(DUR)
bed *= gate(30.7, 40.5, 0.25)[:, None] * gate(47.2, 50.3, 0.0)[:, None] * gate(58.2, 61.9, 0.2)[:, None]
sfx += bed
def roar(t0, dur, g):
    x = crowd(dur, 0); n = len(x); e = np.minimum(1, np.arange(n) / (0.25 * SR)) * np.exp(-np.maximum(0, np.arange(n) / SR - dur * 0.4) * 1.6)
    put(sfx, x * e[:, None], t0, g); CUES.append((t0, "crowd roar", ""))
roar(0.2, 3.0, db(-20)); roar(50.45, 4.0, db(-15)); roar(42.75, 2.0, db(-22)); roar(66.5, 2.5, db(-22))
def thud(f=70, dur=0.4):
    tt = np.arange(int(dur * SR)) / SR; return np.sin(2 * np.pi * f * tt * (1 + 0.6 * np.exp(-tt * 20))) * np.exp(-tt * 10)
def crack():
    n = int(0.25 * SR); x = R.standard_normal(n) * np.exp(-np.arange(n) / SR * 40)
    return hp(x, 1200) * 1.2 + 0.0
put(sfx, crack(), 22.66, db(-6)); put(sfx, thud(55, 0.6), 22.66, db(-4)); CUES.append((22.66, "CRACK + body thud", "knee hits neck"))
put(sfx, thud(80, 0.3), 21.55, db(-12)); CUES.append((21.55, "dive land", ""))
put(sfx, thud(90, 0.25), 42.8, db(-10)); put(sfx, crack() * 0.5, 42.8, db(-16)); CUES.append((42.8, "save punch", ""))
put(sfx, thud(80, 0.3), 65.15, db(-11)); CUES.append((65.15, "dive again", ""))
def whistle(dur=1.0):
    tt = np.arange(int(dur * SR)) / SR; f = 2850 + 140 * np.sign(np.sin(2 * np.pi * 28 * tt))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, tt / 0.03) * np.minimum(1, (dur - tt) / 0.08)
    return x + 0.1 * bp(R.standard_normal(len(tt)), 2000, 5000)
put(sfx, whistle(0.35), 50.4, db(-17)); put(sfx, whistle(0.35), 50.85, db(-17)); put(sfx, whistle(0.9), 51.3, db(-15)); CUES.append((50.4, "final whistle x3", ""))
def hum(dur):
    tt = np.arange(int(dur * SR)) / SR
    x = 0.5 * np.sin(2 * np.pi * 60 * tt) + 0.25 * np.sin(2 * np.pi * 120 * tt) + 0.1 * np.sin(2 * np.pi * 1800 * tt) * (0.5 + 0.5 * np.sin(2 * np.pi * 3 * tt))
    return x * np.minimum(1, tt / 0.3) * np.minimum(1, (dur - tt) / 0.3)
put(sfx, hum(9.8), 30.7, db(-24)); CUES.append((30.7, "hologram hum", "X-ray insert"))
def blip(f, dur=0.08):
    tt = np.arange(int(dur * SR)) / SR; return np.sin(2 * np.pi * f * tt) * np.exp(-tt * 40)
for k in range(7): put(sfx, blip(900 + 90 * k), 31.0 + 0.3 * k + 0.35, db(-22))
for k in range(5): put(sfx, blip(600, 0.12), 35.9 + 0.24 * k, db(-20))
put(sfx, crack() * 0.8, 37.6, db(-10)); CUES.append((37.6, "vertebra crack", ""))
for k in range(3): put(sfx, thud(50, 0.35), 38.9 + 0.44 * k, db(-10)); 
CUES.append((38.9, "warning heartbeat x3", ""))
put(sfx, whoosh(0.5), 58.25, db(-14)); put(sfx, thud(60, 0.5), 60.55, db(-6)); CUES.append((60.55, "STAMP thud", "BROKEN NECK"))
# bedroom: quiet room tone + clock tick
tick = blip(3000, 0.02)
for k in range(6): put(sfx, tick, 47.4 + 0.5 * k, db(-26))

# ---------------- voice + mix ----------------
v, vsr = sf.read(os.path.join(ROOT, "voice", "voice.wav"), dtype="float64")
if v.ndim > 1: v = v.mean(1)
if vsr != SR: v = librosa.resample(v, orig_sr=vsr, target_sr=SR)
voice = np.zeros(N); voice[:min(N, len(v))] = v[:N]
voice = voice / (np.abs(voice).max() + 1e-9) * db(-3)
# duck music under the voice (envelope follower, ~-8 dB when speaking)
env = lp(np.abs(voice), 6); env = env / (env.max() + 1e-9)
duck = 1 - 0.6 * np.clip(env * 4, 0, 1)
music_g = db(-19) * np.where(np.arange(N) / SR >= 50.4, db(4), 1.0)
mix = voice[:, None] + music * (music_g * duck)[:, None] + sfx * (0.55 + 0.45 * duck)[:, None]
mix /= max(1.0, np.abs(mix).max() / 0.95)
sf.write(os.path.join(HERE, "mix.wav"), mix.astype(np.float32), SR, subtype="PCM_24")
with open(os.path.join(HERE, "cues.md"), "w") as f:
    f.write("# Trautmann sound cues\n\n| t (s) | cue | note |\n|---|---|---|\n")
    for c in sorted(CUES, key=lambda x: x[0]): f.write(f"| {c[0]:.2f} | {c[1]} | {c[2]} |\n")
print("mix.wav", DUR, "s;", CUES[0][2])
