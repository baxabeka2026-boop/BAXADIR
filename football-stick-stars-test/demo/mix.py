#!/usr/bin/env python3
"""Messi vs Ronaldo (Football Stick Stars): synthesized score + foley from events.json + Kokoro voice -> out/mix.wav.
Instruments are modelled in numpy (pizzicato = Karplus-Strong, kalimba/marimba/glockenspiel/vibraphone = decaying partials),
foley from $LIB/core/audio/sfx.py. Run with the library's python: $LIB/.venv/bin/python mix.py"""
import json, os, sys
import numpy as np, soundfile as sf
LIB = os.environ.get("LIB", os.path.expanduser("~/lemo-opuscar"))
sys.path.insert(0, LIB)
from core.audio import sfx as X
SR = X.SR
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
EVJ = json.load(open(os.path.join(HERE, "events.json")))
DUR = EVJ["dur"]; N = int(DUR * SR)
R = np.random.default_rng(10)
L = {"01": .8, "02": 6.0, "03": 10.6, "04": 14.2, "05": 17.2, "06": 22.2, "07": 27.8, "08": 32.4, "09": 35.2}
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR

def partials(f, d, parts, tau):
    t = T(d); x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / (tau * k)) for r, a, k in parts)
    return x * np.minimum(1, t / .003)
def kalimba(m, d=1.2): return partials(hz(m), d, [(1, 1, 1), (5.4, .25, .2), (11.1, .08, .1)], .45)
def marimba(m, d=.9): return partials(hz(m), d, [(1, 1, 1), (4.0, .3, .25), (9.9, .08, .1)], .3)
def glock(m, d=1.6): return partials(hz(m), d, [(1, 1, 1), (2.76, .5, .5), (5.4, .25, .3), (8.9, .1, .2)], .6)
def vib(m, d=3.0):
    t = T(d); return partials(hz(m), d, [(1, 1, 1), (4.0, .2, .3), (10, .05, .1)], 1.2) * (1 + .25 * np.sin(2 * np.pi * 5.5 * t))
def pizz(m, d=.8):
    n = int(d * SR); p = max(2, int(SR / hz(m))); buf = R.uniform(-1, 1, p); out = np.empty(n)
    for i in range(n):
        v = buf[i % p]; out[i] = v; buf[i % p] = .5 * (v + buf[(i + 1) % p]) * .996
    return X.lp(out * np.exp(-np.arange(n) / SR * 5), 1800)

music = np.zeros((N, 2)); sfxb = np.zeros((N, 2)); voice = np.zeros((N, 2))
# ---------- score: 104 BPM, F major, pizz walking bass + marimba off-beats, a lift for the records ----------
B = 60 / 104
prog = [[41, 53, 57, 60], [38, 50, 53, 57], [46, 53, 58, 62], [48, 55, 60, 64]]   # F Dm Bb C
t = .4; bar = 0
while t < DUR - 2.5:
    ch = prog[bar % 4]
    for b in range(4):
        tb = t + b * B
        if tb > DUR - 2.5: break
        X.add(music, pizz(ch[0] + (0, 7, 12, 7)[b] - 12), tb, .5, -.1)
        if t > 5.5:
            X.add(music, marimba(ch[1 + b % 3] + 12), tb + B / 2, .16, .35 - .7 * (b % 2))
        if t > 10.2 and b in (0, 2):
            X.add(music, X.lp(X.noise(.05), 3000) * X.env_exp(.05, .012), tb, .05, .2)   # brushed tick
    t += 4 * B; bar += 1
# closing chord (F major) on the handshake lift
for m, p in zip([53, 57, 60, 65, 69], [-.4, -.2, 0, .2, .4]): X.add(music, vib(m, 4.0), 39.15, .18, p)
music[:int(.3 * SR)] = 0
# ---------- foley from events ----------
up = 0
for e in EVJ["ev"]:
    ty, at = e["type"], e["t"]
    if ty == "pop": X.add(sfxb, X.pop(.8), at, .5)
    elif ty == "popsmall": X.add(sfxb, X.pop(.4), at, .12, R.uniform(-.8, .8))
    elif ty == "tick": X.add(sfxb, glock(84, .6), at, .12, -.3)
    elif ty == "sweep":
        x = X.bp(X.noise(.7), 600, 4000) * np.sin(np.pi * T(.7)) ** 2
        X.add(sfxb, x * np.linspace(1, .2, len(x)), at, .16, -1); X.add(sfxb, x * np.linspace(.2, 1, len(x)), at, .16, 1)
    elif ty == "cheer": X.add(sfxb, X.roar(1.6, .6), at, .18)
    elif ty == "stack": X.add(sfxb, kalimba(72 + [0, 2, 4, 5, 7, 9, 11, 12][e["i"]]), at, .35, .4 if at < 14 else -.4)
    elif ty == "stack2": X.add(sfxb, marimba(67 + [0, 2, 4, 7, 9][e["i"]]), at, .4, -.4 if at < 19.5 else .4)
    elif ty == "record":
        for k, m in enumerate([84, 88, 91]): X.add(sfxb, glock(m), at + k * .07, .22)
    elif ty == "drop":
        for k in range(6): X.add(sfxb, X.thump(.4, 90 - k * 6), at + k * .07, .18, R.uniform(-.5, .5))
    elif ty == "jump": X.add(sfxb, X.whoosh(.3, .7), at, .25)
    elif ty == "land": X.add(sfxb, X.thump(.9, 60), at, .45); X.add(sfxb, X.roar(1.4, .5), at + .05, .14)
    elif ty == "lift":
        for k, m in enumerate([65, 69, 72, 77, 81]): X.add(sfxb, kalimba(m, 1.0), at - .3 + k * .06, .2, -.3 + .15 * k)
    elif ty == "turn": X.add(sfxb, X.whoosh(.25, .4), at, .15)
    elif ty == "steps":
        for k in range(4): X.add(sfxb, X.step(.5), at + k * .3, .25, -.3 + .2 * k)
    elif ty == "clasp": X.add(sfxb, X.click(.6, .8), at, .4); X.add(sfxb, X.thump(.3, 120), at, .2)
    elif ty == "pulse":
        for k in range(8): X.add(sfxb, glock(77 + [0, 2, 4, 5, 7, 9, 11, 12][k], 1.0), at + k * .1, .13, -.6 + .17 * k)
    elif ty == "chord": pass
# ---------- voice ----------
for k, t0 in L.items():
    v, sr = sf.read(os.path.join(ROOT, "voice", k + ".wav"), dtype="float64")
    if v.ndim > 1: v = v.mean(1)
    if sr != SR:
        import soxr; v = soxr.resample(v, sr, SR)
    X.add(voice, X.compress(v / np.abs(v).max() * .8), t0, 1.0)
# ---------- mix: music ~10 dB under the voice, ducked while speaking ----------
env = X.lp(np.abs(voice.mean(1)), 5); env /= env.max() + 1e-9
duck = 1 - .55 * np.clip(env * 5, 0, 1)
mix = voice + music * .6 * duck[:, None] + sfxb * (.6 + .4 * duck[:, None])
mix = X.limit(mix / max(1, np.abs(mix).max() / .9))
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
sf.write(os.path.join(HERE, "out", "mix.wav"), mix.astype(np.float32), SR)
print("mix.wav", DUR, "s")
