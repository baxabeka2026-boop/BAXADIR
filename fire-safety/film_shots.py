# ================================================================== render settings (run inside film.py)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; WB = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
r = sc.render; r.engine = "CYCLES"; r.resolution_x, r.resolution_y = 720, 1280; r.resolution_percentage = int(arg("--scale", 100)); r.fps = FPS; r.use_persistent_data = True; r.threads_mode = "FIXED"; r.threads = int(arg("--threads", 4)); r.image_settings.file_format = "PNG"; r.image_settings.compression = 20
c = sc.cycles; c.samples = int(arg("--samples", 12)); c.use_adaptive_sampling = True; c.adaptive_threshold = .05; c.adaptive_min_samples = 6; c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.denoising_input_passes = "RGB_ALBEDO_NORMAL"; c.denoising_prefilter = "ACCURATE"; c.denoising_quality = "HIGH"
c.max_bounces = 3; c.diffuse_bounces = 1; c.glossy_bounces = 2; c.use_fast_gi = True; c.fast_gi_method = "REPLACE"; c.ao_bounces_render = 1; c.transmission_bounces = 2; c.transparent_max_bounces = 24; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 2.5; c.sample_clamp_direct = 20; c.blur_glossy = 1; c.seed = 1
sc.view_settings.view_transform = arg("--vt", "AgX"); sc.view_settings.look = arg("--look", "AgX - Punchy"); EV = float(arg("--ev", 1.15)); sc.view_settings.exposure = EV

ANCH = {}
def lights(**e):
    for n, o in LIGHTS.items(): v = e.get(n, 0); o.data.energy = v; o.hide_render = v <= 0
def relight(**e):
    for n, v in e.items(): LIGHTS[n].data.energy = v; LIGHTS[n].hide_render = v <= 0
def world(col, s): WB.inputs[0].default_value = lin(col); WB.inputs[1].default_value = s
def cam(p, look, mm=28, roll=0, dof=None, fst=2.0):
    CAM.location = p; q = (V(look) - V(p)).to_track_quat("-Z", "Y"); CAM.rotation_euler = (q.to_matrix() @ Matrix.Rotation(roll, 3, "Z")).to_euler(); cd.lens = mm; cd.dof.use_dof = dof is not None
    if dof is not None: cd.dof.focus_distance = max(.05, (V(dof) - V(p)).dot((V(look) - V(p)).normalized())); cd.dof.aperture_fstop = fst; cd.dof.aperture_blades = 0
_vis = {}
def show(*names):
    for n, objs in SETS.items():
        v = n in names
        if _vis.get(n) != v or n == "room":
            _vis[n] = v
            for o in objs: o.hide_render = not v
def only(o, v):
    for q in [o] + list(o.children_recursive): q.hide_render = not v
_melt = [None]
def melt(a, wilt=0):
    """a: heat damage next to the heater; wilt: the whole tree sags in the fire"""
    k = (round(a, 3), round(wilt, 2))
    if _melt[0] == k: return
    _melt[0] = k; co = TREE["co"].copy(); d = np.linalg.norm(co - np.array([-.42, -.3, .45], np.float32), axis=1); g = np.exp(-(d / .27) ** 2) * a; rr = np.hypot(co[:, 0], co[:, 1]); co[:, 2] -= g * .20 + wilt * (.26 * rr + .04 * np.sin(co[:, 0] * 30) * rr); co[:, :2] *= (1 - .20 * g - .16 * wilt)[:, None]; co[:, 2] = np.maximum(co[:, 2], .015)
    if a > 0: ctr = co.reshape(-1, 3, 3).mean(1, keepdims=True); sh = (1 - .55 * g.reshape(-1, 3, 1)); co = (ctr + (co.reshape(-1, 3, 3) - ctr) * sh).reshape(-1, 3)
    me = TREE["needles"].data; me.vertices.foreach_set("co", co.astype(np.float32).ravel()); q = np.clip(g * 1.8, 0, 1)[:, None]; col = TREE["tint"] * (1 - q) + np.array(lin("#24140a"), np.float32) * q; me.color_attributes["tint"].data.foreach_set("color", col.astype(np.float32).ravel()); me.update()

# ---------------------------------------------------------------- people helpers: hands are given in world space
wr = lambda h, p: h.root.matrix_basis.inverted() @ V(p); wd_ = lambda h, d: h.root.matrix_basis.to_3x3().inverted() @ V(d)
def hand(h, p, d=None, n=None, f="relax", pole=None, w=1):
    q = dict(p=wr(h, p), f=f, w=w)
    if d is not None: q["d"] = wd_(h, d); q["n"] = wd_(h, n)
    if pole is not None: q["pole"] = wd_(h, pole)
    return q
def pointing(h, sd, target, reach=.50, drop=0, n=(0, 0, -1), f="point", w=1):
    """hand between shoulder and target, index finger on the line to the target"""
    s = h.root.matrix_basis @ V(((-.19 if sd == "R" else .19) * h.sc, 0, 1.42 * h.sc)); d = (V(target) - s).normalized(); return hand(h, s + d * reach + V((0, 0, drop)), d, n, f, w=w)
MOOD = {"calm": {}, "warn": {"AK_01_BrowDownLeft": .7, "AK_02_BrowDownRight": .7, "AK_21_EyeWideLeft": .45, "AK_22_EyeWideRight": .45}, "amaze": {"AK_03_BrowInnerUp": .75, "AK_04_BrowOuterUpLeft": .7, "AK_05_BrowOuterUpRight": .7, "AK_21_EyeWideLeft": .55, "AK_22_EyeWideRight": .55},
        "worry": {"AK_03_BrowInnerUp": .9, "AK_21_EyeWideLeft": .35, "AK_22_EyeWideRight": .35, "AK_30_MouthFrownLeft": .3, "AK_31_MouthFrownRight": .3}, "smile": {"AK_44_MouthSmileLeft": .55, "AK_45_MouthSmileRight": .55, "AK_07_CheekSquintLeft": .3, "AK_08_CheekSquintRight": .3, "AK_03_BrowInnerUp": .3},
        "sleep": {"AK_09_EyeBlinkLeft": 1, "AK_10_EyeBlinkRight": 1}, "fear": {"AK_03_BrowInnerUp": .9, "AK_21_EyeWideLeft": .9, "AK_22_EyeWideRight": .9, "AK_25_JawOpen": .35}}
def face(f, mood="calm", talk=False, w=1, phase=0):
    q = {k: v * w for k, v in MOOD[mood].items()}
    if talk: q.update({k: max(v, q.get(k, 0)) for k, v in VIS[f].items()})
    b = {2: .6, 3: 1, 4: .7, 5: .25}.get((f + phase) % 67, 0)
    if b and mood != "sleep": q["AK_09_EyeBlinkLeft"] = q["AK_10_EyeBlinkRight"] = b; q.pop("AK_21_EyeWideLeft", 0); q.pop("AK_22_EyeWideRight", 0)
    return q
def eye(e, p=None):
    """small warm fill just under the lens, so the face reads under the helmet"""
    o = LIGHTS["eye"]; q = V(p) if p is not None else TE.root.location + V((0, 0, 1.6)); c = CAM.location; o.location = c.lerp(q, .45) - V((0, 0, .42)); o.rotation_euler = (q - o.location).to_track_quat("-Z", "Y").to_euler(); o.data.energy = e; o.hide_render = e <= 0
def person(h, loc, rot, clip, t, fc, look=None, **k): h.root.location = loc; h.turn(rot); h.pose(clip, t, face=fc, look=look, **{a: (b(h) if callable(b) else b) for a, b in k.items()})
def teacher(f, t, loc, rot, clip="m_gestic_talk_neutral_01", t0=0, mood="calm", talk=True, look=.85, **k): person(TE, loc, rot, clip, t + t0, face(f, mood, talk), ("at", CAM.location, look) if isinstance(look, (int, float)) else look, **k)

RW0 = START["rewind"]
def room(t, hour, I=0, tf=None, on=True, heat=HBAD, hon=True, big=False, bucket=False, wisp=0, lick=0, spark=0, dam=0, preset="eve", smoke=None, tvon=True):
    show("room", *room.people); room.people = (); clock(hour); tf = t if tf is None else tf; sm = I if smoke is None else smoke; TREE["burn"].default_value = clamp(I * .93); melt(dam, clamp(I * 1.1 - .1) * .8)
    TREE["tinsel"].hide_render = I > .5
    for k, (cd_, sq, p, off, fl) in enumerate(zip(FL, ("tree2", "tree", "tree2"), ((.56, .52, -.10), (.62, 1.0, -.05), (.70, 1.42, -.05)), (0, 1.7, 2.6), (1, -1, -1))): cd_.set(sq, tf + off, p, I * (1 if k else .92), .9 * sm, fl, .55 + .45 * clamp(I * 1.2))
    for k, hz in enumerate(HZ): hz.set(tf, ((.3, -.1, 1.36), (.1, .75, 1.55), (.0, 1.6, 1.72))[k], sm * (.75, 1, 1)[k])
    EMB.set(tf, I, (.6, .7, .6), .8, .55, .55); LK = ((.33, .60, .40), (.25, .66, .36), (.42, .58, .50)); [q.set("tree", t * 1.0 + k * 1.3, p, clamp(lick * 1.3 - .15 * k), .5, 1 - 2 * (k % 2), .55 + .45 * lick) for k, (q, p) in enumerate(zip(LICK, LK))]
    WISP.set("smoke", t + .6, (.30, .62, .46), 0, wisp * 1.2, 1, 1, (.10, .085, .075)); SPARK.set(t, spark, (-.30, .12, .06), .5, 1.7, .6); only(BUCKET, bucket); only(BIG, big)
    for i, s in enumerate(TREE["bm"]): s.default_value = (9 + 9 * max(0, math.sin(t * 2.6 + i * 1.6))) if on else 0
    HEAT.location = heat; HEAT.rotation_euler = (0, 0, .75 if heat[0] > -.6 else .2)
    for s in RODS: s.default_value = 9 if hon else 0
    hp = V(heat); recable(HCORD, [hp + V((.1, .12, .06)), hp + V((.0, -.2, .012)), (-.3, .0, .012), (-.39, .12, .14), (-.39, .155, .07)] if hp.x > -.6 else [hp + V((.1, .12, .06)), hp + V((.3, .3, .012)), (-.6, 1.2, .012), (-.62, 1.78, .14), (-.62, 1.88, .30)])
    inp(TVM, "Emission Strength").default_value = (1.5 + .4 * math.sin(t * 7) + .3 * math.sin(t * 2.3)) if tvon else 0; LSE.default_value = 3 if preset == "eve" else .0; LAMPE.default_value = 2.2 if preset == "eve" else 0; only(tv, True); LIGHTS["hglow"].data.color = lin("#ff8a4a")[:3]
    for o, q in SNOW: o.location = (wx - .5 + ((q[0] + .03 * math.sin(t + q[1] * 9)) % 1), 1.880, wz + .66 - 1.32 * ((q[2] + t * .09 * (1 + q[3])) % 1))
    fl = 1 + .18 * math.sin(tf * 21) + .12 * math.sin(tf * 33 + 1); E = dict(eve=(34, 3, 26, 16, 17, "#4a4238", .22), night=(0, 26, 3, 1.5, 0, "#1c2b55", .32), dim=(7, 9, 15, 8, 0, "#2c3552", .28))[preset]
    lights(ceil=E[0], moon=E[1], front=E[2], rim=E[3], lamp=E[4], f1=48 * I * fl, f2=34 * I * (2 - fl), tglow=3.2 if on else 0, hglow=5 if hon else 0, tvl=(4 if tvon else 0)); world(E[5], E[6])
room.people = ()
EYE = {"stop": 9, "teach": 9, "wide": 16, "market": 14, "meter": 14, "five": 8, "bucket": 12, "run": 8, "door": 3, "call": 8, "final": 9, "socket": 14}
def bedroom(f, t, fire):
    show("bed", "dad", "mom", "kid"); quilt(t); DG.default_value = (5 + 1.6 * math.sin(t * 19) + 1 * math.sin(t * 31)) if fire else .015; [h.set(t, p, (1, .8)[k] if fire else 0) for k, (h, p) in enumerate(zip(BHZ, ((21.15, .55, .9), (20.9, .2, 1.3))))]; lights(b_door=(58 + 16 * math.sin(t * 19) + 10 * math.sin(t * 31)) if fire else 0, b_moon=16 if fire else 34, b_fill=1.5 if fire else 8); world("#1c2b55", .35)
    for k, (h, x, hy, z) in enumerate(((DAD, -.68, 1.70, .345), (MOM, 0, 1.63, .34), (KID, .58, 1.30, .32))):
        h.root.location = B + V((x, .93 - hy, z)); h.root.rotation_euler = (-pi / 2, 0, 0); br = .012 * math.sin(t * 1.5 + k); dn = (lambda s: dict(p=(s * .26 * (1 if k < 2 else .8), -.02, .82 if k < 2 else .6), f="relax", pole=(s, .2, 0)))
        h.pose("m_idle_neutral_01", .5 + k, face={**MOOD["sleep"], "AA_VI_10_aa": (.10, .0, .16)[k] * (1 + .5 * math.sin(t * 1.5 + k))}, lh=dn(1), rh=dn(-1), look=((-.42, .22, -.30)[k] + br, .16), tilt=(.10, -.06, .12)[k])
_dopM = Matrix.Rotation(-.10, 4, "X")
def doppi():
    H = SEL.world("Head"); dop.matrix_basis = Matrix.Translation(H.translation) @ (SEL.root.matrix_basis.to_3x3() @ (H.to_3x3().normalized() @ SEL.rest[HU.IX["Head"]].to_3x3().inverted() @ Matrix.Rotation(pi / 2, 3, "Z"))).to_4x4() if 0 else Matrix.Translation(H @ (SEL.rest[HU.IX["Head"]].to_3x3().inverted() @ V((-.010, 0, .172)))) @ (H.to_3x3().normalized() @ SEL.rest[HU.IX["Head"]].to_3x3().inverted() @ Matrix.Rotation(pi / 2, 3, "Z")).to_4x4() @ _dopM
def hold_box(h, c, a, wid=.29, zz=.40):
    """both palms on the sides of a box standing at c, turned by a"""
    x = V((math.cos(a), math.sin(a), 0)); y = V((-x.y, x.x, 0)); out = {}
    for sd, s in (("L", 1), ("R", -1)):
        q = 1 if (h.root.matrix_basis.to_3x3() @ V((s, 0, 0))).dot(x) > 0 else -1; fw = y if (y.dot(h.root.matrix_basis.to_3x3() @ V((0, -1, 0))) > 0) else -y; out["lh" if sd == "L" else "rh"] = hand(h, V(c) + x * q * (wid / 2 + .025) + V((0, 0, zz)) - fw * .10, fw + V((0, 0, .15)), -x * q, "flat", pole=x * q * .8 + V((0, 0, -.8)))
    return out

def update(f):
    t = f / FPS; s = next(q for q in SH if q["a"] <= f <= q["b"]); i = s["id"]; u = (f - s["a"]) / max(1, s["b"] - s["a"] + 1); T = t - s["a"] / FPS; e = ease(u); sh = lambda a, k=0: a * (math.sin(t * 13.7 + k) + .6 * math.sin(t * 23.1 + k * 2)); hh = lambda a=.004, k=0: a * (math.sin(t * 1.9 + k) + .6 * math.sin(t * 3.1 + 2 * k))   # hh: hand-held drift
    ANCH.clear(); sc.view_settings.exposure = EV; [q.o.__setattr__("hide_render", True) for q in FL + LICK + [WISP, WSM, WFL, SFL] + SSM + HF + HZ + BHZ + HHZ]
    if i == "fire": k = u ** .8; cam((mix(-.25, .2, k), mix(-3.1, -2.0, k), mix(.85, 1.15, k) + sh(.006)), (mix(.35, .5, k), 1, mix(1.35, 1.32, k) + sh(.008, 2)), mix(25, 27, k), .02 * math.sin(t)); room(t, 3, 1, preset="night", tvon=False, on=False); sc.view_settings.exposure = EV - .5
    elif i == "sleep": cam(B + V((mix(-.30, -.12, e) + hh(), mix(-1.15, -.85, e), 2.5)), B + V((-.05, .47, .3)), 31); bedroom(f, t, True)
    elif i == "stop":
        cam((.0, mix(-3.15, -3.0, u), 1.52), (-.02, 0, 1.44), 34, dof=(-.05, -1.45, 1.5), fst=2.8); room.people = ("teacher",); room(t, 3, 1, tf=START["stop"] + .06, preset="night", on=False, tvon=False); relight(front=30); p = ease(T / .20); sc.view_settings.exposure = EV - .3
        teacher(f, t, (mix(-.75, -.10, p), -1.15, 0), 0, "m_gestic_talk_angry_01", 1, "warn", rh=lambda h: hand(h, V((mix(-.35, -.30, p), mix(-1.3, -1.72, p), mix(1.0, 1.44, p))), (0, -.12, 1), (0, -1, -.1), "flat", (-1, .2, -.6)))
    elif i == "rewind":
        k = ease(clamp((T - .1) / 1.55)); I = clamp(1 - k * 1.25); cam((mix(.05, .35, e), mix(-3.35, -3.1, e), 1.3), (.3, 0, 1.33), 28, mix(-.04, .05, e)); room(t, 27 - 9 * k, I, tf=START["stop"] - 2.2 * k, preset="eve" if k > .55 else "night", on=k > .8, big=True, tvon=k > .8, smoke=I); q = pop(clamp(T / .3)); BIG.scale = (max(.01, q),) * 3; bigclock(27 - 9 * k); out = ease(clamp((T - 1.40) / .25)); BIG.location = (.25, -1.2, 1.35 + 2.2 * out)
        if .35 < k: g = clamp((k - .35) / .6); relight(ceil=34 * g, front=mix(5, 26, g), rim=16 * g, lamp=17 * g); LSE.default_value = 3 * g; LAMPE.default_value = 2.2 * g
        else: relight(front=9)
    elif i == "teach":
        cam((.06 + hh(), mix(-2.95, -2.7, e), 1.52), (.02, -.6, 1.42), 38, dof=(-.12, -1.15, 1.6), fst=1.6); room.people = ("teacher",); room(t, 18.0, 0); teacher(f, t, (-.14, -1.05, 0), 0, "m_gestic_talk_excited_01", 2.2, "amaze")
    elif i == "wide":
        cam((mix(.20, .02, e) + hh(), mix(-3.7, -3.4, e), 1.46), (.0, .6, 1.16), 25); room.people = ("teacher",); room(t, 18.0, 0); w1 = ease((t - word("Sanab")) / .4); teacher(f, t, (-.86, -.55, 0), .30, "m_gestic_talk_neutral_01", 3, "calm", look=mix(.55, .95, w1), lh=lambda h: hand(h, vmix((-.22, -.92, 1.16 + .02 * math.sin(t * 4)), (-.42, -1.05, 1.12), w1), (.9, .1, .1), (0, -.35, 1), "open", (.5, .4, -1), w=mix(ease(T / .4), .0, w1)))
        ANCH.update(p1=(.62, 1, 1.78), p2=(-.17, .6, .74), p3=(1.0, .55, .95), p4=(-.35, .15, .14), p5=(-.18, 1.88, .40))
    elif i == "market":
        show("market", "seller", "dad", "teacher", "mom"); world("#1d2947", .5); lights(m_key=150, m_fill=36, m_top=38, m_back=130)
        cam(M + V((mix(.42, .12, e) + hh(), mix(-3.9, -3.4, e), 1.55)), M + V((.10, .2, 1.30)), 29, dof=M + V((0, -.45, 1.4)), fst=1.3); g = ease((t - word("archani") + .1) / .75); person(SEL, M + V((-.02, 1.05, 0)), .12, "m_gestic_talk_relaxed_01", t, face(f, "smile", False, phase=20), ("at", M + V((-.4, -.6, 1.6)), .7)); doppi(); ab = mix(0, .55, g); bc = M + V((mix(-.42, -.60, g), mix(-.02, -1.02, g), mix(.89, .72, g) + .14 * math.sin(pi * g))); BOX.location = bc; BOX.rotation_euler = (0, 0, ab); BOX.scale = (1,) * 3
        DAD.root.location = M + V((mix(-.42, -.40, g), mix(-.62, -.56, g), 0)); DAD.turn(mix(pi - .05, .55, g)); DAD.pose("m_idle_neutral_01", t, face=face(f, "smile", False, phase=9), look=("at", vmix(M + V((-.3, .9, 1.6)), bc + V((0, 0, .8)), g), .7), **hold_box(DAD, bc, ab, .27, .42))
        teacher(f, t, M + V((.80, -.62, 0)), -.35, "m_gestic_talk_neutral_02", 1, "worry", look=("at", vmix(CAM.location, bc + V((0, 0, .9)), .25 + .5 * g), .8)); person(MOM, M + V((mix(2.4, .9, u), 3.6, 0)), -pi / 2, "m_walk_neutral", t, face(f), None, loop="wrap")
    elif i == "clock6": cam((mix(-.12, -.14, e), mix(.75, 1.05, e), 2.04), (-.145, 1.88, 2.11), 36, dof=(-.15, 1.86, 2.12), fst=2); room(t, mix(17.97, 18, clamp(T / .4)), 0)
    elif i == "heater":
        cam((mix(-1.0, -.82, e) + hh(), mix(-1.5, -1.2, e), mix(.78, .64, e)), (.10, .85, .56), 33, dof=(-.10, .68, .42), fst=2.0); room(t, 18.05, 0); ANCH.update(c=(.03, .74, .44))
    elif i == "melt":
        a = ease((t - word("Issiqda") + .25) / 1.7); fl = clamp((t - word("yonib") + .1) / .5); cam((mix(-.30, -.20, e) + hh(.003), mix(-.62, -.42, e), mix(.80, .70, e)), (.16, .72, .50), 36, dof=(.24, .62, .46), fst=1.7); room(t, 18.4, 0, dam=a, wisp=clamp(a * 1.5), lick=fl); LIGHTS["f1"].location = (.22, .40, .62); relight(f1=14 * fl * (1 + .2 * math.sin(t * 23)), ceil=20, front=12, lamp=9)
    elif i == "meter":
        m = ease((T - .15) / .85); h_ = HBAD.lerp(HGOOD, m); cam((mix(-.28, -.34, e) + hh(), -3.35, 1.32), (-.26, .6, .98), 27); room.people = ("teacher",); room(t, 18.5, 0, heat=h_); HEAT.rotation_euler = (0, 0, mix(.75, .2, m)); a = mix(.75, .2, m); x = V((math.cos(a), math.sin(a), 0)); top = h_ + V((-math.sin(a) * .03, math.cos(a) * .03, .635)); up = ease((T - 1.05) / .3)
        k = dict(lean=(mix(.55, 0, up), 0, 0), z=mix(-.12, 0, up), mix=None); teacher(f, t, h_ + V((.44, -.26, 0)), mix(-1.45, -.55, up), "m_idle_neutral_01", 0, "calm", look=("at", vmix(h_ + V((0, 0, .5)), CAM.location, up), .8), rh=lambda h: hand(h, top + V((.085, -.03, .06)), (-.75, .3, -.6), (-.5, .15, -.85), "hold", w=1 - up), feet=True, **k); ANCH.update(a=(-.86, .35, .5), b=(.10, .35, .5))
    elif i in ("wire", "xray", "newwire"):
        show("wire"); hot = i == "xray"; world("#1a100c", .5); zap = max(0, math.sin(t * 17) * math.sin(t * 7.3)) ** .5 if hot else 0
        if i == "newwire":
            y = ease((t - word("almashtiring") + .28) / .4); cam(Wi + V((mix(.35, .05, e), -3.3, 1.15)), Wi + V((0, 0, .50)), 34, dof=Wi + V((0, -.1, .34)), fst=.28); OLD.location = Wi + V((0, 0, 3.4 * ease((T - .1) / .55))); NEW.location = Wi + V((0, 0, -1.4 * (1 - y) if y > 0 else -3)); INA.default_value = 1; HOT.default_value = 0; WSP.set(t, 0, (0, 0, 0)); lights(w_key=170, w_rim=110); ANCH.update(ok=tuple(Wi + V((0, 0, 1.55))))
        else:
            OLD.location = Wi; NEW.location = Wi + V((0, 0, -3)); xr = ease(T / .45) if hot else 0; cam(Wi + (V((mix(-1.5, -.15, e), mix(-2.5, -2.1, e), 1.05)) if i == "wire" else V((mix(-.15, .20, e) + sh(.006), mix(-2.1, -1.55, e), .95))), Wi + V((mix(-.9, 0, e) if i == "wire" else 0, 0, .36)), 36, dof=Wi + V((0, -.15, .36)), fst=.26); HOT.default_value = xr * (.8 + 1.6 * zap); WSP.set(t, xr, Wi + V((0, -.12, .32)), 1.2, 1.5, 1.1); WSM.set("smoke", t, Wi + V((0, .05, .25)), 0, .95 * xr, 1, 1, (.09, .075, .065)); WFL.set("tree2", t, Wi + V((.02, .02, .22)), .8 * xr * clamp((T - .7) / .6), .3); lights(w_key=170 - 70 * xr, w_rim=110, w_hot=xr * (14 + 60 * zap)); ANCH.update(c=tuple(Wi + V((0, -.1, .34))))
    elif i in ("strip", "overload", "outlet"):
        show("strip"); world("#241c16", .5); tw_ = [word("girlyanda", 0), word("televizor") - .1, word("isitgich", 1) - .1]; hot = ease(T / 1.0) if i == "overload" else (1 - .0 * T if i == "outlet" else 0); hs_ = hot if i == "overload" else (1 - ease((T - .2) / .5) if i == "outlet" else 0); mv = ease((T - .15) / 1.05) if i == "outlet" else 0; ox = V((.55, 2.95, 2.1))
        if i == "outlet": cam(S0 + V((mix(.1, .50, mv), mix(-4.8, -3.4, mv), mix(2.6, 2.6, mv))), S0 + V((mix(.05, .52, mv), mix(0, 2.0, mv), mix(.7, 1.65, mv))), 32, dof=S0 + vmix((0, 0, .5), (.55, 2.7, 2.1), mv), fst=.35); ANCH.update(ok=tuple(S0 + ox + V((0, -.1, 1.2))))
        else: j = sh(.010) * hot; cam(S0 + V((mix(-.6, .15, e) + j, mix(-5.0, -4.5, e), mix(2.9, 2.5, e) + j)), S0 + V((0, 0, .74)), 32, dof=S0 + V((0, -.2, .5)), fst=.35)
        for k in range(3):
            a = ease((t - tw_[k] + .22) / .28); base = V((-.95 + .95 * k, 0, .44)); p = base + V((0, -.15 * (1 - a), 2.8 * (1 - a))); d = V((0, 0, 1)); shk = hs_ * .015 * math.sin(t * 40 + k)
            if k == 2 and mv > 0: p = base.lerp(ox + V((0, -.12, 0)), mv) + V((0, -.9, .55)) * math.sin(pi * mv); d = V((0, 0, 1)).lerp(V((0, -1, 0)), ease(mv * 1.3)).normalized()
            PLUGS[k].location = S0 + p + V((shk, 0, 0)); PLUGS[k].rotation_euler = d.to_track_quat("Z", "Y").to_euler(); q = S0 + p + d * .62; g = V(((-1.7, .55, 2.0)[k], (.5, 1.5, .4)[k], 0)); recable(PCAB[k], [q, q + d * .45 + V((0, 0, .02)), q + d * .60 + g * .22 + V((0, 0, -.10)), S0 + V((base.x + g.x * .75, g.y * 1.2, .08)), S0 + V((base.x + g.x * 2.2, g.y * 1.55, .08))])
        co = SCO.copy(); sag = hot; co[:, 2] += sag * (-.10 * np.exp(-((co[:, 0] - .95) / .45) ** 2) - .012 * np.sin(co[:, 0] * 9 + 1)) * (co[:, 2] > 0); co[:, 1] *= 1 + .10 * sag * np.exp(-((co[:, 0] - .95) / .5) ** 2); SBODY.data.vertices.foreach_set("co", co.ravel()); SBODY.data.update(); SHOT.default_value = hot
        for k in range(3): SOCK[k].location.z = .425 - (.085 * sag if k == 2 else 0); SOCK[k + 3].location.z = .418 - (.085 * sag if k == 2 else 0)
        SSM[0].set("smoke", t, S0 + V((.95, .1, .4)), 0, 1.0 * hs_, 1, 1, (.05, .042, .038)); SSM[1].set("smoke", t + 1.9, S0 + V((.80, .3, .4)), 0, .8 * hs_, -1, 1, (.035, .03, .028)); SFL.set("tree2", t, S0 + V((.95, -.28, .30)), clamp(hs_ * 1.6 - .6) * (i == "overload"), .3); SSP.set(t, hs_ * (i == "overload"), S0 + V((.95, -.2, .5)), 1.3, 1.4, 1.3); lights(s_key=300 - 110 * hs_, s_rim=120, s_hot=70 * hs_ * (1 + .3 * math.sin(t * 27)))
    elif i == "five":
        cam((mix(.15, .08, e) + hh(), mix(-2.9, -2.7, e), 1.54), (.02, -.5, 1.46), 38, dof=(-.18, -1.1, 1.6), fst=1.6); room.people = ("teacher",); room(t, 23, 0, preset="dim", heat=HGOOD, hon=False, tvon=False); up = ease(T / .4); teacher(f, t, (-.18, -1.0, 0), .05, "m_gestic_talk_neutral_01", 5, "amaze", rh=lambda h: hand(h, V((-.46, -1.34, mix(1.05, 1.50, up))), (.05, -.05, 1), (.2, -1, 0), "point", (-.7, .3, -1)))
    elif i == "unplug":
        tp = word("uzing") + .1; g = ease((T - .05) / .9); pl = ease((t - tp) / .3); off = t > tp + .06; o = V((-.18, 1.886, .30)); cam((mix(-.44, -.38, e) + hh(.002), mix(.70, .78, e), mix(.66, .60, e)), (-.17, 1.80, .42), 34, dof=(-.18, 1.80, .32), fst=2.4); room.people = ("dad", "uplug"); room(t, 23.2, 0, preset="dim", heat=(-1.6, -1.8, 0), hon=False, tvon=False, on=not off); [only(q, False) for q in (HPL, STRIP, CORDS[0], CORDS[1], CORDS[2], HCORD, *SPL)]; relight(front=6, rim=5, ceil=17 if not off else 9, moon=9)
        y = -.17 * pl; UPL.location = o + V((0, y, 0)); q = o + V((0, y - .07, 0)); recable(UCO, [q, q + V((0, -.03, -.004)), q + V((.03, -.06, -.10)), (-.06, 1.60, .02), (.12, 1.45, .008), (.35, 1.25, .010), (.62, 1.05, .05)])
        LIGHTS["hglow"].location = (-.62, .95, 1.05); LIGHTS["hglow"].data.color = lin("#ffd9ac")[:3]; relight(hglow=6 if not off else 3.5); person(DAD, (-.62, 1.50, 0), pi - .60, "m_crouch_idle", t, face(f), ("at", o, .8), z=-.24, rh=lambda h: hand(h, vmix((-.30, 1.42, .50), o + V((-.012, y - .150, .030)), g), (.05, 1, -.20), (-.10, -.2, -1), "pinch", (.6, -.3, -.4))); ANCH.update(ok=(-.18, 1.88, .47))
    elif i == "clock3": k = ease(T / .95); cam((-.14, mix(.80, 1.15, e), 2.06), (-.145, 1.88, 2.11), 36, dof=(-.15, 1.86, 2.12), fst=2); room(t, mix(23, 27, k), 0, preset="night", on=False, heat=HGOOD, hon=False, tvon=False); relight(front=9)
    elif i == "quiet": cam((mix(-.15, .05, u), mix(-3.2, -2.7, u), 1.2), (.22, 1, 1.22), 26); room(t, 3.02, 0, preset="night", on=False, heat=HGOOD, hon=False, tvon=False); relight(front=8, moon=34)
    elif i == "sleep2": cam(B + V((mix(-.2, -.02, e) + hh(), mix(-.85, -1.0, e), 2.5)), B + V((-.05, .47, .3)), 31); bedroom(f, t, False)
    elif i == "bucket":
        st = ease((t - word("suv") + .05) / .3); cam((mix(.12, .0, e) + sh(.004), mix(-3.55, -3.25, e), 1.45), (-.02, .3, 1.20), 28); room.people = ("teacher", "dad"); room(t, 3.1, .8, preset="night", on=False, heat=HGOOD, hon=False, tvon=False, spark=.9, bucket=True, smoke=.9); relight(front=22, rim=8); sc.view_settings.exposure = EV - .25
        dw = clamp(T / .55); DAD.root.location = V((mix(-1.15, -.72, ease(dw)), -.62, 0)); DAD.turn(2.15); fw = DAD.root.matrix_basis.to_3x3() @ V((0, -1, 0)); sd_ = DAD.root.matrix_basis.to_3x3() @ V((1, 0, 0)); bk = DAD.root.location + fw * .40 + V((0, 0, .74)); BUCKET.location = bk; BUCKET.rotation_euler = (0, mix(.20, .04, st), 2.15)
        DAD.pose("m_walk_neutral" if dw < 1 else "m_idle_neutral_01", t, "wrap" if dw < 1 else True, face=face(f, "fear", False), look=("at", vmix((.62, 1, 1.3), TE.root.location + V((0, 0, 1.65)), st), .8), lh=hand(DAD, bk + sd_ * .165 - fw * .05 + V((0, 0, .235)), fw + V((0, 0, -.3)), -sd_, "hold"), rh=hand(DAD, bk - sd_ * .165 - fw * .05 + V((0, 0, .10)), fw + V((0, 0, -.2)), sd_, "hold"))
        teacher(f, t, (mix(1.25, .52, st), mix(-.9, -.72, st), 0), mix(-1.2, -.62, st), "m_gestic_talk_angry_01", 2, "warn", look=("at", vmix(DAD.root.location + V((0, 0, 1.6)), CAM.location, ease((t - word("tokka") + .2) / .3)), .8), rh=lambda h: hand(h, vmix((.5, -1.0, 1.1), (-.02, -.98, 1.30), st), (-.15, 0, 1), (-1, .1, 0), "flat", (.2, -.5, -1)))
        ANCH.update(x=tuple(bk + V((0, 0, .15))))
    elif i in ("run", "door", "call"):
        cl = ease((T - .1) / .5) if i == "door" else (1 if i == "call" else 0); on = i != "call"; fl = 1 + .2 * math.sin(t * 21); show("hall", "teacher", *(("dad", "mom", "kid") if i == "run" else ()), *(("phone",) if i == "call" else ())); world("#38465e", .35); DOOR.rotation_euler = (0, 0, mix(-1.9, 0, cl)); HBS.default_value = 1.1 * fl; lights(h_key=52, h_cool=22, h_top=14, h_fire=95 * fl * (1 - cl))
        if i == "run":
            cam(D0 + V((.10 + sh(.004), -3.1, 1.30)), D0 + V((.0, 1, 1.12)), 28)
            for k, (P, x, d, sp, cl_) in enumerate(((KID, .08, -.1, 3.0, "m_run_neutral"), (MOM, .30, .75, 3.0, "f_run_neutral"), (DAD, -.26, 1.35, 3.0, "m_run_neutral"))): yy = 1.0 + d - sp * T; person(P, D0 + V((x * clamp(1.9 - yy, .3, 1.5), yy, 0)), 0, cl_, t + k * .23, face(f, "fear", False, phase=k * 9), ("at", CAM.location, .5), loop="wrap")
            teacher(f, t, D0 + V((.98, .62, 0)), -.75, "m_gestic_talk_excited_01", 4, "warn", lh=lambda h: hand(h, D0 + V((.62 - .10 * math.sin(t * 13), -.02, 1.22 + .05 * math.sin(t * 13))), (-.2, -1, .15), (-1, 0, 0), "flat"))
        elif i == "door":
            cam(D0 + V((mix(.25, .15, e), -2.8, 1.36)), D0 + V((0, 1, 1.18)), 29); hd = DOOR.matrix_basis @ V((.88, -.09, 1.02)); teacher(f, t, D0 + V((mix(.95, .42, cl), mix(.50, .42, cl), 0)), pi + mix(.9, .25, cl), "m_idle_neutral_01", 0, "warn", False, look=("at", D0 + V((0, 1.2, 1.4)), .6), rh=lambda h: hand(h, hd + V((.03, -.12, .02)), (-.35, 1, 0), (-.2, .1, -1), "hold"), lh=lambda h: hand(h, vmix(D0 + V((.55, .2, 1.1)), D0 + V((-.02, .92, 1.38)), cl), (0, .6, .9), (0, 1, -.3), "flat"))
        else:
            up = ease(T / .35); cam(D0 + V((.10 + hh(), mix(-2.4, -2.15, e), 1.52)), D0 + V((-.02, 0, 1.42)), 38, dof=D0 + V((0, -.75, 1.42)), fst=2.6); teacher(f, t, D0 + V((-.10, -.35, 0)), .05, "m_gestic_talk_neutral_01", 9, "calm", lh=lambda h: hand(h, D0 + V((.20, mix(-.62, -.86, up), mix(1.05, 1.32, up))), (-.35, -.12, .94), (.12, 1, .1), "hold", (.8, .2, -1)))
            pc, R3 = TE.grip("L", .075); pt_ = pc + V((-.005, -.012, .055)); to = (CAM.location - pt_).normalized(); X = V((0, 0, 1)).cross(to).normalized(); PHONE.matrix_basis = Matrix.Translation(pt_) @ Matrix((X, to.cross(X), to)).transposed().to_4x4() @ Matrix.Rotation(.08, 4, "Z")
        for k, (h_, p) in enumerate(zip(HF, ((-.45, 3.1, -.1), (.5, 3.5, -.1)))): h_.set(("tree", "tree2")[k], t + k * 1.4, D0 + V(p), 1 if on and cl < .98 else 0, .6 if cl < .98 else 0, 1 - 2 * k)
        HHZ[0].set(t, D0 + V((0, 2.0, .9)), 1.0 if cl < .98 else 0); HHZ[1].set(t, D0 + V((0, .75, 1.72)), .75 * (1 - .8 * cl), (.045, .032, .026)); HEM.set(t, 1 - cl, D0 + V((0, 2.2, .7)), .9, .7, .6)
    elif i in ("final", "socket"):
        tp = TL["dur"] - .95; off = t > tp; room.people = ("teacher",)
        if i == "final":
            cam((.06 + hh(), mix(-2.95, -2.75, e), 1.54), (.0, -.5, 1.44), 38, dof=(-.12, -1.05, 1.6), fst=1.6); room(t, 20, 0, heat=HGOOD, hon=False, on=True, tvon=False); w2 = ease((t - word("Izohga")) / .3); teacher(f, t, (-.12, -1.0, 0), 0, "m_gestic_talk_neutral_02", 7, "smile", rh=lambda h: hand(h, V((-.30, -1.45, 1.10 + .02 * math.sin(t * 8))), (.25, -.75, -.65), (.2, -.5, -.6), "point", w=w2))
        else:
            g = ease((T - .05) / .5) * (1 - ease((t - tp + .25) / .4)); cam((mix(.12, .02, e) + hh(), mix(-3.35, -3.05, e), 1.42), (-.06, .5, 1.14), 28); room(t, 20, 0, heat=HGOOD, hon=False, on=not off, tvon=False); teacher(f, t, (-.78, -.40, 0), mix(.25, .75, g), "m_gestic_talk_neutral_01", 11, "calm" if not off else "smile", look=("at", vmix(CAM.location, (-.18, 1.5, .5), .28 * g), .85), lh=lambda h: hand(h, vmix((-.45, -.85, 1.05), (-.36, .02, .98), g), V((-.18, 1.88, .3)) - V((-.36, .02, .98)), (0, -.3, -1), "point", (.6, -.3, -1), w=max(g, .001))); ANCH.update(o=(-.18, 1.88, .30))
            if off: relight(ceil=22, moon=9, front=22, lamp=15)
            if t > tp + .25: TE.keys["AK_09_EyeBlinkLeft"].value = 1; TE.face_on["AK_09_EyeBlinkLeft"] = 1

    if i in EYE: eye(EYE[i])

with Set("uplug"): UPL = empty((0, 0, 0)); UPLP = plug("#12331f"); UPLP.parent = UPL; UPLP.rotation_euler = (pi / 2, 0, 0); UCO = cable([(0, 0, 0)] * 7, .0032, wg, n=12)
def proj(): cm = lambda p: world_to_camera_view(sc, CAM, V(p)); return {k: [round(cm(p).x, 4), round(1 - cm(p).y, 4)] for k, p in ANCH.items()}
if __name__ == "__main__":
    out = os.path.join(HERE, "out")
    if "--anchors" in A:
        R = []
        for f in range(N): update(f); bpy.context.view_layer.update(); R.append(proj())
        json.dump(R, open(os.path.join(out, "anchors.json"), "w")); print("anchors", len(R))
    elif "--stills" in A:
        os.makedirs(out + "/stills", exist_ok=True)
        for f in [int(x) for x in arg("--stills").split(",")]:
            t0 = time.time(); update(f); r.filepath = f"{out}/stills/s_{f:04d}.png"; t1 = time.time(); bpy.ops.render.render(write_still=True); print("STILL", f, round(t1 - t0, 1), round(time.time() - t1, 1), flush=True)
    elif "--render" in A:
        fd = out + "/" + arg("--dir", "frames"); os.makedirs(fd, exist_ok=True); a, b, st = int(arg("--from", 0)), int(arg("--to", N - 1)), int(arg("--step", 1))
        for f in range(a, b + 1, st):
            p = f"{fd}/f_{f:04d}.png"
            if os.path.exists(p) and os.path.getsize(p) > 5000: continue
            update(f); t0 = time.time(); r.filepath = p + ".tmp.png"; bpy.ops.render.render(write_still=True); os.replace(p + ".tmp.png", p); print("F", f, round(time.time() - t0, 1), flush=True)
