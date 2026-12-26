# ================================================================== props (run inside film.py)
def wall_clock(loc, R=.17, parent=None, open_dial=False):
    e = empty(loc, parent); m = brass if open_dial else mat("crim", "#3a2416", .3, coat=.6)
    if open_dial: m = mat("goldc", "#d9a441", .25, 1, emit="#ffb648", strength=.55); torus(R * 1.05, R * .045, (0, 0, 0), m, e, 128, 16, (pi / 2, 0, 0)); torus(R * .985, R * .012, (0, -.012, 0), m, e, 128, 10, (pi / 2, 0, 0))
    else: lathe([(R * .97, 0), (R * 1.0, .012), (R * 1.09, .03), (R * 1.12, .02), (R * 1.13, 0)], (0, 0, 0), m, e, 96).rotation_euler = (pi / 2, 0, 0)
    if not open_dial: cyl(R, .006, (0, -.004, 0), mat("dial", "#f1ecdd", .55), e, seg=96, rot=(pi / 2, 0, 0))
    hm = mat("goldh", "#f0c060", .3, .6, emit="#ffc45a", strength=1.1) if open_dial else inkm
    for i in range(60):
        a = i * pi / 30; q = R * .91; big = i % 5 == 0; box((R * (.028 if big else .010), .0015 + .01 * open_dial, R * (.09 if big else .045)), (q * math.sin(a), -.0085, q * math.cos(a)), hm, e, 0, rot=(0, a, 0))
    for i in range(12): a = i * pi / 6; text(str(i or 12), R * .19, (R * .72 * math.sin(a), -.0085, R * .72 * math.cos(a)), hm, e, ext=.0004 + .006 * open_dial)
    h = empty((0, -.016, 0), e); box((R * .05, .003, R * .56), (0, 0, R * .2), hm, h, .001); mi = empty((0, -.021, 0), e); box((R * .032, .003, R * .84), (0, 0, R * .32), hm, mi, .001); cyl(R * .045, .02, (0, -.018, 0), hm, e, rot=(pi / 2, 0, 0))
    def tset(hours): h.rotation_euler = (0, hours / 12 * 2 * pi, 0); mi.rotation_euler = (0, hours * 2 * pi, 0)
    return e, tset
def plug(color, scale=1):
    e = empty(); m = pbr("plug" + color, color, .42, noise=(300, .04, 2, .001)); lathe([(.0185, 0), (.0195, .002), (.0195, .010), (.0175, .014), (.0165, .030), (.012, .042), (.006, .046)], (0, 0, 0), m, e, 40)
    for k in range(4): torus(.0072 - .0004 * k, .0014, (0, 0, .047 + .0045 * k), m, e, 24, 8)
    for x in (-.0095, .0095): cyl(.0024, .019, (x, 0, -.0095), steel, e, seg=20, bevel=.0006)
    e.scale = (scale,) * 3; return e
def outlet(loc, parent=None, rot=(pi / 2, 0, 0), s=1.0):
    e = empty(loc, parent); e.rotation_euler = rot; e.scale = (s,) * 3; box((.084, .084, .010), (0, 0, .004), white, e, .004, 4); lathe([(.0225, .0085), (.0235, .0100), (.0245, .0105), (.026, .0098), (.0265, .0085)], (0, 0, 0), white, e, 48); cyl(.0225, .002, (0, 0, .0084), mat("sockin", "#b8b3a6", .5), e, seg=48)
    for x in (-.0095, .0095): cyl(.0029, .002, (x, 0, .0089), black, e, seg=16)
    for z in (-.0205, .0205): box((.005, .003, .002), (0, z, .0098), steel, e, 0)
    return e
def heater():
    e = empty(); body = pbr("hbody", "#3a3c41", .45, noise=(90, .05), smudge=.12); box((.46, .13, .5), (0, .03, .34), body, e, .018, 4); box((.40, .02, .42), (0, -.036, .34), mat("refl", "#cfa67a", .16, 1), e, .004); rods = []
    for i in range(3): m = mat("rod%d" % i, "#ff7a3a", .4, emit="#ff7a1c", strength=2.6); cyl(.007, .37, (0, -.056, .21 + .13 * i), m, e, rot=(0, pi / 2, 0), seg=16); cyl(.011, .38, (0, -.056, .21 + .13 * i), mat("quartz", "#ffd8c0", .1, alpha=.25), e, rot=(0, pi / 2, 0), seg=20); rods.append(inp(m, "Emission Strength"))
    for i in range(17): cyl(.0014, .42, (0, -.082, .145 + .0245 * i), steel, e, rot=(0, pi / 2, 0), seg=8)
    for x in (-.2, 0, .2): cyl(.002, .42, (x, -.084, .34), steel, e, seg=8)
    for x in (-.17, .17): box((.035, .26, .03), (x, .02, .022), black, e, .01)
    for x in (.14, .19): cyl(.014, .014, (x, -.038, .572), black, e, rot=(pi / 2, 0, 0), seg=24)
    cable([(-.09, .03, .585), (-.085, .03, .625), (0, .03, .635), (.085, .03, .625), (.09, .03, .585)], .009, black, e); return e, rods
def sofa(loc, rot, L=2.0):
    e = empty(loc); e.rotation_euler = (0, 0, rot); m = pbr("sofam", "#5d5a55", .95, None, (1, 1), "cloth_h", .5, (30, 30)); m2 = pbr("sofap", "#8c2430", .95, None, (1, 1), "cloth_h", .5, (14, 14)); soft((L, .92, .30), (0, 0, .22), m, e, puff=0)
    for x in (-.25, .25): soft((L * .46, .72, .20), (x * L * .94, -.06, .43), m, e, puff=.2); soft((L * .46, .22, .52), (x * L * .94, .30, .68), m, e, (.16, 0, 0), .1)
    for x in (-1, 1): soft((.20, .92, .56), (x * L * .53, 0, .32), m, e, puff=0)
    soft((.42, .16, .40), (-L * .33, .10, .70), m2, e, (.3, .1, .2), .4); return e
def drape(x0, x1, y, z0, z1, m, folds=9, amp=.035, seed=0):
    bm = bmesh.new(); uv = bm.loops.layers.uv.new(); nx, nz = folds * 12, 14; r = np.random.default_rng(seed); ph = r.uniform(0, 6, 3); g = []
    for j in range(nz + 1):
        w = j / nz; row = []
        for i in range(nx + 1): u = i / nx; p = u * folds * 2 * pi + .5 * math.sin(u * 9 + ph[0]); row.append(bm.verts.new((x0 + (x1 - x0) * u + .012 * math.sin(p * 2 + w), y + amp * (.75 + .35 * (1 - w)) * math.sin(p) + .012 * math.sin(p * .37 + ph[1] + (1 - w) * 3), z0 + (z1 - z0) * w)))
        g.append(row)
    for j in range(nz):
        for i in range(nx):
            f = bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
            for l, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))): l[uv].uv = (a / nx, b / nz)
    return from_bm(bm, "drape", m)

def tvmat():
    m = mat("tvs", "#050608", .12, emit="#5f8fd0", strength=.8, coat=1); nt = m.node_tree; t = nt.nodes.new("ShaderNodeTexImage"); t.image = image("tv", False); nt.links.new(t.outputs[0], next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED").inputs["Emission Color"]); return m
# ================================================================== ROOM
with Set("room"):
    box((4.6, 5.8, .1), (0, -.9, -.05), floorm, bevel=0); box((1.75, 2.45, .012), (-.05, -.55, .006), pbr("rug", "#6d1218", .96, "carpet", (1, 1), "carpet_h", .6), bevel=0)
    for s in (-1, 1):                                                                            # fringe
        r = np.random.default_rng(3 + s); n = 420; x = -.05 + np.linspace(-.87, .87, n) + r.uniform(-.002, .002, n); y = np.full(n, -.55 + s * 1.225); a = np.stack([x, y, np.full(n, .008)], 1); d = np.stack([r.uniform(-.012, .012, n), np.full(n, s * .05) * r.uniform(.8, 1.1, n), np.full(n, -.005)], 1); w = np.array([.0012, 0, 0]); K_ = np.stack([a - w, a + w, a + d], 1).reshape(-1, 3); tris("fringe", K_, mat("frm", "#d8c8a4", .95))
    box((4.6, .1, 2.8), (0, 1.95, 1.4), wallm, bevel=0); box((.1, 5.8, 2.8), (-2.05, -.9, 1.4), sidew, bevel=0); box((.1, 5.8, 2.8), (2.1, -.9, 1.4), sidew, bevel=0); box((4.6, 5.8, .1), (0, -.9, 2.8), ceilm, bevel=0)
    box((4.6, .022, .09), (0, 1.889, .045), trim, bevel=.006); box((.022, 5.8, .09), (-1.99, -.9, .045), trim, bevel=.006); box((.022, 5.8, .09), (2.04, -.9, .045), trim, bevel=.006)
    for q in (0, 1, 2): box((4.6, .035 + .03 * q, .022), (0, 1.885 - .015 * q, 2.70 + .022 * q), trim, bevel=.006)
    wx, wz = -1.12, 1.62; box((1.06, .02, 1.36), (wx, 1.895, wz), mat("night", "#05070d", .08, emit="#16264a", strength=.35, coat=1), bevel=0); rs = np.random.default_rng(8)
    for i in range(22): q = rs.uniform(0, 1, 4); ball(.008 + .012 * q[2], (wx - .48 + .96 * q[0], 1.884, wz - .62 + .55 * q[1]), mat("city%d" % (i % 3), "#ffcf8a", .5, emit=("#ffc070", "#ffe2b0", "#ff9a50")[i % 3], strength=2.2), scale=(1, .05, 1), seg=12)
    for z in (-.70, .22, .70): box((1.14, .05, .05), (wx, 1.872, wz + z), trim, bevel=.008)
    for x in (-.55, 0, .55): box((.05, .05, 1.42), (wx + x, 1.872, wz), trim, bevel=.008)
    box((1.24, .16, .03), (wx, 1.84, wz - .74), trim, bevel=.008); SNOW = []; sm = mat("flake", "#ffffff", .5, emit="#cfdcf5", strength=.7)
    for i in range(34): SNOW.append((ball(.0045, (0, 1.872, 0), sm, seg=8), rs.uniform(0, 1, 4)))
    cyl(.012, 1.62, (wx, 1.78, 2.50), brass, rot=(0, pi / 2, 0)); cur = pbr("curt", "#6e2a2f", .85, None, (1, 1), "cloth_h", .35, (30, 60)); drape(wx - .80, wx - .46, 1.78, .03, 2.49, cur, 6, .032, 1); drape(wx + .46, wx + .80, 1.78, .03, 2.49, cur, 6, .032, 2)
    LAMP = mat("lampg", "#f3ead8", .5, emit="#ffd9a6", strength=2.2); LAMPE = inp(LAMP, "Emission Strength"); lathe([(.20, 0), (.21, .012), (.21, .03), (.17, .034)], (-.02, .15, 2.716), brass, None, 64); lathe([(.001, -.075), (.07, -.070), (.13, -.052), (.175, -.022), (.19, .002)], (-.02, .15, 2.722), LAMP, None, 64)
    CLOCK, clock = wall_clock((-.15, 1.885, 2.12), .165); TREE = real_tree((.62, 1.0, 0))
    paper = lambda n, c, m=0: pbr(n, c, .34, noise=(26, .10, 3, .006), metal=m, smudge=.08)
    for i, (x, y, s, h, c1, c2, r) in enumerate(((1.16, .5, .32, .22, "#20406e", "#c9a24a", .3), (.98, .20, .20, .16, "#9c1b28", "#e8e2d2", -.4), (.40, .40, .24, .13, "#2d5a3c", "#c9a24a", .15), (1.42, .18, .22, .28, "#c9b58c", "#8c1c22", .7))):
        g = empty((x, y, 0)); g.rotation_euler = (0, 0, r); m1, m2 = paper(f"gift{i}", c1), mat(f"rib{i}", c2, .22, .3); box((s, s * .8, h), (0, 0, h / 2), m1, g, .004); box((s * 1.006, s * .09, h * 1.012), (0, 0, h / 2), m2, g, .001); box((s * .09, s * .806, h * 1.012), (0, 0, h / 2), m2, g, .001)
        for a in range(6): torus(s * .10, s * .020, (s * .07 * math.cos(a * pi / 3), s * .07 * math.sin(a * pi / 3), h + s * .06), m2, g, 24, 6, (pi / 2 + .5, 0, a * pi / 3 + pi / 2)).scale = (1, 1, 2.2)
    tv = empty((-1.45, 1.15, 0)); tv.rotation_euler = (0, 0, .62); wd = pbr("cab", "#5a3c26", .42, "wood", (1, 1), "wood_h", .1, smudge=.1, coat=.2); box((1.15, .40, .44), (0, .02, .27), wd, tv, .006); [box((.36, .012, .36), (x, -.186, .27), wd, tv, .004) for x in (-.38, 0, .38)]; [ball(.010, (x, -.2, .30), brass, tv) for x in (-.25, .13, .25)]; box((1.02, .03, .60), (0, 0, .86), black, tv, .006); box((.3, .2, .012), (0, 0, .497), black, tv, .004); box((.05, .03, .1), (0, .02, .54), black, tv, .004); TVM = tvmat(); box((.99, .004, .565), (0, -.0165, .862), TVM, tv, 0)
    LP = empty((-1.78, 1.50, 0)); cyl(.13, .02, (0, 0, .01), brass, LP, bevel=.004, seg=40); cyl(.009, 1.5, (0, 0, .75), brass, LP); LSH = mat("shade", "#e9d3a6", .9, emit="#ffb566", strength=3.0); lathe([(.19, 1.36), (.13, 1.66)], (0, 0, 0), LSH, LP, 48); LSE = inp(LSH, "Emission Strength")
    sofa((1.52, -1.25, 0), -pi / 2, 1.9)
    for x, z, w, h in ((-.62, 1.52, .22, .30), (-.62, 1.20, .22, .22)): pass
    fr = mat("frame", "#2b1a10", .35, coat=.4)
    for x, z, w, h, c in ((1.55, 1.75, .40, .52, "carpet"), (1.62, 1.22, .24, .30, "ikat2")): box((w + .05, .02, h + .05), (x, 1.889, z), fr, bevel=.005); box((w, .004, h), (x, 1.877, z), pbr("pic" + c, "#888888", .5, c, (1, 1)), bevel=0)
    HEAT, RODS = heater(); HBAD, HGOOD = V((-.17, .72, 0)), V((-1.12, .35, 0)); outlet((-.62, 1.898, .30)); outlet((-.18, 1.898, .30))
    STRIP = empty((-.35, .18, .012)); STRIP.rotation_euler = (0, 0, .12); box((.36, .062, .036), (0, 0, .018), white, STRIP, .008, 4); [cyl(.0215, .003, (-.13 + .082 * i, 0, .0362), mat("sk", "#b8b3a6", .5), STRIP, seg=32) for i in range(4)]
    wg, wb, wh = mat("wg", "#12331f", .5), black, mat("wh", "#cfc9bb", .5)
    CORDS = [cable([(.62, .9, .05), (.45, .5, .016), (.2, .25, .016), (-.05, .1, .02), (-.22, .165, .13), (-.22, .165, .085)], .0045, wg), cable([(-1.3, 1.0, .1), (-1.0, .4, .010), (-.75, .0, .016), (-.55, .02, .12), (-.48, .163, .13), (-.48, .163, .085)], .0045, wb), cable([(-.53, .16, .03), (-.9, .5, .014), (-.75, 1.1, .008), (-.3, 1.5, .008), (-.18, 1.80, .16), (-.18, 1.80, .29), (-.18, 1.85, .30)], .005, wh)]
    SPL = []
    for x, c in ((-.22, "#12331f"), (-.48, "#17181c")): p = plug(c); p.location = (x, .166, .05); SPL.append(p)
    HPL = plug("#cfc9bb"); HPL.location = (-.18, 1.886, .30); HPL.rotation_euler = (pi / 2, 0, 0); HCORD = cable([(0, 0, 0)] * 5, .0045, dgrey)
    BUCKET = empty((0, 0, 0)); bm_ = pbr("buck", "#8f959b", .34, metal=.9, smudge=.14); lathe([(.095, 0), (.10, .004), (.136, .26), (.142, .262), (.142, .268), (.132, .266), (.092, .01)], (0, 0, 0), bm_, BUCKET, 48); cyl(.128, .004, (0, 0, .236), mat("water", "#1f3a44", .03, coat=1), BUCKET, seg=48); cable([(-.139, 0, .255), (-.12, 0, .34), (0, 0, .40), (.12, 0, .34), (.139, 0, .255)], .004, steel, BUCKET)
    BIG, bigclock = wall_clock((.25, -1.2, 1.35), .62, open_dial=True)
    EMB = K.Puffs(110, "ember", mat("ember", "#ffb02e", .5, emit="#ff7a10", strength=16), 5); SPARK = K.Puffs(60, "ember", mat("spark", "#fff0a0", .5, emit="#ffe38a", strength=22), 11)
    FL = [Card(2.05, 3.2, name="flA"), Card(1.85, 2.9, name="flB"), Card(1.7, 2.7, name="flC")]; LICK = [Card(.34, .55, name="lick%d" % i) for i in range(3)]; WISP = Card(.5, .9, True, "wisp"); HZ = [Haze(4.4, 1.5, 3, "hz0"), Haze(4.4, 1.3, 9, "hz1", (.055, .032, .022)), Haze(4.2, 1.1, 17, "hz2")]
    light("ceil", "AREA", (-.3, -.5, 2.72), (-.2, 0, 0), 1.3, "#ffd2a0"); light("moon", "AREA", (-1.1, 1.7, 1.7), (.1, -1.6, .4), .9, "#7fa4ff"); light("front", "AREA", (-1.6, -3.3, 2.3), (0, 0, 1.1), 1.4, "#ffe4c6"); light("rim", "AREA", (1.75, 1.2, 2.45), (-.2, -1.0, 1.4), .7, "#ffb878"); light("lamp", "POINT", (-1.78, 1.42, 1.5), size=.12, color="#ffb060")
    light("f1", "POINT", (.45, .15, 1.0), size=.3, color="#ffa050"); light("f2", "POINT", (.55, .5, 1.9), size=.3, color="#ff9440"); light("tglow", "POINT", (.35, .1, .9), size=.35, color="#ffb873"); light("hglow", "POINT", (0, 0, .4), size=.14, color="#ff8a4a"); light("eye", "AREA", (0, -2.4, 1.25), (0, -1, 1.55), .55, "#ffe2c4"); light("tvl", "AREA", (-1.25, .85, .9), (0, -1.2, .8), .6, "#6fa0ff")

# ================================================================== PEOPLE
def tame(h, spec=.32):
    for m in h.mesh.data.materials:
        b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Specular IOR Level"].default_value = spec if "helmet" not in m.name else .5
TE, DAD, MOM, KID, SEL = [Human(n) for n in ("teacher", "dad", "mom", "kid", "seller")]
for n, h in (("teacher", TE), ("dad", DAD), ("mom", MOM), ("kid", KID), ("seller", SEL)): tame(h); SETS[n] = list(h.objs)
dp = pbr("dopm", "#0d0d10", .85, "doppi", (1, 1), "cloth_h", .4, (10, 10)); K.textures(); dop = empty((0, 0, 0)); box((.178, .196, .075), (0, 0, .03), dp, dop, .016, 4)
SETS["seller"] += [dop, *dop.children]
PHONE = empty((0, 0, 0)); box((.074, .155, .009), (0, 0, 0), black, PHONE, .004, 4); PSCR = mat("pscr", "#05070a", .1, emit="#0c2a18", strength=1); box((.069, .149, .0006), (0, 0, .0048), PSCR, PHONE, 0); text("101", .040, (0, .030, .0056), mat("w", "#ffffff", .4, emit="#ffffff", strength=2.4), PHONE, (0, 0, 0), .0001); cyl(.011, .0006, (0, -.045, .0054), mat("callb", "#24d15a", .4, emit="#24d15a", strength=2), PHONE, seg=32); SETS["phone"] = [PHONE, *PHONE.children]

# ================================================================== BEDROOM
B = V((20, 0, 0))
with Set("bed"):
    box((4, 5, .1), B + V((0, 0, -.05)), floorm, bevel=0); bw = pbr("bwall", "#9fb0bd", .85, "wallp", (4, 2.8), "wallp_h", .15, tint="#8fa9bd"); box((4, .1, 2.8), B + V((0, 1.75, 1.4)), bw, bevel=0); box((.1, 5, 2.8), B + V((-1.7, 0, 1.4)), bw, bevel=0); box((4, 5, .1), B + V((0, 0, 2.8)), ceilm, bevel=0)
    soft((2.15, 2.15, .20), B + V((-.05, .12, .10)), pbr("korpa", "#7a1f3a", .7, "ikat2", (1.2, 1.2), "ikat_h", .5, (1, 1)), puff=0); soft((2.02, 2.02, .06), B + V((-.05, .14, .205)), pbr("sheet", "#d9d4c8", .9, noise=(7, .5, 5, .03)), puff=0)
    for i, x in enumerate((-.68, 0, .58)): soft((.60, .42, .17), B + V((x, .93, .30)), pbr("pil%d" % i, ("#dcd8cd", "#d7ccb8", "#c3cfdb")[i], .92, noise=(6, .6, 5, .03)), puff=.25)
    GX, GY = 150, 110; bm = bmesh.new(); uv = bm.loops.layers.uv.new(); gr = [[bm.verts.new((0, 0, 0)) for i in range(GX + 1)] for j in range(GY + 1)]
    for j in range(GY):
        for i in range(GX):
            f = bm.faces.new((gr[j][i], gr[j][i + 1], gr[j + 1][i + 1], gr[j + 1][i]))
            for l, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))): l[uv].uv = (a / GX * 2.3, b / GY * 1.65)
    qm_ = pbr("quilt", "#a3164a", .62, "ikat2", (1, 1), "ikat_h", .9, (1, 1)); QUILT = from_bm(bm, "quilt", qm_, None, B + V((-.05, 0, 0))); from tex import fbm; WR = fbm(GY + 1, GX + 1, 31, 1.5, 1.3, .8); WR2 = fbm(GY + 1, GX + 1, 33, 1.0, 2.2, .7)
    def quilt(t):
        x = np.linspace(-1.16, 1.16, GX + 1)[None]; y = np.linspace(-1.06, .60, GY + 1)[:, None]; h = 0
        for k, (cx, w, top, feet) in enumerate(((-.63, .42, .315, 1.7), (.05, .41, .305, 1.62), (.63, .36, .27, 1.22))): b = np.exp(-(np.abs(x - cx) / w) ** 4); h = np.maximum(h, top * (1 + .035 * math.sin(t * 1.5 + k) * np.exp(-((y - .35) / .3) ** 2)) * b * (1 - .22 * np.clip((.25 - y) / .5, 0, 1) + .26 * np.exp(-((y - .93 + feet) / .13) ** 2)) * np.clip((y + feet - .55) / .15, .12, 1))
        z = .235 + h + .011 * WR * (.5 + 1.6 * h) + .0035 * WR2 - .24 * np.clip((np.abs(x) - 1.04) / .10, 0, 1) - .2 * np.clip((-y - .98) / .08, 0, 1) + .03 * np.exp(-((y - .56) / .035) ** 2) - .05 * np.clip((y - .575) / .025, 0, 1)
        co = np.stack([np.broadcast_to(x, z.shape) + .006 * WR2, np.broadcast_to(y, z.shape) + .010 * WR, z], -1); QUILT.data.vertices.foreach_set("co", co.astype(np.float32).ravel()); QUILT.data.update()
    box((.04, .95, 2.05), B + V((1.72, .55, 1.02)), mat("doorglow", "#201008", .5, emit="#ff8a2c", strength=1), bevel=0); DG = inp(bpy.data.materials["doorglow"], "Emission Strength")
    for y in (.03, 1.07): box((.10, .08, 2.12), B + V((1.63, y, 1.06)), trim, bevel=.006)
    box((.10, 1.12, .08), B + V((1.63, .55, 2.12)), trim, bevel=.006); BHZ = [Haze(1.7, 1.6, 5, "bh0", (.09, .035, .016)), Haze(1.8, 1.4, 12, "bh1", (.04, .022, .016))]
    light("b_door", "AREA", B + V((1.5, .4, 1.4)), B + V((-.5, .5, .3)), .9, "#ff9242"); light("b_moon", "AREA", B + V((-1.4, -1.6, 2.3)), B + V((0, .6, .3)), .9, "#86a8ff"); light("b_fill", "AREA", B + V((0, -1.5, 2.6)), B + V((0, .6, .2)), 1.6, "#ffcf9e")

# ================================================================== BAZAAR (winter evening)
M = V((40, 0, 0))
with Set("market"):
    box((12, 16, .1), M + V((0, 4, -.05)), pbr("ground", "#6d6a66", .5, "concrete", (6, 8), "plaster", .5, (9, 12), smudge=.32), bevel=0); sky = mat("sky", "#05070d", .9, emit="#101a30", strength=1.1); box((26, .1, 14), M + V((0, 11.5, 5)), sky, bevel=0)
    cloth = pbr("ccl", "#7c1822", .9, "ikat2", (4, 1), "cloth_h", .4, (60, 20), tint="#d0a0a0"); box((2.9, .62, .84), M + V((.25, .32, .42)), pbr("cnt", "#5b3b24", .6, "floor", (2, .5), "floor_h", .4), bevel=.01); drape(M.x - 1.2, M.x + 1.7, -.03, .12, .87, cloth, 16, .012, 5); box((2.94, .70, .03), M + V((.25, .32, .875)), pbr("cnt2", "#8a6238", .5, "floor", (2.2, .5), "floor_h", .5), bevel=.006)
    for x in (-1.35, 1.85): cyl(.028, 2.6, M + V((x, .85, 1.3)), steel)
    aw = pbr("awn", "#e2dccb", .8, None, (1, 1), "cloth_h", .3, (40, 30)); awr = pbr("awnr", "#8c1c26", .8, None, (1, 1), "cloth_h", .3, (40, 30)); r = np.random.default_rng(4)
    for i in range(15): box((.245, 1.9, .008), M + V((-1.45 + .243 * i, .35, 2.52)), awr if i % 2 == 0 else aw, bevel=0, rot=(.2, 0, 0)); box((.243, .008, .20), M + V((-1.45 + .243 * i, -.585, 2.24 + .004 * (i % 3))), awr if i % 2 == 0 else aw, bevel=0)
    MT = [real_tree(M + V((-1.95, 1.0, 0)), 21, 1.02, False, 150, 16), real_tree(M + V((2.35, 1.25, 0)), 22, 1.12, False, 150, 16)]
    for i, (x, y, s) in enumerate(((-3.0, 4.2, 1.2), (-1.6, 5.4, 1.3), (1.0, 5.2, 1.15), (3.2, 4.6, 1.3), (.2, 6.6, 1.4))):
        e = empty(M + V((x, y, 0))); e.scale = (s,) * 3
        for o in MT[i % 2]["root"].children: c = o.copy(); c.parent = e; link_ = bpy.context.scene.collection.objects.link(c)
    bl = [mat("bulbw%d" % i, "#ffd08a", .4, emit=c, strength=16) for i, c in enumerate(("#ffb35c", "#ffc67e", "#ff9a40"))]; cw = mat("cwire", "#0c0c0e", .6)
    for k, (y, z, sag) in enumerate(((-.62, 2.42, .10), (2.6, 3.0, .5), (4.6, 3.3, .6), (6.8, 3.6, .7), (8.8, 3.9, .8))):
        P = [M + V((-3.6 + 7.2 * i / 24, y, z - sag * (1 - ((i / 12) - 1) ** 2))) for i in range(25)]; cable(P, .004, cw, None, 2, 5)
        for i in range(0, 25, 1 if k else 2): ball(.028 if k else .022, P[i] - V((0, 0, .035)), bl[(i + k) % 3], seg=12)
    cb = pbr("cardbox", "#a8824f", .85, "cardb", (1, 1), noise=None); st = pbr("stall", "#3b2c22", .7, "floor", (1, 1)); goods = [mat("gd%d" % i, c, .5) for i, c in enumerate(("#8c1c26", "#b8882e", "#1f4a7a", "#2c6b42", "#cfc6b2", "#6e2f6b"))]
    for sx in (-1, 1):
        for j in range(3):
            x, y = sx * (2.7 + .2 * j), 3.0 + 2.4 * j; box((1.7, .9, .9), M + V((x, y, .45)), st, bevel=.01); box((2.0, 1.5, .05), M + V((x, y, 2.5)), awr if j % 2 else aw, bevel=0, rot=(.1, 0, 0))
            for q in range(16): box((.2, .2, .1 + .25 * r.random()), M + V((x - .75 + .1 * (q % 8) * 2, y - .3 + .28 * (q // 8), 1.05)), goods[r.integers(0, 6)], bevel=.01)
    BOX = empty(M + V((-.05, .12, .89))); bm = box((.26, .22, .92), (0, 0, .46), cb, BOX, .004); box((.265, .05, .002), (0, 0, .9215), mat("tape", "#c9a877", .3), BOX, 0); pl = pbr("lab1", "#efe9dc", .45, "label_box", (1, 1)); box((.235, .003, .336), (0, -.1115, .56), pl, BOX, 0)
    for x, y, z, rr in ((1.02, .34, .89, .1), (1.34, .40, .89, -.12), (1.62, .30, .89, .05), (-1.0, .45, .89, .2)): b = empty(M + V((x, y, z))); b.rotation_euler = (0, 0, rr); box((.26, .22, .84 if x < 1.5 else .5), (0, 0, .42 if x < 1.5 else .25), cb, b, .004); box((.235, .003, .30), (0, -.1115, .5 if x < 1.5 else .25), pl, b, 0)
    light("m_key", "AREA", M + V((-2.2, -2.9, 3.1)), M + V((0, 0, 1.2)), 1.1, "#ffd6a6"); light("m_fill", "AREA", M + V((2.6, -2.6, 2.2)), M + V((0, 0, 1.1)), 1.8, "#8fb0ff"); light("m_top", "AREA", M + V((.2, .5, 2.4)), M + V((.2, .3, 0)), 1.2, "#ffb668"); light("m_back", "AREA", M + V((0, 5, 3.6)), M + V((0, 1, 1)), 2.5, "#ffb060")

# ================================================================== WIRE MACRO (10x scale)
Wi = V((60, 0, 0))
with Set("wire"):
    box((9, 7, .1), Wi + V((0, 1.4, -.05)), pbr("mfl", "#7a4a28", .32, "floor", (.55, .55), "floor_h", .4, smudge=.12, coat=.15), bevel=0); box((12, .1, 7), Wi + V((0, 5.2, 3.4)), mat("wbg", "#1c120e", .9), bevel=0)
    for i in range(44):
        a = np.random.default_rng(i).uniform(0, 1, 3); c = ("#ffb35c", "#ff3020", "#ffb35c", "#25c050", "#ffc070", "#3a7bff")[i % 6]; ball(.05 + .03 * a[2], Wi + V((-3.6 + 7.2 * a[0], 3.6 + 1.2 * a[2], .2 + 4.6 * a[1])), mat("bk%d" % (i % 6), c, .4, emit=c, strength=7), seg=40)
    wp = lambda x: (x, .06 * math.sin(x * 2.2), .30 + .07 * math.cos(x * 1.7)); INS = pbr("ins", "#16402a", .40, noise=(9, .16, 5, .03), smudge=0); INA = inp(INS, "Alpha"); tw = lambda x, a: V(wp(x)) + V((0, .125 * math.cos(a), .125 * math.sin(a))); an_ = lambda x: x * 1.5 + 2.55
    OLD, NEW = empty(Wi), empty(Wi); cable([tw(-2.6 + .1 * i, an_(-2.6 + .1 * i)) for i in range(24)], .105, INS, OLD, 3, 24); cable([tw(.28 + .1 * i, an_(.28 + .1 * i)) for i in range(24)], .105, INS, OLD, 3, 24); INS2 = pbr("insb", "#16402a", .40, noise=(9, .16, 5, .03)); cable([tw(-2.6 + .1 * i, an_(-2.6 + .1 * i) + pi) for i in range(53)], .105, INS2, OLD, 3, 24)
    HOTM = mat("copper", "#b8683a", .28, 1, emit="#ff7a20", strength=0); HOT = inp(HOTM, "Emission Strength"); cop = mat("copper2", "#b8683a", .28, 1); r = np.random.default_rng(6)
    for k in range(19):
        a = k * 2.4; q = .068 * math.sqrt(k / 19); fr_ = r.uniform(-1, 1, 3); o = lambda x, w=0: tw(x, an_(x)) + V((0, q * math.cos(a + x * 3), q * math.sin(a + x * 3))) + V((0, fr_[0] * .035, fr_[1] * .045)) * w; cable([o(-.45), o(-.32), o(-.18, .4), o(0, 1), o(.12, .6), o(.24, .1), o(.4)] if k % 4 else [o(-.45), o(-.32), o(-.15, .7), o(.0, 1.6) + V((0, -.05 * fr_[2], .07))], .0135, HOTM, OLD, 6, 8)
    for sx, x0 in ((-1, -.31), (1, .29)):                                                        # torn insulation lips
        for k in range(11): a = k * 2 * pi / 11; c = tw(x0, an_(x0)); l = r.uniform(.05, .12); q = cyl(.030, l, c + V((-sx * l * .4, .094 * math.cos(a), .094 * math.sin(a))), INS, OLD, .004, 8, rot=(r.uniform(-.2, .2), -sx * (pi / 2 - r.uniform(0, .5)), r.uniform(-.2, .2)))
    lb_ = mat("soot", "#080605", .9)
    for s_ in (0, pi): cable([tw(-2.6 + .1 * i, an_(-2.6 + .1 * i) + s_) for i in range(53)], .105, mat("ins3", "#1d6a40", .30, coat=.3), NEW, 3, 24)
    for i in range(4): c = ("#ffb35c", "#ff3020", "#3a7bff", "#ffb35c")[i]; x = -1.35 + .9 * i; b = V(wp(x)); cyl(.105, .24, b + V((0, 0, .26)), mat("cap", "#12331f", .45), NEW, .09, seg=32); lathe([(.085, 0), (.10, .05), (.10, .22), (.07, .30), (.01, .335)], b + V((0, 0, .36)), mat("nb%d" % i, c, .15, emit=c, strength=6, coat=1), NEW, 28)
    WSP = K.Puffs(80, "ember", mat("wspark", "#fff0a0", .5, emit="#ffd070", strength=24), 21); WSM = Card(1.6, 2.6, True, "wsm"); WFL = Card(.7, 1.1, name="wfl")
    light("w_key", "AREA", Wi + V((-2.4, -2.2, 3.4)), Wi + V((0, 0, .3)), 1.2, "#ffdcb4"); light("w_rim", "AREA", Wi + V((2.2, 2.4, 2.2)), Wi + V((0, 0, .3)), .8, "#ffa060"); light("w_hot", "POINT", Wi + V((0, -.35, .7)), size=.1, color="#ff9a4a")

# ================================================================== POWER STRIP MACRO (10x)
S0 = V((80, 0, 0))
with Set("strip"):
    box((10, 8, .1), S0 + V((0, 0, -.05)), bpy.data.materials["mfl"], bevel=0); box((10, .1, 8), S0 + V((0, 3.0, 4)), pbr("mwall", "#cdbf9f", .82, "wallp", (.9, .7), "wallp_h", .25), bevel=0); box((10, .14, .95), S0 + V((0, 2.9, .47)), trim, bevel=.05); OUT = outlet(S0 + V((.55, 2.95, 2.1)), s=10)
    SBM = pbr("sbody", "#ded9cd", .34, noise=(40, .03, 2, .01)); nt = SBM.node_tree; b_ = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); new, ln = nt.nodes.new, nt.links.new
    geo = new("ShaderNodeNewGeometry"); vd = new("ShaderNodeVectorMath"); vd.operation = "DISTANCE"; vd.inputs[1].default_value = S0 + V((.95, 0, .45)); ln(geo.outputs["Position"], vd.inputs[0]); no = new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 3; no.inputs["Detail"].default_value = 6; ln(geo.outputs["Position"], no.inputs["Vector"]); ad = new("ShaderNodeMath"); ad.operation = "MULTIPLY_ADD"; ln(no.outputs[0], ad.inputs[0]); ad.inputs[1].default_value = 1.1; ad.inputs[2].default_value = -.55; a2 = new("ShaderNodeMath"); ln(vd.outputs["Value"], a2.inputs[0]); ln(ad.outputs[0], a2.inputs[1]); SR = new("ShaderNodeMapRange"); SR.inputs[1].default_value = .25; SR.inputs[2].default_value = 1.35; SR.inputs[3].default_value = 1; SR.inputs[4].default_value = 0; ln(a2.outputs[0], SR.inputs[0]); mu = new("ShaderNodeMath"); mu.operation = "MULTIPLY"; ln(SR.outputs[0], mu.inputs[0]); SHOT = mu.inputs[1]; SHOT.default_value = 0; mx = new("ShaderNodeValToRGB"); el = mx.color_ramp.elements; el[0].color = lin("#ded9cd"); el[1].color = lin("#0b0705"); el.new(.25).color = lin("#c9a873"); el.new(.5).color = lin("#6b3a1a"); ln(mu.outputs[0], mx.inputs[0]); ln(mx.outputs[0], b_.inputs["Base Color"])
    SBODY = box((3.3, .66, .40), S0 + V((0, 0, .22)), SBM, bevel=.08, seg=4); bm = bmesh.new(); bm.from_mesh(SBODY.data); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co).x) > .5], cuts=26, use_grid_fill=True); bm.to_mesh(SBODY.data); bm.free(); SCO = np.empty(len(SBODY.data.vertices) * 3, np.float32); SBODY.data.vertices.foreach_get("co", SCO); SCO = SCO.reshape(-1, 3)
    SOCK = [lathe([(.222, -.02), (.232, 0), (.245, .012), (.26, .006), (.265, -.02)], S0 + V((-.95 + .95 * i, 0, .425)), SBM, seg=56) for i in range(3)] + [cyl(.222, .004, S0 + V((-.95 + .95 * i, 0, .418)), mat("ss", "#8f897b", .5), seg=48) for i in range(3)]
    PC = ["#12331f", "#1a1b1f", "#cfc9bb"]; PLUGS = [plug(c, 10.5) for c in PC]; PCAB = [cable([(0, 0, 0)] * 5, r_, pbr("pcm%d" % i, c, .42, noise=(6, .05, 2, .02)), n=18, rs=20) for i, (c, r_) in enumerate(zip(PC, (.052, .058, .075)))]; cable([S0 + V((-1.6, 0, .2)), S0 + V((-2.0, .1, .1)), S0 + V((-2.5, .9, .08)), S0 + V((-2.8, 2.6, .08))], .075, wh, None, 18, 20)
    SSM = [Card(2.6, 3.9, True, "ssm0"), Card(2.2, 3.4, True, "ssm1")]; SFL = Card(1.0, 1.7, name="sfl"); SSP = K.Puffs(90, "ember", mat("sspark", "#fff0a0", .5, emit="#ffd070", strength=24), 32)
    light("s_key", "AREA", S0 + V((-3.0, -2.6, 4.4)), S0 + V((0, 0, .5)), 1.4, "#ffdcb4"); light("s_rim", "AREA", S0 + V((3.0, 1.6, 3.0)), S0 + V((0, 0, .5)), 1.0, "#ffb070"); light("s_hot", "POINT", S0 + V((.95, -.5, 1.2)), size=.2, color="#ff8a3a")

# ================================================================== HALL with door
D0 = V((120, 0, 0))
with Set("hall"):
    box((5, 7, .1), D0 + V((0, 0, -.05)), floorm, bevel=0); hw = pbr("hwall", "#cdbf9f", .82, "wallp", (1.9, 2.8), "wallp_h", .18, tint="#cfd6c8"); hs = pbr("hwals", "#cdbf9f", .82, "wallp", (4.5, 2.8), "wallp_h", .18, tint="#cfd6c8")
    box((1.9, .12, 2.8), D0 + V((-1.45, 1.2, 1.4)), hw, bevel=0); box((1.9, .12, 2.8), D0 + V((1.45, 1.2, 1.4)), hw, bevel=0); box((1.0, .12, .72), D0 + V((0, 1.2, 2.46)), hw, bevel=0); box((5, 7, .1), D0 + V((0, 0, 2.8)), ceilm, bevel=0); box((.1, 4.5, 2.8), D0 + V((-1.45, -1.0, 1.4)), hs, bevel=0); box((.1, 4.5, 2.8), D0 + V((1.5, -1.0, 1.4)), hs, bevel=0)
    for x in (-.545, .545): box((.09, .16, 2.075), D0 + V((x, 1.18, 1.0375)), trim, bevel=.006)
    box((1.20, .18, .09), D0 + V((0, 1.18, 2.121)), trim, bevel=.006); [box((.86, .02, .09), D0 + V((x, 1.13, .045)), trim, bevel=.005) for x in (-1.02, 1.02)]; HB = mat("hback", "#1c0b05", .8, emit="#ff8428", strength=1.2); box((3.4, .1, 2.8), D0 + V((0, 4.0, 1.4)), HB, bevel=0); HBS = inp(HB, "Emission Strength")
    DOOR = empty(D0 + V((-.5, 1.14, 0))); dm = pbr("door", "#6b4527", .36, "wood", (1, 1), "wood_h", .1, coat=.25, smudge=.1); dm2 = pbr("door2", "#6b4527", .34, "wood", (.8, .6), "wood_h", .1, coat=.25); box((.995, .045, 2.07), (.5, 0, 1.04), dm, DOOR, .004)
    for z, h in ((.52, .74), (1.48, .92)): box((.70, .054, h), (.5, 0, z), trim if 0 else dm, DOOR, .012); box((.62, .062, h - .08), (.5, 0, z), dm2, DOOR, .014, 3)
    for y in (-.05, .05): cyl(.024, .012, (.93, y * .7, 1.0), brass, DOOR, rot=(pi / 2, 0, 0)); cable([(.93, y * .6, 1.0), (.93, y * 1.5, 1.0), (.89, y * 1.6, 1.0), (.80, y * 1.5, 1.0)], .0085, brass, DOOR)
    HF = [Card(1.9, 2.9, name="hf0"), Card(1.7, 2.6, name="hf1")]; HHZ = [Haze(2.6, 1.6, 5, "hh0", (.10, .036, .014)), Haze(2.9, 1.2, 14, "hh1", (.05, .026, .018))]; HEM = K.Puffs(60, "ember", mat("hemb", "#ffb02e", .5, emit="#ff7a10", strength=16), 15)
    light("h_key", "AREA", D0 + V((-1.0, -2.8, 2.6)), D0 + V((0, .2, 1.2)), 1.0, "#ffd9b0"); light("h_fire", "AREA", D0 + V((0, 2.2, 1.3)), D0 + V((0, -1, 1.0)), .9, "#ff9648"); light("h_cool", "AREA", D0 + V((1.2, -1.8, 2.5)), D0 + V((0, .4, 1.2)), .9, "#8fb0ff"); light("h_top", "AREA", D0 + V((0, -.3, 2.72)), D0 + V((0, -.3, 0)), .8, "#ffd2a0")
for grp in SETS.values(): grp[:] = [o for o in grp if o.type != "LIGHT"]
