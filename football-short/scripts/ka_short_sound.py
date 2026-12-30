"""Sound of the Kaprun Short: narrator, natural sounds and effects only, no music. Reuses the synthesis blocks of ka_sound.py with its own cue list. Reads out/kaprun_short/cuts.json + audio/voice.wav -> out/kaprun_short/mix.wav.   usage: python3 scripts/ka_short_sound.py"""
src_ = open("scripts/ka_sound.py").read().replace("out/kaprun/", "out/kaprun_short/")
def part(a, b=None): i = src_.index(a); return src_[i:src_.index(b, i)] if b else src_[i:]
exec(src_[: src_.index("# ---- drone bed")]); J["gaps"] = []; T["black1"] = (T["horn"][0], T["horn"][0])
exec(part("# ---- ambiences", "for k, lv in dict(title=-21")); exec(part("def mute(", 'mute(T["black0"]'))
q = lambda n, w=None: [x["start"] for x in W if int(x["seg"][:2]) == n and (w is None or x["text"].startswith(w))][0]
# quiet room tone so nothing is ever dead silent
x = lp(hp(rng.standard_normal(N), 90), 520); L += x * db(-37); R += np.roll(x, 9000) * db(-37)
for k, lv in dict(home=-21, cab=-21).items(): heater(k, lv)
for k, lv in dict(hole=-23, horn=-19, deep=-21, top=-29).items(): wind(k, lv)
for k, g, lv, u in (("hole", [.7, 1.1], -14, False), ("fire", [.6, .6], -20, True), ("grow", [.7, .7], -18, True), ("brake", [.9, .4, 0, 0], -14, True)): train(k, g, lv, u)
for k, g, lv in (("twelve", [.5, .5], -20), ("walk", [.6, 1.1], -13), ("fire", [.2, .8, 1.], -14), ("grow", [1., 1.5], -10), ("window", [.5, .7], -19), ("flee", [.5, .4], -20), ("man", [.5, .5], -20), ("advice", [.5, .5], -21), ("pass", [1., 1.3], -12), ("chimney", [.6, .5, .25], -21), ("dark", [.12, .5, 1.1], -19), ("above", [.7, .25, .2], -23)): fire(k, g, lv)
# hook: heater switch, stamp, shutter, portal, bell
add(.02, boom(2.2, 42), db(-13)); add(.0, click(900), db(-7)); add(q(2, "nicht"), stamp(), db(-6)); add(T["bahn"][0] - .7, whoosh(.8), db(-13)); add(T["bahn"][0], shutter(), db(-7)); add(T["bahn"][0], boom(1.8, 48), db(-14)); add(q(3, "diesem") - .05, stamp(), db(-13))
beat(T["cab"][0], T["bahn"][0], 76, db(-11)); add(T["hole"][0], boom(3., 38), db(-3)); add(T["tafel"][0], shutter(), db(-8)); add(q(4, "sterben") + .1, bell(), db(-13)); beat(T["twelve"][0], T["horn"][0] - .3, 92, db(-10)); add(T["walk"][0] - .3, whoosh(.9), db(-12)); add(q(6, "brennt"), boom(2.2, 40), db(-7))
# the second before
add(T["horn"][0], shutter(), db(-5)); add(T["horn"][0], boom(2., 46), db(-12)); add(T["fire"][0], click(1100), db(-6)); add(T["grow"][0], boom(2.6, 38), db(-4)); add(T["grow"][0] + .05, hp(bp(nz(1.4), 1500, 7500), 1200) * env(int(1.4 * SR), .02, .8), db(-19))
a = T["brake"][0]; d = 1.5; x = tv(d); f = 1900 - 700 * x / d; sq = (np.sin(2 * np.pi * np.cumsum(f) / SR) + .6 * np.sin(2 * np.pi * np.cumsum(f * 1.51) / SR)) * (.6 + .4 * np.abs(lp(nz(d), 30, 2)) * 14) * np.exp(-x * 1.4) * env(len(x), .05, .5); add(a, hall(sq), db(-21)); add(a + 1.15, hall(clank(.45)), db(-9)); add(a + 1.15, boom(2.2, 42), db(-6)); add(T["deep"][0] + .2, whoosh(1.4), db(-15)); add(q(9, "600"), boom(2., 44), db(-10))
a = T["window"][0]; add(a, hall(dull()), db(0)); add(a, bp(nz(.7), 1800, 8000) * np.exp(-tv(.7) * 9), db(-10))
for i in range(3): add(a + .8 + i * .62, hall(dull(), .6), db(-15), .2 - .2 * i)
# steps in the tunnel
def steps(k, lev, sp=.29):
    c = T[k][0] + .1
    while c < T[k][1] - .15: add(c, hall(dull() * .5 + np.pad(click(1500), (0, len(dull()) - len(click(1500)))) * .5, .6), db(lev + rng.uniform(-3, 2)), rng.uniform(-.5, .5)); c += sp * rng.uniform(.75, 1.2)
steps("walk", -16); steps("flee", -14, .2); steps("pass", -16, .24)
add(T["top"][0], shutter(), db(-5)); add(T["top"][0], boom(1.8, 46), db(-12)); add(T["man"][0] - .3, whoosh(.9), db(-17)); add(q(13, "Gegenteil"), stamp(), db(-10)); add(q(14) - .06, stamp(), db(-11)); add(q(14), boom(2.4, 40), db(-12)); add(T["pass"][0] - .4, whoosh(1.1), db(-9))
# chimney: hot draught up, then calm air
add(T["chimney"][0] - .3, whoosh(.9), db(-17)); add(q(16, "Hitze") - .3, whoosh(2.), db(-13), .3); add(q(16, "Oberhalb"), boom(2., 44), db(-13)); add(q(17), whoosh(2.2), db(-17), -.3); add(q(18, "Luft"), stamp(), db(-15))
# channel, long film, question
add(T["sub"][0], whoosh(.5), db(-19)); add(J["click"], click(1500), db(-3)); add(J["click"] + .07, click(2300), db(-9)); add(T["long"][0] - .25, whoosh(.8), db(-16)); add(T["long"][0] + .1, shutter(), db(-13))
add(q(21) - .75, whoosh(.8), db(-15)); add(q(21, "Feuer"), boom(2.6, 38), db(-11)); add(T["above"][0] - .1, whoosh(.8), db(-16)); wind("above", -26, 380); add(q(22, "Tunnel"), boom(2.4, 36), db(-13)); add(J["quest"], stamp(), db(-16)); add(J["quest"] + .27, stamp(), db(-17)); add(q(23, "gelaufen") + .5, boom(2.2, 40), db(-11))
mute(T["dark"][0] - .02, T["dark"][0] + .12, .02); k = int(.35 * SR); L[-k:] *= np.linspace(1, 0, k); R[-k:] *= np.linspace(1, 0, k)
exec(part("# ---- voice: place"))
