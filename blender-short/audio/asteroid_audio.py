"""Soundtrack, no voice: space drone, entry roar, ground wind, impact boom, rumble, dust wind, dark pulse music. -14 LUFS later."""
import numpy as np, wave, sys
SR = 48000; DUR = 40.0; N = int(SR * DUR); rng = np.random.default_rng(11); T = np.arange(N) / SR
IMP = 556 / 30.0
def lp(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (f / fc) ** 4); return np.fft.irfft(X, len(x))
def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= (1 / (1 + (lo / np.maximum(f, 1)) ** 4)) / (1 + (f / hi) ** 4); return np.fft.irfft(X, len(x))
def ramp(a, b, v0, v1):
    y = np.zeros(N); i0, i1 = int(a * SR), int(b * SR); y[i0:i1] = np.linspace(v0, v1, i1 - i0); return y
def env_between(a, b, fade=0.4):
    y = np.zeros(N); i0, i1 = int(a * SR), int(b * SR); y[i0:i1] = 1; k = int(fade * SR)
    y[i0:i0 + k] = np.linspace(0, 1, k); y[i1 - k:i1] = np.linspace(1, 0, k); return y
noise = rng.standard_normal(N)
mix = np.zeros(N)
# space drone (shots 1-3 and 8)
space = env_between(0, 14.0, 0.8) + env_between(35.0, 40.0, 0.8)
drone = (np.sin(2 * np.pi * 41.2 * T) + 0.5 * np.sin(2 * np.pi * 61.7 * T + 0.3 * np.sin(2 * np.pi * 0.1 * T)) + 0.25 * np.sin(2 * np.pi * 82.4 * T))
mix += 0.18 * drone * space
# dark pulse music: low pulses every beat (100 bpm), rising toward impact; returns softly at the end
beat = 60 / 100
for k in range(int(40 / beat)):
    t0 = k * beat
    if IMP - 0.2 < t0 < IMP + 4.0: continue
    n = int(0.5 * SR); tt = np.arange(n) / SR; g = 0.22 + 0.35 * min(1, t0 / IMP) if t0 < IMP else 0.3
    p = np.sin(2 * np.pi * 55 * tt) * np.exp(-tt / 0.18) + 0.4 * np.sin(2 * np.pi * 110 * tt) * np.exp(-tt / 0.08)
    i = int(t0 * SR); mix[i:i + n] += g * p[:N - i] * (0.4 if t0 >= 35 else 1)
# entry roar: plasma hiss + low roar 8.5 -> 14 (space), the fireball whistle-rush 14 -> impact (ground)
roar = lp(noise, 500) * ramp(8.5, 14.0, 0.0, 0.9) + bp(noise, 800, 4000) * ramp(9.5, 14.0, 0.0, 0.25)
rush = lp(noise, 900) * ramp(14.0, IMP, 0.15, 1.2) + bp(noise, 1500, 6000) * ramp(15.0, IMP, 0.0, 0.35)
mix += roar * env_between(8.5, 14.05, 0.05) + rush * env_between(14.0, IMP + 0.02, 0.05)
# ground wind bed 14 -> 35
mix += 0.12 * bp(noise, 200, 1200) * env_between(14.0, 35.0, 0.6) + 0.5 * lp(noise, 90) * env_between(IMP + 3, 30.0, 2.0)
# impact: silence beat, then boom + crackle + long rumble
n = int(8 * SR); tt = np.arange(n) / SR; i = int(IMP * SR)
boom = np.tanh(3 * np.sin(2 * np.pi * np.cumsum(28 + 80 * np.exp(-tt / 0.12)) / SR)) * np.exp(-tt / 1.6)
crackle = bp(rng.standard_normal(n), 1500, 8000) * np.exp(-tt / 0.6) * (rng.random(n) > 0.995) * 8
rumble = lp(rng.standard_normal(n), 120) * np.exp(-tt / 3.5) * 2.2
mix[i:i + n] += (1.6 * boom + 0.4 * crackle + rumble)[:N - i]
# debris patter 19 -> 23
for k in range(60):
    t0 = IMP + 0.6 + rng.random() * 4.0; m = int(0.08 * SR); x = lp(rng.standard_normal(m), 900) * np.exp(-np.arange(m) / SR / 0.02)
    j = int(t0 * SR); mix[j:j + m] += 0.25 * x[:N - j]
# dust storm hiss 29.5 -> 35
mix += 0.3 * bp(noise, 300, 3000) * env_between(29.5, 35.2, 1.0)
mix = np.tanh(mix * 0.9); mix /= np.abs(mix).max() / 0.9
st = np.stack([mix, np.roll(mix, 240)], 1)
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
print("ok")
