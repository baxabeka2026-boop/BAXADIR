"""Sound of the Wuppertal Short: same synthesised sounds as wu_sound.py (its function blocks are reused), own cue list. Reads out/wuppertal_short/cuts.json + audio/voice.wav -> out/wuppertal_short/mix.wav.   usage: python3 scripts/wu_short_sound.py"""
src_ = open("scripts/wu_sound.py").read().replace("out/wuppertal/", "out/wuppertal_short/")
def part(a, b=None): i = src_.index(a); return src_[i:src_.index(b, i)] if b else src_[i:]
exec(src_[: src_.index("# ---- drone bed")]); exec(part("# ---- ambiences", 'for k in ("titleB"')); exec(part("def bell(", "add(at(")); exec(part("def gavel(", "for a, g in")); exec(part("def mute(", 'mute(T["black1"]'))
t = np.arange(N) / SR; lvl = np.full(N, .5)
for k, v in dict(hookClaw=.9, oneLeft=.95, hookRush=1, title=.5, station=.6, hookNight=.6, removing=.7, hookHang=.95, release=.9, dark=.75, inside=.6, clawNear=1, impact=1, tilt=.9, fall=.9, black=0, ripples=.1, toll=.35, clue2=.55, chain=.5, long=.35, sub=.25, end1=.55).items(): lvl[int(T[k][0] * SR):int(T[k][1] * SR)] = v
lvl = lp(lvl, .9, 2); dr = .5 * np.sin(2 * np.pi * 43.65 * t) + .32 * np.sin(2 * np.pi * 65.4 * t + .4 * np.sin(.3 * t)) + .2 * np.sin(2 * np.pi * 87.3 * t); pad = (dr + lp(hp(rng.standard_normal(N), 160), 800) * .2) * lvl; L += pad * db(-17); R += np.roll(pad, 260) * db(-17)
for k in ("title", "station", "ripples"): river(k, -27)
# hook
add(.02, clank(.62), db(-8)); add(.02, boom(2.2, 44), db(-5)); add(T["oneLeft"][0] + .25, stamp(), db(-7)); add(T["oneLeft"][0] + .25, clank(.55), db(-13)); beat(.9, T["hookRush"][0], 88, db(-10))
train("hookRush", [.2, .4, .75, 1.3], -9, 330, 600); add(T["title"][0] - 1.0, whoosh(1.0), db(-7)); add(T["title"][0], boom(3., 40), db(-3)); add(T["title"][0], clank(.5), db(-7))
train("station", [.2, .6], -15, 140, 300)
for a, p in ((.2, -.4), (.9, .3), (1.6, -.2)): add(T["hookNight"][0] + a, ratchet(4), db(-17), p)
for j in range(3): a = T["removing"][0] + .35 + j * ((D("removing") - 1.1) / 3); add(a, clank(1.0 - .1 * j), db(-15), .3 - .3 * j); add(a + .12, pluck(880 + 110 * j, .7), db(-26))
add(J["lampOff"] - .02, click(900), db(-4)); add(J["lampOff"], stamp(), db(-7)); beat(J["lampOff"] + .3, T["release"][0] + 1, 80, db(-11)); add(J["free"], stamp(), db(-5)); add(J["free"], click(1200), db(-10)); add(J["free"] + .05, pluck(659.3, 1.2), db(-23))
# ride and crash
train("dark", [.6, 1.1], -12, 310, 335); train("inside", [.8, .8], -16, 325, 330, True); train("clawNear", [.7, 1.1], -11, 340, 385); beat(T["dark"][0], T["inside"][0], 84, db(-12)); beat(T["inside"][0], J["hit"], 112, db(-9))
a, b = T["inside"][0], J["hit"]; x = tv(b - a); q = x / x[-1]; r = np.sin(2 * np.pi * np.cumsum(170 + 330 * q ** 2) / SR) + .6 * np.sin(2 * np.pi * np.cumsum(256 + 500 * q ** 2) / SR); add(a, lp(r, 2400) * q ** 2.2, db(-20))
h = J["hit"]; add(h, boom(3., 38), db(7)); add(h, clank(.42), db(3)); add(h, clank(.8), db(-7), -.4); add(h + .09, clank(1.3), db(-10), .4); add(h, bp(nz(2.2), 1200, 7000) * np.exp(-tv(2.2) * 1.9) * (.6 + .4 * np.abs(lp(nz(2.2), 28, 2)) * 18), db(-9)); add(h + .5, groan(2.0, 88), db(-12)); add(T["tilt"][0] + .1, clank(.5), db(-10), .3); add(T["tilt"][0] + .1, groan(1.4, 62), db(-9)); add(T["fall"][0], groan(1.6, 48), db(-10)); add(T["fall"][0] + .2, whoosh(1.5), db(-5))
# toll, blame, chain
add(at("toll", "sterben") - .2, bell(), db(-14)); add(at("toll", "47") - .1, bell(261.6), db(-18)); add(T["clue2"][0] + .1, boom(1.8), db(-13)); add(J["quest"], stamp(), db(-12))
c = T["chain"][0] + .3; k = 0
while c < T["long"][0]: add(c, click(2400 if k % 2 else 1900), db(-26), -.3 if k % 2 else .3); c += .5; k += 1
add(J["no"] + .15, stamp(), db(-7))
for i in range(4): add(J["chain"] + .05 + i * .24, clank(.8 + .12 * i), db(-16 + i)); add(J["chain"] + .05 + i * .24, pluck([880, 988, 1175, 1319][i], .7), db(-30))
# hand-over, subscribe, question
add(T["long"][0] - .3, whoosh(.8), db(-17)); add(T["long"][0] + .25, pluck(523.3, 2.4), db(-22)); add(T["long"][0] + 1.6, pluck(659.3, 2.4), db(-24)); add(T["sub"][0], whoosh(.5), db(-19)); add(J["click"], click(1500), db(-3)); add(J["click"] + .04, pluck(1046.5, 1.4), db(-20)); add(J["click"] + .14, pluck(1318.5, 1.4), db(-22))
add(T["end1"][0], clank(.55), db(-15)); add(T["end1"][0], boom(2.2, 44), db(-9)); beat(T["end1"][0] + .5, TOT - .6, 66, db(-12)); add(at("ask", "sehen"), bell(147.), db(-15))
for k in ("title", "station", "hookNight", "dark", "clue2"): add(T[k][0] - .3, whoosh(.7), db(-20), rng.uniform(-.4, .4))
mute(T["black"][0] - .12, T["ripples"][0] + .05, .12); mute(T["ripples"][1] - .3, T["toll"][0] + .02, .28); k = int(.5 * SR); L[-k:] *= np.linspace(1, 0, k); R[-k:] *= np.linspace(1, 0, k)
exec(part("# ---- voice: place"))
