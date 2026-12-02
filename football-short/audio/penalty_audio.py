"""PENALTY short: synthesized soundtrack (no samples, no copyrighted music).
Phonk-style beat (cowbell melody, distorted 808, kick, hats, clap), stadium crowd bed, whistle, kick, whoosh, goal
roar, caption pops. Event times come from src/videos/penalty/story.ts (W and CAPTIONS). Writes audio/penalty_mix.wav
(48 kHz stereo, -14 LUFS after ffmpeg loudnorm in the render step)."""
import numpy as np, wave, os

SR = 48000
DUR = 34.0
N = int(SR * DUR)
rng = np.random.default_rng(7)
t_all = np.arange(N) / SR

W = dict(thinkL=4.2, keeperL=7.2, keeperR=8.5, knows=10.1, knows2=12.0, broke=14.2, whistle=17.4,
         run=19.0, dive=21.2, kick=21.75, cross=26.33, rest=26.75, sit=27.2, celeb=29.0)
CAPS = [4, 96, 152, 214, 256, 304, 362, 424, 514, 576, 638, 668, 790, 876, 952]  # caption start frames

music = np.zeros((N, 2)); sfx = np.zeros((N, 2)); crowd = np.zeros((N, 2))


def put(buf, t0, x, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N: return
    x = x[: N - i]
    if x.ndim == 1:
        l, r = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
        buf[i:i + len(x), 0] += gain * l * x * 1.414; buf[i:i + len(x), 1] += gain * r * x * 1.414
    else:
        buf[i:i + len(x)] += gain * x


def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


def lp(x, a):  # one-pole low-pass, a in (0,1): smaller = darker
    y = np.empty_like(x); s = 0.0
    for i, v in enumerate(x): s += a * (v - s); y[i] = s
    return y


def lp_fast(x, cutoff):
    # FFT brick-ish low-pass with a soft edge (fast for long buffers)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x))


def bp_fast(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= (1 / (1 + (lo / np.maximum(f, 1)) ** 4)) * (1 / (1 + (f / hi) ** 4))
    return np.fft.irfft(X, len(x))


# ---------------- instruments ----------------
def kick(d=0.32):
    n = int(SR * d); t = np.arange(n) / SR
    f = 48 + 110 * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.tanh(2.2 * np.sin(ph) * np.exp(-t / 0.16)) * 0.9


def hat(d=0.05, open_=False):
    n = int(SR * (0.22 if open_ else d))
    x = rng.standard_normal(n); x = x - lp(x, 0.35)
    return x * env(n, 0.001, 0.08 if open_ else 0.018) * 0.35


def clap():
    n = int(SR * 0.22); x = bp_fast(rng.standard_normal(n), 900, 4000)
    e = np.zeros(n)
    for k, o in enumerate([0, 0.011, 0.022]):
        i = int(o * SR); e[i:] += np.exp(-np.arange(n - i) / SR / (0.012 if k < 2 else 0.09))
    return x * e * 0.6


def cowbell(freq, d=0.22):
    n = int(SR * d); t = np.arange(n) / SR
    x = np.sign(np.sin(2 * np.pi * freq * t)) * 0.5 + np.sign(np.sin(2 * np.pi * freq * 1.48 * t)) * 0.5
    x = bp_fast(x, freq * 0.8, freq * 4)
    return x * env(n, 0.001, 0.07) * 0.5


def bass808(freq, d=0.45):
    n = int(SR * d); t = np.arange(n) / SR
    f = freq * (1 + 0.6 * np.exp(-t / 0.02))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.tanh(3.0 * np.sin(ph)) * env(n, 0.003, 0.35) * 0.55


BPM = 130; B = 60 / BPM; S16 = B / 4
# A minor phonk riff (cowbell), 2 bars of 16ths: semitone offsets from A4, None = rest
RIFF = [0, None, 0, 3, None, 0, 7, None, 5, None, 3, None, 0, None, -2, None,
        0, None, 0, 3, None, 0, 7, None, 8, None, 7, None, 5, 3, None, None]
BASS = [(0, 45), (6, 45), (8, 43.65), (12, 41.2), (16, 45), (22, 45), (24, 48.99), (28, 41.2)]  # (16th index, Hz)


def beat_section(t0, t1, level=1.0, cow=True, drums=True, bass=True, hats=True):
    n16 = int((t1 - t0) / S16)
    for i in range(n16):
        tt = t0 + i * S16; k = i % 32; s = i % 16
        if drums:
            if s in (0, 10) or (s == 7 and k >= 16): put(music, tt, kick(), 0.9 * level)
            if s in (4, 12): put(music, tt, clap(), 0.55 * level)
        if hats: put(music, tt, hat(open_=(s % 4 == 2)), (0.35 if s % 2 else 0.55) * level, pan=0.3 if s % 2 else -0.3)
        if cow and RIFF[k] is not None: put(music, tt, cowbell(440 * 2 ** (RIFF[k] / 12) * 1.0), 0.5 * level, pan=-0.15)
        if bass:
            for bi, f in BASS:
                if bi == k: put(music, tt, bass808(f, 0.42 if bi not in (12, 28) else 0.7), 0.85 * level)


# ---------------- arrangement ----------------
# 0-3 s: tension: heartbeat + low drone
for k, tb in enumerate(np.arange(0.2, 3.0, 0.75)):
    put(music, tb, kick(0.25) * 0.8, 0.55); put(music, tb + 0.22, kick(0.2) * 0.6, 0.4)
dr = np.sin(2 * np.pi * 55 * t_all[: int(3.2 * SR)]) * 0.25 + np.sin(2 * np.pi * 82.4 * t_all[: int(3.2 * SR)]) * 0.12
dr *= np.minimum(1, t_all[: len(dr)] / 0.8) * np.minimum(1, (3.2 - t_all[: len(dr)]) / 0.3)
put(music, 0, dr, 0.6)
# 3-12: the beat, light (no 808 until the overthinking spirals)
beat_section(3.0, 10.1, 0.75, bass=False)
beat_section(10.1, 14.2, 0.9)
# 14.2-17.4: "stopped working": beat cuts, two error beeps + a low drone
for k, (tb, f) in enumerate([(14.25, 660), (14.55, 440)]):
    n = int(0.22 * SR); tt = np.arange(n) / SR
    put(sfx, tb, np.sign(np.sin(2 * np.pi * f * tt)) * env(n, 0.002, 0.15) * 0.25, 0.8)
beat_section(15.0, 17.3, 0.55, cow=False, bass=False)
# 17.4-19: whistle, beat back with 808
beat_section(17.6, 19.0, 0.8, cow=False)
# 19-21.75: run-up riser + double-time hats
n = int(2.75 * SR); tt = np.arange(n) / SR
rise = np.sin(2 * np.pi * np.cumsum(200 + 900 * (tt / 2.75) ** 2) / SR) * 0.15 * (tt / 2.75)
noise = bp_fast(rng.standard_normal(n), 1500, 7000) * 0.12 * (tt / 2.75) ** 2
put(music, 19.0, rise + noise, 0.9)
for i in range(int(2.75 / (S16 / 2))): put(music, 19.0 + i * S16 / 2, hat(), 0.3 + 0.4 * i / 40)
for i in range(4): put(music, 19.0 + i * B * 0.75, kick(), 0.7)
# 21.75-26.3: the slow roll: music stops, comedic slow plucks + clock ticks
for i, tb in enumerate(np.arange(22.2, 26.2, 0.5)):
    n = int(0.12 * SR); tt = np.arange(n) / SR
    tick = np.sin(2 * np.pi * (1800 if i % 2 else 1300) * tt) * env(n, 0.0005, 0.012)
    put(sfx, tb, tick, 0.35, pan=0.2 if i % 2 else -0.2)
for i, (tb, f) in enumerate([(22.4, 220), (23.4, 207.65), (24.4, 196), (25.4, 185)]):
    n = int(0.9 * SR); tt = np.arange(n) / SR
    pl = (np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(4 * np.pi * f * tt)) * env(n, 0.002, 0.35)
    put(music, tb, pl, 0.35)
# 26.33: GOAL drop: full beat to the end, fade out
beat_section(26.33, 33.6, 1.0)
fade = np.ones(N); i0 = int(32.6 * SR); fade[i0:] = np.linspace(1, 0, N - i0)
music *= fade[:, None]

# ---------------- sfx ----------------
# caption pops
for fr in CAPS:
    n = int(0.09 * SR); tt = np.arange(n) / SR
    pop = np.sin(2 * np.pi * (900 - 4000 * tt) * tt) * env(n, 0.001, 0.025)
    put(sfx, fr / 30, pop, 0.35)
# thought bubble "bloop"
for tb in (W["thinkL"], W["knows"]):
    n = int(0.25 * SR); tt = np.arange(n) / SR
    put(sfx, tb, np.sin(2 * np.pi * np.cumsum(300 + 900 * tt / 0.25) / SR) * env(n, 0.005, 0.1), 0.4)
# brain overload: wobbly spiral
n = int(1.2 * SR); tt = np.arange(n) / SR
put(sfx, W["knows2"], np.sin(2 * np.pi * np.cumsum(500 + 300 * np.sin(2 * np.pi * 7 * tt)) / SR) * env(n, 0.01, 0.6) * 0.3, 0.8)
# referee whistle: two blasts with a pea trill
for tb, d in ((W["whistle"], 0.32), (W["whistle"] + 0.42, 0.55)):
    n = int(d * SR); tt = np.arange(n) / SR
    f = 3100 + 180 * np.sin(2 * np.pi * 38 * tt)
    wh = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.8 + 0.2 * np.sin(2 * np.pi * 38 * tt))
    wh += bp_fast(rng.standard_normal(n), 2500, 4500) * 0.25
    wh *= np.minimum(1, tt / 0.01) * np.minimum(1, (d - tt) / 0.03)
    put(sfx, tb, wh, 0.35)
# footsteps on the run-up
for i in range(int((W["kick"] - W["run"]) * 4.8)):
    n = int(0.08 * SR); x = lp_fast(rng.standard_normal(n), 400) * env(n, 0.001, 0.02)
    put(sfx, W["run"] + i / 4.8, x, 0.9, pan=0.2 if i % 2 else -0.2)
# keeper dive whoosh
n = int(0.6 * SR); tt = np.arange(n) / SR
wo = bp_fast(rng.standard_normal(n), 300, 2500) * np.sin(np.pi * tt / 0.6) ** 2
put(sfx, W["dive"], wo, 0.8, pan=0.4)
# the kick: thump + leather slap
n = int(0.25 * SR); tt = np.arange(n) / SR
th = np.sin(2 * np.pi * np.cumsum(140 * np.exp(-tt / 0.03) + 60) / SR) * env(n, 0.0005, 0.06)
th += bp_fast(rng.standard_normal(n), 1000, 5000) * env(n, 0.0005, 0.01) * 0.6
put(sfx, W["kick"], th, 1.0)
# goal: boom + net swish
n = int(1.6 * SR); tt = np.arange(n) / SR
boom = np.tanh(2 * np.sin(2 * np.pi * np.cumsum(30 + 60 * np.exp(-tt / 0.08)) / SR)) * env(n, 0.002, 0.5)
boom += lp_fast(rng.standard_normal(n), 300) * env(n, 0.002, 0.15) * 0.8
put(sfx, W["cross"], boom, 1.0)
n = int(0.5 * SR); tt = np.arange(n) / SR
put(sfx, W["cross"] + 0.05, bp_fast(rng.standard_normal(n), 2000, 9000) * env(n, 0.01, 0.15), 0.35)

# ---------------- crowd ----------------
def crowd_noise(d, seed):
    r = np.random.default_rng(seed); n = int(d * SR)
    x = bp_fast(r.standard_normal(n), 250, 2600)
    am = lp_fast(r.standard_normal(n), 3) ; am = 0.7 + 0.3 * am / (np.abs(am).max() + 1e-9)
    return x * am
bed = np.stack([crowd_noise(DUR, 1), crowd_noise(DUR, 2)], 1)
lvl = np.full(N, 0.05)
def ramp(a, b, v0, v1):
    i0, i1 = int(a * SR), int(b * SR); lvl[i0:i1] = np.linspace(v0, v1, i1 - i0)
ramp(0, 3, 0.07, 0.04); ramp(19.0, 21.75, 0.04, 0.12); ramp(21.75, 22.3, 0.12, 0.015); lvl[int(22.3 * SR):int(26.33 * SR)] = 0.015
ramp(26.33, 26.7, 0.015, 0.42); ramp(26.7, 30.5, 0.42, 0.16); ramp(30.5, 34, 0.16, 0.0)
crowd = bed * lvl[:, None]

# ---------------- mix ----------------
mix = music * 0.55 + sfx * 0.8 + crowd * 1.0
mix = np.tanh(mix * 1.2) / 1.2
mix /= np.abs(mix).max() / 0.9
os.makedirs("audio", exist_ok=True)
with wave.open("audio/penalty_mix_raw.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("wrote audio/penalty_mix_raw.wav", DUR, "s")
