"""Fire-safety lesson "Vaqtni orqaga qaytaramiz" (9:16, 24 fps). The whole film is this script: update(f) places everything for frame f, so any frame renders alone.
  python build.py --stills 10,200 [--scale 100] [--samples 12]     -> out/stills/
  python build.py --render --from 0 --to 1672                      -> out/frames/ (resumable)
  python build.py --anchors                                        -> out/anchors.json (screen positions for overlays)
Needs: pip install bpy (Blender as a module). Times come from timeline.json."""
import json, math, os, sys, time
import bpy
import numpy as np
from mathutils import Vector as V
from bpy_extras.object_utils import world_to_camera_view
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as K
from kit import mat, box, ball, cyl, lathe, torus, cable, recable, text, empty, inp, Person, lin

HERE = K.HERE; TL = json.load(open(os.path.join(HERE, "timeline.json"), encoding="utf-8")); FPS = TL["fps"]; N = TL["frames"]; SH = TL["shots"]; MOUTH = TL["mouth"]; WORDS = TL["words"]
A = sys.argv; arg = lambda k, d=None: A[A.index(k) + 1] if k in A else d
clamp = lambda x, a=0., b=1.: max(a, min(b, x)); ease = lambda u: (lambda x: x * x * x * (x * (x * 6 - 15) + 10))(clamp(u)); mix = lambda a, b, u: a + (b - a) * u
vmix = lambda a, b, u: V(a).lerp(V(b), u)
def pop(u): u = clamp(u); return 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2 if u < 1 else 1
def word(w, n=0): return [q for q in WORDS if q["w"].strip(".,!?:").lower() == w.lower()][n]["s"]
START = {s["id"]: s["a"] / FPS for s in SH}

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; K.textures()
SETS = {}
class Set:
    def __init__(s, name): s.name = name
    def __enter__(s): s.n = set(bpy.data.objects.keys()); return s
    def __exit__(s, *a): SETS.setdefault(s.name, []).extend(o for o in bpy.data.objects if o.name not in s.n)
LIGHTS = {}
def light(name, kind, loc, look=None, size=1, color="#ffffff", spot=None, blend=.6):
    d = bpy.data.lights.new(name, kind); o = K.link(bpy.data.objects.new(name, d)); o.location = loc; d.color = lin(color)[:3]; d.energy = 0
    if kind == "AREA": d.size = size
    else: d.shadow_soft_size = size
    if kind == "SPOT": d.spot_size = math.radians(spot or 60); d.spot_blend = blend
    if look: o.rotation_euler = (V(look) - V(loc)).to_track_quat("-Z", "Y").to_euler()
    LIGHTS[name] = o; return o

wood = mat("wood", "#96623a", .45, tex="wood.png", scale=(2.2, 2.6, 1), coat=.25); white = mat("white", "#f1ece2", .5); wallm = mat("wall", "#8fc3cf", .85); trim = mat("trim", "#f6efe2", .6); black = mat("black", "#17181c", .35); dgrey = mat("dgrey", "#33363d", .4); steel = mat("steel", "#c3c8cf", .28, .85)
gold = mat("goldm", "#f0bd45", .22, .85); redm = mat("redm", "#c81f2d", .5); cream = mat("cream", "#efe6d3", .5); green = mat("greenm", "#1f7a45", .55); snow = mat("snow", "#eef4ff", .8); inkm = mat("inkm", "#1a1512", .4)

def wall_clock(loc, R=.27, parent=None, open_dial=False):
    e = empty(loc, parent); m = gold if open_dial else mat("clockrim", "#b5402b", .35, coat=.5)
    torus(R, R * .085, (0, 0, 0), m, e, 64, 12, (math.pi / 2, 0, 0))
    if not open_dial: cyl(R, .02, (0, .012, 0), mat("dial", "#fff8e8", .5), e, seg=64, rot=(math.pi / 2, 0, 0))
    hm = gold if open_dial else inkm
    for i in range(12):
        a = i * math.pi / 6; r = R * .84; big = i % 3 == 0
        if big: text(str(i or 12), R * .27, (R * .7 * math.sin(a), -.012, R * .7 * math.cos(a)), hm, e, ext=R * .012)
        else: box((R * .03, .01, R * .1), (r * math.sin(a), -.01, r * math.cos(a)), hm, e, 0, rot=(0, a, 0))
    h = empty((0, -.02, 0), e); box((R * .075, R * .03, R * .5), (0, 0, R * .2), hm, h, .004); mi = empty((0, -.035, 0), e); box((R * .05, R * .03, R * .78), (0, 0, R * .32), redm if open_dial else hm, mi, .004); cyl(R * .06, R * .12, (0, -.03, 0), redm, e, rot=(math.pi / 2, 0, 0))
    def tset(hours): h.rotation_euler = (0, hours / 12 * 2 * math.pi, 0); mi.rotation_euler = (0, hours * 2 * math.pi, 0)
    return e, tset

def plug(color, r=.02, scale=1):
    e = empty(); m = mat("plug", color, .4, coat=.3); cyl(.022, .04, (0, 0, .03), m, e, .016, bevel=.004); cyl(.024, .012, (0, 0, .006), m, e, bevel=.003)
    for x in (-.0095, .0095): cyl(.0024, .02, (x, 0, -.01), steel, e, seg=10)
    e.scale = (scale,) * 3; return e

def outlet(loc, parent=None, rot=(math.pi / 2, 0, 0), s=1.0):
    e = empty(loc, parent); e.rotation_euler = rot; e.scale = (s,) * 3; box((.085, .085, .012), (0, 0, .004), trim, e, .01, 3); cyl(.028, .006, (0, 0, .0105), mat("sock", "#dcd5c6", .5), e, seg=32); cyl(.024, .004, (0, 0, .0125), mat("sock2", "#b9b2a4", .6), e, seg=32)
    for x in (-.0095, .0095): cyl(.0035, .003, (x, 0, .0148), black, e, seg=12)
    return e

def heater():
    e = empty(); box((.46, .16, .5), (0, .03, .34), dgrey, e, .03, 3); box((.4, .02, .42), (0, -.045, .34), mat("refl", "#caa27a", .2, .9), e, .01)
    rods = []
    for i in range(3): m = mat("rod%d" % i, "#ff6a2a", .4, emit="#ff3a08", strength=2.4); cyl(.016, .37, (0, -.07, .21 + .13 * i), m, e, rot=(0, math.pi / 2, 0), seg=14); rods.append(inp(m, "Emission Strength"))
    for i in range(9): box((.42, .006, .006), (0, -.1, .17 + .0425 * i), steel, e, 0)
    for x in (-.17, .17): box((.05, .26, .05), (x, .02, .035), black, e, .015)
    return e, rods

# ================================================================== ROOM
with Set("room"):
    box((4.6, 5.6, .1), (0, -.8, -.05), wood, bevel=0); box((1.9, 2.5, .016), (-.05, -.55, .008), mat("rug", "#8f1420", .95, tex="rug.png"), bevel=0)
    box((4.6, .1, 2.8), (0, 1.95, 1.4), wallm, bevel=0); box((.1, 5.6, 2.8), (-2.05, -.8, 1.4), wallm, bevel=0); box((.1, 5.6, 2.8), (2.1, -.8, 1.4), wallm, bevel=0); box((4.6, 5.6, .1), (0, -.8, 2.8), trim, bevel=0)
    box((4.6, .04, .14), (0, 1.89, .07), trim, bevel=.01)
    for x in np.arange(-1.85, 2.1, .62): box((.5, .025, .62), (x, 1.892, .55), trim, bevel=.012)
    box((4.6, .05, .05), (0, 1.885, .92), trim, bevel=.012); box((4.6, .12, .1), (0, 1.86, 2.7), trim, bevel=.03)
    # window: night, moon, snow, curtains
    wx, wz = -1.12, 1.72; glass = mat("night", "#0c1a3c", .4, emit="#1b3a78", strength=.55); box((.92, .02, 1.12), (wx, 1.89, wz), glass, bevel=0); ball(.085, (wx + .2, 1.885, wz + .28), mat("moon", "#fff7dc", .5, emit="#fff1c4", strength=2.5), scale=(1, .1, 1))
    for z in (-.58, 0, .58): box((1.02, .06, .05), (wx, 1.86, wz + z), trim, bevel=.01)
    for x in (-.49, 0, .49): box((.05, .06, 1.2), (wx + x, 1.86, wz), trim, bevel=.01)
    SNOW = []; sm = mat("flake", "#ffffff", .5, emit="#dfeaff", strength=1.1); rs = np.random.default_rng(8)
    for i in range(26): SNOW.append((ball(.009, (0, 1.872, 0), sm, seg=8), rs.uniform(0, 1, 4)))
    box((1.4, .05, .04), (wx, 1.8, 2.42), gold, bevel=.01)
    for sx in (-1, 1):
        import bmesh; bm = bmesh.new(); g = [[bm.verts.new((wx + sx * (.42 + .3 * i / 24) , 1.8 + .028 * math.sin(i * 1.35), 2.42 - 1.62 * j / 8)) for i in range(25)] for j in range(9)]
        for j in range(8):
            for i in range(24): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
        K.from_bm(bm, "curtain", mat("curtain", "#a32638", .85))
    CLOCK, clock = wall_clock((-.15, 1.84, 2.18), .25)
    # tree corner
    TREE = K.tree((.62, 1.0, 0)); FIRE = K.tree_fire(TREE["root"])
    for (x, y, s, c1, c2, r) in ((1.12, .5, .3, "#2c5fb3", "#f2c14e", .3), (.95, .22, .2, "#d6293a", "#ffffff", -.4), (.36, .42, .22, "#2f8f58", "#f2c14e", .15)):
        g = empty((x, y, 0)); g.rotation_euler = (0, 0, r); m1, m2 = mat("gift", c1, .5), mat("rib", c2, .35); box((s, s, s * .8), (0, 0, s * .4), m1, g, .012); box((s * 1.02, s * .16, s * .82), (0, 0, s * .4), m2, g, .004); box((s * .16, s * 1.02, s * .82), (0, 0, s * .4), m2, g, .004)
        for a in (-1, 1): torus(s * .13, s * .035, (a * s * .12, 0, s * .87), m2, g, 20, 6, (math.pi / 2, a * .5, 0))
    # tv on a stand (left)
    tv = empty((-1.5, 1.2, 0)); tv.rotation_euler = (0, 0, .6); box((1.0, .38, .4), (0, 0, .24), mat("stand2", "#6e4a2e", .5), tv, .015); box((.9, .05, .54), (0, 0, .76), black, tv, .015); TVM = mat("tvs", "#0b0d12", .2, emit="#4d8bd6", strength=.8); box((.85, .01, .48), (0, -.026, .765), TVM, tv, 0)
    HEAT, RODS = heater(); HBAD, HGOOD = V((-.17, .72, 0)), V((-1.12, .35, 0))
    outlet((-.62, 1.868, .36)); outlet((-.18, 1.868, .36)); STRIP = empty((-.35, .18, .02)); box((.42, .085, .045), (0, 0, .02), white, STRIP, .012, 3); STRIP.rotation_euler = (0, 0, .12)
    for i in range(4): cyl(.03, .004, (-.15 + .1 * i, 0, .0435), dgrey, STRIP, seg=20)
    wg = mat("wg", "#1c5b34", .5); wb = black; wh = mat("wh", "#d9d4c8", .5)
    CORDS = [cable([(.62, .9, .05), (.45, .5, .012), (.2, .25, .012), (-.05, .1, .02), (-.2, .19, .1), (-.2, .2, .07)], .007, wg), cable([(-1.3, 1.0, .1), (-1.0, .4, .012), (-.75, .0, .012), (-.5, .05, .1), (-.5, .16, .07)], .008, wb), cable([(-.62, .16, .05), (-.9, .5, .012), (-.75, 1.1, .012), (-.3, 1.5, .012), (-.18, 1.8, .15), (-.18, 1.84, .36)], .01, wh)]
    HCORD = cable([(0, 0, 0)] * 5, .01, dgrey)
    BUCKET = empty((0, 0, 0)); lathe([(.09, 0), (.125, .24), (.13, .245), (.115, .24), (.085, .02)], (0, 0, 0), mat("bucket", "#2f7de1", .35, .2), BUCKET); cyl(.112, .01, (0, 0, .215), mat("water", "#7fd0ff", .05, coat=1), BUCKET); torus(.125, .006, (0, 0, .24), steel, BUCKET, 24, 6, (math.pi / 2, 0, 0))
    BIG, bigclock = wall_clock((.25, -1.2, 1.35), .72, open_dial=True)
    SMOKE = K.Puffs(46, "smoke", mat("smoke", "#2a2422", .95)); EMB = K.Puffs(70, "ember", mat("ember", "#ffb02e", .5, emit="#ff8a10", strength=2.6), 5); WISP = K.Puffs(10, "smoke", mat("wisp", "#8d8580", .95), 7); LICK = K.Fire([(.36, .56, .42, .34, .06), (.3, .6, .4, .24, .045), (.43, .55, .46, .28, .05), (.37, .5, .4, .18, .04)]); SPARK = K.Puffs(26, "ember", mat("spark", "#fff0a0", .5, emit="#ffe38a", strength=5), 11)
    light("ceil", "AREA", (-.3, -.7, 2.7), (-.2, 0, 0), 1.6, "#ffe6c8"); light("moon", "AREA", (-1.1, 1.6, 1.8), (0, -1.2, .5), .9, "#6f9dff"); light("front", "AREA", (-1.2, -3.2, 2.2), (0, .3, .9), 1.6, "#fff1e0")
    light("f1", "POINT", (.45, .35, 1.0), size=.25, color="#ff8a2e"); light("f2", "POINT", (.55, .6, 1.9), size=.25, color="#ff6a1a"); light("tglow", "POINT", (.4, .15, .9), size=.3, color="#ffc27a"); light("hglow", "POINT", (0, 0, .4), size=.12, color="#ff5a1e")
# ================================================================== PEOPLE (moved between sets)
with Set("teacher"): TE = Person(coat="#23335e", trousers="#23335e", stripes=True, hat="helmet"); PHONE = empty((0, 0, 0), TE.root); box((.1, .014, .2), (0, 0, 0), black, PHONE, .012, 3); PSCR = mat("pscr", "#0d1b12", .3, emit="#12351f", strength=1); box((.09, .004, .182), (0, -.0075, 0), PSCR, PHONE, .008); text("101", .046, (0, -.0115, .03), mat("w", "#ffffff", .4, emit="#ffffff", strength=2.2), PHONE, ext=.0005); cyl(.019, .003, (0, -.011, -.052), mat("callb", "#24d15a", .4, emit="#24d15a", strength=1.6), PHONE, rot=(math.pi / 2, 0, 0))
with Set("dad"): DAD = Person(coat="#4c6f8f", trousers="#3b3b46", hat="doppi")
with Set("mom"): MOM = Person(coat="#7b2d8b", trousers="#5a2068", hat="scarf", tache=False, female=True, scale=.95)
with Set("kid"): KID = Person(coat="#ffb52e", trousers="#2d6fb0", hat="kid", tache=False, scale=.68)
with Set("seller"): SEL = Person((40.42, .78, 0), coat="#3b5b3a", hat="doppi", hair="#6b6b6b", scale=1.02)
# ================================================================== BEDROOM
B = V((20, 0, 0))
with Set("bed"):
    box((4, 5, .1), B + V((0, 0, -.05)), wood, bevel=0); box((4, .1, 2.8), B + V((0, 1.75, 1.4)), mat("bwall", "#6f8fb5", .85), bevel=0); box((.1, 5, 2.8), B + V((-1.7, 0, 1.4)), mat("bwall2", "#6f8fb5", .85), bevel=0); box((4, 5, .1), B + V((0, 0, 2.8)), trim, bevel=0)
    box((1.9, 1.95, .18), B + V((-.1, .15, .09)), mat("korpa", "#b71c4a", .85, tex="ikat.png"), bevel=.06, seg=4); box((1.95, 1.98, .06), B + V((-.1, .15, .03)), cream, bevel=.02)
    for i, x in enumerate((-.72, -.1, .5)): box((.52, .34, .15), B + V((x, .92, .26)), mat("pil%d" % i, ("#ffffff", "#fff3d6", "#d9ecff")[i], .8), bevel=.07, seg=4)
    import bmesh; bm = bmesh.new(); GX, GY = 48, 36; uv = bm.loops.layers.uv.new(); gr = [[bm.verts.new((0, 0, 0)) for i in range(GX + 1)] for j in range(GY + 1)]
    for j in range(GY):
        for i in range(GX):
            f = bm.faces.new((gr[j][i], gr[j][i + 1], gr[j + 1][i + 1], gr[j + 1][i]))
            for l, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))): l[uv].uv = (a / GX * 1.5, b / GY * 1.25)
    QUILT = K.from_bm(bm, "quilt", mat("quilt", "#d81b60", .8, tex="ikat.png"), None, B + V((-.1, 0, 0)))
    def quilt(t):
        x = np.linspace(-1.02, 1.02, GX + 1)[None]; y = np.linspace(-.95, .68, GY + 1)[:, None]; h = 0
        for k, (cx, w, top) in enumerate(((-.64, .24, .36), (0, .24, .35), (.6, .19, .27))): h = np.maximum(h, top * (1 + .07 * math.sin(t * 1.5 + k)) * np.exp(-((x - cx) / w) ** 2 / 1.4) * (1 - .35 * np.clip((-y - .1) / .8, 0, 1) * (1 if k < 2 else 1.8)))
        z = .2 + h * np.clip((.72 - y) / .1, .75, 1) + .008 * np.sin(x * 23) * np.sin(y * 19) - .2 * np.clip((np.abs(x) - .93) / .09, 0, 1) - .16 * np.clip((-y - .87) / .08, 0, 1)
        co = np.stack([np.broadcast_to(x, z.shape), np.broadcast_to(y, z.shape), z], -1); QUILT.data.vertices.foreach_set("co", co.astype(np.float32).ravel()); QUILT.data.update()
    # doorway on the right with light behind it
    box((.06, .95, 2.05), B + V((1.68, .55, 1.02)), mat("doorglow", "#201008", .5, emit="#ff7a1f", strength=1), bevel=0); DG = inp(bpy.data.materials["doorglow"], "Emission Strength")
    for y in (.03, 1.07): box((.12, .08, 2.12), B + V((1.63, y, 1.06)), trim, bevel=.01)
    box((.12, 1.12, .08), B + V((1.63, .55, 2.12)), trim, bevel=.01); box((.7, .03, .5), B + V((-.3, 1.69, 1.75)), gold, bevel=.01); box((.62, .02, .42), B + V((-.3, 1.675, 1.75)), mat("pic", "#ffd9a0", .6, tex="ikat.png"), bevel=0)
    BSM = K.Puffs(30, "smoke", mat("bsmoke", "#3a302c", .95), 12, top=2.55)
    light("b_door", "AREA", B + V((1.5, .5, 1.3)), B + V((-.6, .5, .4)), 1.0, "#ff7a26"); light("b_moon", "AREA", B + V((-1.3, -1.6, 2.4)), B + V((0, .6, .3)), 1.2, "#7ea4ff"); light("b_fill", "AREA", B + V((0, -1.5, 2.6)), B + V((0, .6, .2)), 1.6, "#ffd9b0")
SLEEP = [Person(B + V(p), coat=c, hat=h, tache=tc, scale=s, female=fm) for p, c, h, tc, s, fm in (((-.82, 0, 0), "#4c6f8f", "none", True, 1, False), ((-.2, 0, 0), "#7b2d8b", "scarf", False, .95, True), ((.42, 0, 0), "#ffb52e", "kid", False, .72, False))]
for P, dx in zip(SLEEP, (-.74, -.1, .5)):   # only the heads show: lay the person on the back, feet toward the camera
    P.root.rotation_euler = (-math.pi / 2, 0, 0); s = P.root.scale.x; P.root.location = B + V((dx, .92 - 1.25 * s, .27 + (.03 if s > .8 else -.02)))
    for grp_ in P.legs + [a[:5] for a in P.arms]:
        for o in grp_: bpy.data.objects.remove(o)
    P.legs, P.arms = [], []
    if P is SLEEP[0]: ball(.222, (0, .035, .225), mat("dhair", "#2a1a12", .6), P.head, (1.0, .97, 1.0), 24)
SETS["bed"] += [o for P in SLEEP for o in [P.root] + list(P.root.children_recursive)]
# ================================================================== MARKET
M = V((40, 0, 0))
with Set("market"):
    box((9, 9, .1), M + V((0, 0, -.05)), snow, bevel=0); box((14, .1, 9), M + V((0, 3.6, 3.5)), mat("sky", "#8fc4ee", .9, emit="#8fc4ee", strength=.55), bevel=0)
    for x, h, c in ((-2.3, 2.6, "#d9a06a"), (-.9, 3.4, "#e8c08e"), (.9, 2.9, "#c98f5c"), (2.4, 3.6, "#dfb27e")): box((1.3, .4, h), M + V((x, 3.2, h / 2)), mat("bld", c, .9), bevel=.03); ball(.4, M + V((x, 3.2, h)), mat("dome", "#2aa6a0", .35, coat=.5), scale=(1, .5, 1))
    box((2.7, .62, .82), M + V((.25, .25, .41)), mat("cnt", "#9a5a30", .6), bevel=.02); box((2.8, .72, .06), M + V((.25, .25, .85)), mat("cnt2", "#c98b4e", .5), bevel=.015)
    for x in (-1.1, 1.6): cyl(.035, 2.5, M + V((x, .75, 1.25)), white)
    for i in range(9): box((.31, 1.5, .03), M + V((-1.05 + .33 * i, .35, 2.42)), redm if i % 2 == 0 else white, bevel=.008, rot=(.22, 0, 0)); box((.33, .03, .16), M + V((-1.05 + .33 * i, -.41, 2.31)), redm if i % 2 == 0 else white, bevel=0); cyl(.163, .03, M + V((-1.05 + .33 * i, -.39, 2.23)), redm if i % 2 == 0 else white, rot=(math.pi / 2, 0, 0))
    text("BOZOR", .26, M + V((.25, -.42, 2.62)), gold, ext=.02)
    for x, s in ((-1.75, .95), (2.05, 1.1)): K.tree(M + V((x, .9, 0)), 6 + int(s * 10), s, False)
    BOX = empty(M + V((-.05, .12, .88))); card = mat("card", "#c89a62", .8); box((.3, .24, .78), (0, 0, .39), card, BOX, .012)
    pm = mat("lab", "#f7f3e8", .6); box((.22, .004, .3), (0, -.122, .5), pm, BOX, .004)
    for k, (z, w) in enumerate(((.42, .13), (.48, .1), (.54, .07))): cyl(w * .5, .09, (0, -.1262, z), green, BOX, .002, 3, rot=(0, 0, 0)).scale = (1, .03, 1)
    text("ARCHA", .045, (0, -.126, .38), inkm, BOX, ext=.001)
    lb = mat("lab2", "#1f9d4d", .45, coat=.4); LAB = empty((0, .122, .45), BOX); LAB.rotation_euler = (0, 0, math.pi); box((.26, .006, .34), (0, 0, 0), lb, LAB, .006); wm = mat("wlab", "#ffffff", .5, emit="#ffffff", strength=.25); text("OLOVGA", .05, (0, -.0045, -.055), wm, LAB, ext=.001); text("CHIDAMLI", .043, (0, -.0045, -.112), wm, LAB, ext=.001)
    lathe([(.001, 0), (.05, .02), (.062, .05), (.04, .1), (.012, .15), (.001, .165)], (0, -.006, -.0), wm, LAB, 20, .08); text("+", .001, (0, 0, 0), wm, LAB)
    for x, z, r in ((.98, .2, .1), (1.24, .16, -.15), (1.48, .22, .05)): b = empty(M + V((x, .3, .88))); b.rotation_euler = (0, 0, r); box((.24, .2, z * 2), (0, 0, z), card, b, .01); box((.16, .004, z), (0, -.102, z), redm, b, .003)
    light("m_sun", "AREA", M + V((-2.5, -3.5, 4.2)), M + V((0, .4, .9)), 1.6, "#ffe8c4"); light("m_fill", "AREA", M + V((2.5, -3, 2.2)), M + V((0, .4, 1)), 2.0, "#bcd8ff")
# ================================================================== WIRE MACRO (units = scaled up 10x)
Wi = V((60, 0, 0))
with Set("wire"):
    box((8, 6, .1), Wi + V((0, 1, -.05)), wood, bevel=0); box((8, .1, 6), Wi + V((0, 3.5, 3)), mat("wbg", "#5a2f28", .9), bevel=0)
    for i in range(26):
        a = np.random.default_rng(i).uniform(0, 1, 3); c = ("#ff3b30", "#ffd60a", "#34e06a", "#3aa0ff")[i % 4]; ball(.09 + .05 * a[2], Wi + V((-2.4 + 4.8 * a[0], 2.7 + .4 * a[2], .3 + 3.4 * a[1])), mat("bk", c, .4, emit=c, strength=1.1), seg=16)
    wp = lambda x: (x, .06 * math.sin(x * 2.2), .42 + .1 * math.cos(x * 1.7)); INS = mat("ins", "#1d8a4a", .38, coat=.4); INA = inp(INS, "Alpha")
    OLD = empty(Wi); NEW = empty(Wi); cable([wp(-2.4 + .3 * i) for i in range(8)] + [wp(-.13)], .15, INS, OLD, 6, 20); cable([wp(.13)] + [wp(.3 + .3 * i) for i in range(8)], .15, INS, OLD, 6, 20)
    HOTM = mat("copper", "#d9803a", .3, .8, emit="#ff5a14", strength=0); HOT = inp(HOTM, "Emission Strength"); cop = mat("copper2", "#d9803a", .3, .85)
    for k in range(7):
        a = k * math.pi / 3; r = 0 if k == 6 else .062; o = lambda x: V(wp(x)) + V((0, r * math.cos(a + x * 2.5), r * math.sin(a + x * 2.5))); cable([o(-2.4 + .2 * i) for i in range(12)], .027, cop, OLD, 4, 8); cable([o(-.2), o(-.1) + V((0, .02 * math.cos(a), .045 * math.sin(a * 2))), o(0) + V((0, .03 * math.cos(a), .05 * math.sin(a))), o(.1), o(.2)], .027, HOTM, OLD, 5, 8); cable([o(.2 + .2 * i) for i in range(12)], .027, cop, OLD, 4, 8)
    for sx in (-1, 1):
        for k in range(9): a = k * 2 * math.pi / 9; c = K.V(wp(sx * .14)); cyl(.036, .12, c + V((-sx * .03, .145 * math.cos(a), .145 * math.sin(a))), INS, OLD, .002, 5, rot=(0, -sx * (1.2 + .3 * math.sin(k * 5)), 0))
    cable([wp(-2.4 + .3 * i) for i in range(17)], .15, mat("ins2", "#23b061", .3, coat=.6), NEW, 6, 20)
    for i in range(5): c = ("#ff3b30", "#ffd60a", "#3aa0ff")[i % 3]; x = -1.0 + .5 * i; cyl(.09, .16, V(wp(x)) + V((0, 0, .2)), mat("cap", "#145c33", .4), NEW, .075); ball(.13, V(wp(x)) + V((0, 0, .38)), mat("nb", c, .25, emit=c, strength=1.3), NEW, (1, 1, 1.35), 18)
    WSP = K.Puffs(44, "ember", mat("wspark", "#fff0a0", .5, emit="#ffe07a", strength=5), 21); WSM = K.Puffs(12, "smoke", mat("wsmoke", "#5b5450", .95), 22, top=9)
    light("w_key", "AREA", Wi + V((-1.8, -2.4, 3.2)), Wi + V((0, 0, .4)), 1.4, "#ffe6c8"); light("w_rim", "AREA", Wi + V((2, 2, 2.6)), Wi + V((0, 0, .4)), 1.0, "#ff9e6a"); light("w_hot", "POINT", Wi + V((0, -.45, .75)), size=.12, color="#ff7a1e")
# ================================================================== POWER STRIP MACRO (scaled up 10x)
S0 = V((80, 0, 0))
with Set("strip"):
    box((9, 7, .1), S0 + V((0, 0, -.05)), wood, bevel=0); box((9, .1, 7), S0 + V((0, 2.4, 3.5)), wallm, bevel=0); box((9, .1, .7), S0 + V((0, 2.33, .35)), trim, bevel=.02); OUT = outlet(S0 + V((.55, 2.33, 1.75)), s=9)
    SBM = mat("sbody", "#f2eee4", .35, coat=.4, emit="#ff2a08"); SHOT = inp(SBM, "Emission Strength"); SBODY = box((2.9, .8, .42), S0 + V((0, 0, .24)), SBM, bevel=.1, seg=4)
    import bmesh; bm = bmesh.new(); bm.from_mesh(SBODY.data); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .5 and abs((e.verts[0].co - e.verts[1].co).x) > .5], cuts=14, use_grid_fill=True); bm.to_mesh(SBODY.data); bm.free(); SBODY["_"] = 1; SCO = np.empty(len(SBODY.data.vertices) * 3, np.float32); SBODY.data.vertices.foreach_get("co", SCO); SCO = SCO.reshape(-1, 3)
    SOCK = [cyl(.28, .03, S0 + V((-.95 + .95 * i, 0, .455)), mat("ss", "#cfc8b9", .5), seg=32) for i in range(3)]
    PC = ["#1f9d4d", "#1c1d22", "#c9c3b6"]; PLUGS = [plug(c, scale=11) for c in PC]; PCAB = [cable([(0, 0, 0)] * 5, r, mat("pcm%d" % i, c, .4)) for i, (c, r) in enumerate(zip(PC, (.06, .075, .1)))]
    cable([S0 + V((-1.45, 0, .22)), S0 + V((-1.9, .1, .12)), S0 + V((-2.4, .9, .1)), S0 + V((-2.6, 2.2, .1))], .09, wh)
    SSM = K.Puffs(26, "smoke", mat("ssmoke", "#3b3431", .95), 31, top=9); SSP = K.Puffs(40, "ember", mat("sspark", "#fff0a0", .5, emit="#ffe07a", strength=5), 32)
    light("s_key", "AREA", S0 + V((-2.2, -3.2, 4)), S0 + V((0, 0, .5)), 1.6, "#ffe6c8"); light("s_rim", "AREA", S0 + V((2.6, .6, 3.4)), S0 + V((0, 0, .5)), 1.2, "#ffc49a"); light("s_hot", "POINT", S0 + V((0, -.9, 1.1)), size=.3, color="#ff3a10")
# ================================================================== UNPLUG MACRO
U0 = V((100, 0, 0))
with Set("unplug"):
    box((12, .1, 14), U0 + V((0, 1, 1)), wallm, bevel=0); box((9, .14, 1.0), U0 + V((0, .95, .2)), trim, bevel=.02); outlet(U0 + V((0, .93, 1.9)), s=11); UP = plug("#1f9d4d", scale=12); UP.rotation_euler = (math.pi / 2, 0, 0); UC = cable([(0, 0, 0)] * 6, .07, mat("ucm", "#1f9d4d", .4)); GL = mat("uglove", "#f2b632", .6); GS = mat("usleeve", "#23335e", .75); GB = mat("uband", "#e8ff3a", .35, emit="#d6f02a", strength=.35); UH = empty(U0)
    ball(.42, (0, 0, 0), GL, UH, (1, .8, 1.05), 24); cyl(.33, 1.6, (.85, -.55, -.85), GS, UH, .3).rotation_euler = (V((1, -.65, -1))).to_track_quat("Z", "Y").to_euler(); cyl(.36, .2, (.62, -.4, -.62), GB, UH, .35).rotation_euler = (V((1, -.65, -1))).to_track_quat("Z", "Y").to_euler()
    for k in range(4): cyl(.11, .5, (-.26, -.12 + .02 * k, .3 - .19 * k), GL, UH, .1, rot=(0, 1.35, 0), bevel=.05); ball(.11, (-.5, -.12 + .02 * k, .245 - .19 * k), GL, UH, seg=14)
    cyl(.12, .45, (-.12, -.36, .2), GL, UH, .11, rot=(.3, 1.0, 0), bevel=.05); ball(.12, (-.32, -.41, .32), GL, UH, seg=14); UB = []
    for i in range(18):
        a = np.random.default_rng(i + 70).uniform(0, 1, 3); c = ("#ff3b30", "#ffd60a", "#34e06a", "#3aa0ff")[i % 4]; m = mat("ub", c, .3, emit=c, strength=1.5); x = -1.9 + 3.8 * i / 17; ball(.1, U0 + V((x, .74, 3.95 + .22 * math.sin(i * 1.05))), m, scale=(1, 1, 1.3), seg=14); UB.append(inp(m, "Emission Strength"))
    cable([U0 + V((-2.2 + .4 * i, .8, 4.08 + .22 * math.sin(i * 1.9))) for i in range(12)], .035, wg)
    light("u_key", "AREA", U0 + V((-2, -3.4, 4.2)), U0 + V((0, .8, 1.9)), 1.3, "#ffd9ac"); light("u_glow", "POINT", U0 + V((0, .0, 3.6)), size=.5, color="#ffc070"); light("u_moon", "AREA", U0 + V((2.8, -2.6, 4)), U0 + V((0, .8, 1.9)), 1.4, "#6f9dff")
# ================================================================== HALL with door
D0 = V((120, 0, 0))
with Set("hall"):
    box((5, 6, .1), D0 + V((0, 0, -.05)), wood, bevel=0)
    hw = mat("hwall", "#4f8f8a", .85); box((1.9, .12, 2.8), D0 + V((-1.45, 1.2, 1.4)), hw, bevel=0); box((1.9, .12, 2.8), D0 + V((1.45, 1.2, 1.4)), hw, bevel=0); box((1.0, .12, .8), D0 + V((0, 1.2, 2.48)), hw, bevel=0); box((5, 6, .1), D0 + V((0, 0, 2.8)), trim, bevel=0)
    for x in (-.54, .54): box((.09, .18, 2.1), D0 + V((x, 1.18, 1.05)), trim, bevel=.012)
    box((1.17, .18, .09), D0 + V((0, 1.18, 2.13)), trim, bevel=.012); HB = mat("hback", "#2a0f05", .8, emit="#ff6a14", strength=1.2); box((3, .1, 2.8), D0 + V((0, 3, 1.4)), HB, bevel=0); HBS = inp(HB, "Emission Strength")
    DOOR = empty(D0 + V((-.5, 1.2, 0))); dm = mat("door", "#8a4f2a", .45, coat=.3); box((1.0, .055, 2.08), (.5, 0, 1.04), dm, DOOR, .012)
    for z, h in ((.55, .8), (1.5, .9)): box((.72, .07, h), (.5, 0, z), mat("door2", "#a0623a", .45, coat=.3), DOOR, .02)
    ball(.035, (.92, -.06, 1.0), gold, DOOR); HF = K.Fire([(D0.x + x, 2.3 + .2 * (i % 2), 0, h, .16) for i, (x, h) in enumerate(((-.5, 1.3), (-.25, 1.7), (0, 1.5), (.25, 1.8), (.5, 1.2), (-.1, 1.0), (.35, 1.1)))]); HSM = K.Puffs(26, "smoke", mat("hsmoke", "#2a2422", .95), 41, top=2.5)
    light("h_key", "AREA", D0 + V((-1.2, -2.6, 2.6)), D0 + V((0, .4, .9)), 1.4, "#ffe3c4"); light("h_fire", "AREA", D0 + V((0, 2.0, 1.2)), D0 + V((0, -1, .7)), .9, "#ff7a26"); light("h_cool", "AREA", D0 + V((1.8, -1.5, 2.4)), D0 + V((0, .4, 1)), 1.2, "#8fb4ff")
for grp in SETS.values(): grp[:] = [o for o in grp if o.type != "LIGHT"]

# ================================================================== camera, render settings
cd = bpy.data.cameras.new("cam"); CAM = K.link(bpy.data.objects.new("cam", cd)); sc.camera = CAM; cd.sensor_fit = "VERTICAL"; cd.sensor_height = 36; cd.clip_start = .02
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; WB = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
r = sc.render; r.engine = "CYCLES"; r.resolution_x, r.resolution_y = 540, 960; r.resolution_percentage = int(arg("--scale", 100)); r.fps = FPS; r.use_persistent_data = True; r.threads_mode = "FIXED"; r.threads = int(arg("--threads", 4)); r.image_settings.file_format = "PNG"; r.image_settings.compression = 20
c = sc.cycles; c.samples = int(arg("--samples", 12)); c.use_adaptive_sampling = True; c.adaptive_threshold = .06; c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.denoising_input_passes = "RGB_ALBEDO_NORMAL"; c.denoising_prefilter = "FAST"; c.denoising_quality = "BALANCED"
c.max_bounces = 4; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.transmission_bounces = 2; c.transparent_max_bounces = 20; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 3; c.sample_clamp_direct = 12; c.blur_glossy = 1; c.seed = 1
sc.view_settings.view_transform = "Khronos PBR Neutral"; sc.view_settings.exposure = float(arg("--ev", 0))

ANCH = {}
def lights(**e):
    for n, o in LIGHTS.items(): v = e.get(n, 0); o.data.energy = v; o.hide_render = v <= 0
def world(col, s): WB.inputs[0].default_value = lin(col); WB.inputs[1].default_value = s
def cam(p, look, mm=28, roll=0, dof=None, fst=2.0):
    CAM.location = p; q = (V(look) - V(p)).to_track_quat("-Z", "Y"); CAM.rotation_euler = (q.to_matrix() @ K.Matrix.Rotation(roll, 3, "Z")).to_euler(); cd.lens = mm; cd.dof.use_dof = dof is not None
    if dof is not None: cd.dof.focus_distance = (V(dof) - V(p)).length; cd.dof.aperture_fstop = fst
_vis = {}
def show(*names):
    for n, objs in SETS.items():
        v = n in names
        if _vis.get(n) != v:
            _vis[n] = v
            for o in objs: o.hide_render = not v
def only(o, v):
    for q in [o] + list(o.children_recursive): q.hide_render = not v
_melt = [None]; NC = np.array([lin("#1f7a3d")] * 1); TINT = np.empty(len(TREE["needles"].data.vertices) * 4, np.float32); TREE["needles"].data.color_attributes["tint"].data.foreach_get("color", TINT); TINT = TINT.reshape(-1, 4)
def melt(a, wilt=0):
    """a: heat damage next to the heater; wilt: whole tree sags (fire)"""
    k = (round(a, 3), round(wilt, 3))
    if _melt[0] == k: return
    _melt[0] = k; co = TREE["co"].copy(); d = np.linalg.norm(co - np.array([-.42, -.3, .45]), axis=1); g = np.exp(-(d / .3) ** 2) * a; rr = np.hypot(co[:, 0], co[:, 1]); co[:, 2] -= g * .26 + wilt * (.32 * rr + .05 * np.sin(co[:, 0] * 30) * rr); co[:, :2] *= (1 - .25 * g - .22 * wilt)[:, None]; co[:, 2] = np.maximum(co[:, 2], .03)
    me = TREE["needles"].data; me.vertices.foreach_set("co", co.astype(np.float32).ravel()); q = np.clip(g * 1.7, 0, 1)[:, None]; col = TINT * (1 - q) + np.array(lin("#4a2a12")) * q; me.color_attributes["tint"].data.foreach_set("color", col.astype(np.float32).ravel()); me.update()

RW0, RW1 = START["rewind"], START["teach"]
def room(t, hour, I=0, tf=None, on=True, heat=HBAD, hon=True, big=False, bucket=False, wisp=0, lick=0, spark=0, dam=0, preset="eve", smoke=None, tvon=True, strip=True):
    show("room", *room.people); room.people = (); clock(hour); tf = t if tf is None else tf
    FIRE.set(tf, I); sm = I if smoke is None else smoke; SMOKE.set(tf, sm, (.6, .9, 1.7), .3, .33, 1.25); EMB.set(tf, I, (.6, .8, .7), .75, .5, 1.5)
    WISP.set(t, wisp, (.33, .62, .55), .08, .5, .42); LICK.set(t, lick); SPARK.set(t, spark, (-.28, .1, .06), .4, 1.6, 1.3); BUCKET.hide_render = True; only(BUCKET, bucket); only(BIG, big)
    TREE["burn"].default_value = clamp(I * .95); melt(dam, clamp(I * 1.1 - .1) * .8)
    for i, s in enumerate(TREE["bm"]): s.default_value = (.8 + 1.1 * max(0, math.sin(t * 3 + i * 1.6))) if on else 0
    HEAT.location = heat; HEAT.rotation_euler = (0, 0, .75 if heat[0] > -.6 else .2)
    for s in RODS: s.default_value = 2.4 if hon else 0
    hp = V(heat); recable(HCORD, [hp + V((.1, .12, .06)), hp + V((.0, -.2, .012)), (-.3, .0, .012), (-.4, .1, .1), (-.4, .17, .07)] if hp.x > -.6 else [hp + V((.1, .12, .06)), hp + V((.3, .3, .012)), (-.6, 1.2, .012), (-.62, 1.7, .1), (-.62, 1.84, .36)])
    inp(TVM, "Emission Strength").default_value = (.9 + .25 * math.sin(t * 7)) if tvon else 0
    for o, q in SNOW: o.location = (wx - .43 + .86 * ((q[0] + .03 * math.sin(t + q[1] * 9)) % 1), 1.872, wz + .53 - 1.06 * ((q[2] + t * .09 * (1 + q[3])) % 1))
    fl = 1 + .18 * math.sin(tf * 21) + .12 * math.sin(tf * 33 + 1); E = dict(eve=(78, 6, 72, "#b9c4d6", .32), night=(0, 60, 17, "#2c4684", .6), dim=(34, 24, 46, "#5a6a9a", .4))[preset]
    d = 1 - .75 * clamp(I * 1.3); LIGHTS["hglow"].location = hp + V((.05, -.35, .4))
    lights(ceil=E[0] * (d if preset == "eve" else 1), moon=E[1], front=E[2] * (.55 + .45 * d), f1=95 * I * fl, f2=80 * I * (2 - fl), tglow=7 if on else 0, hglow=5 if hon else 0); world(E[3], E[4])
room.people = ()
def bedroom(t, fire): show("bed"); quilt(t); DG.default_value = (2.2 + .7 * math.sin(t * 19) + .4 * math.sin(t * 31)) if fire else .02; BSM.set(t, 1 if fire else 0, (21.35, .4, 1.6), .5, .3, 1.15); lights(b_door=(75 + 22 * math.sin(t * 19) + 14 * math.sin(t * 31)) if fire else 0, b_moon=48 if fire else 80, b_fill=8 if fire else 22); world("#33508c", .5)
def sleepers(t):
    for k, P in enumerate(SLEEP): P.pose(look=(.25 * (k - 1) * -1, 0), blink=1, mouth=.12 + .1 * math.sin(t * 1.5 + k), tilt=.08 * math.sin(t * .7 + k))
def teacher(loc, rot, f, t, lh=(-.36, -.1, .55), rh=(.36, -.1, .55), look=(0, 0), brow=.6, angry=0, talk=True, phone=None, step=None, blink=None):
    TE.root.location = loc; TE.root.rotation_euler = (0, 0, rot); b = 1 if blink is None and (f % 71) in (3, 4, 5) else (blink or 0); m = MOUTH[f] if talk else 0; bob = .02 * math.sin(t * 2.6)
    TE.root.location.z += 0; TE.pose((lh[0], lh[1], lh[2] + bob), (rh[0], rh[1], rh[2] - bob), (look[0] + .06 * math.sin(t * 1.7), look[1] + .05 * m), m, b, brow + .4 * m, angry, .05 * math.sin(t * 2.1), step); only(PHONE, phone is not None)
    if phone: PHONE.location, PHONE.rotation_euler = phone

def update(f):
    t = f / FPS; s = next(q for q in SH if q["a"] <= f <= q["b"]); i = s["id"]; u = (f - s["a"]) / max(1, s["b"] - s["a"] + 1); T = t - s["a"] / FPS; e = ease(u); sh = lambda a, k=0: a * (math.sin(t * 13.7 + k) + .6 * math.sin(t * 23.1 + k * 2))
    ANCH.clear()
    if i == "fire":
        room(t, 3, 1, preset="night", hon=True, tvon=False, heat=HBAD, on=False); k = u ** .8; cam((mix(-.1, .3, k), mix(-3.0, -2.0, k), mix(.75, 1.05, k) + sh(.008)), (mix(.35, .5, k), 1, mix(1.35, 1.3, k) + sh(.01, 2)), mix(25, 27, k), .03 * math.sin(t))
    elif i == "sleep": bedroom(t, True); sleepers(t); cam(B + V((mix(-.35, -.1, e), mix(-1.0, -.75, e), 2.45)), B + V((-.05, .52, .35)), 27)
    elif i == "stop":
        room.people = ("teacher",); room(t, 3, 1, tf=START["stop"] + .06, preset="night", on=False, tvon=False); p = pop(T / .22); LIGHTS["front"].data.energy = 48; LIGHTS["front"].hide_render = False
        teacher((mix(-1.1, -.28, p), -1.15, 0), .1, f, t, rh=(.4, -.4, 1.16), lh=(-.34, -.12, .6), brow=1, angry=.9); cam((.0, mix(-3.05, -2.9, u), 1.25), (.02, 0, 1.18), 30, dof=(-.2, -1.2, 1.2), fst=3)
    elif i == "rewind":
        k = ease(clamp((T - .1) / 1.55)); I = clamp(1 - k * 1.25); room(t, 27 - 9 * k, I, tf=START["stop"] - 2.2 * k, preset="eve" if k > .55 else "night", on=k > .8, big=True, tvon=k > .8, smoke=I); q = pop(clamp(T / .3)); BIG.scale = (max(.01, q),) * 3
        if .35 < k <= 1: LIGHTS["ceil"].hide_render = False; LIGHTS["ceil"].data.energy = 78 * clamp((k - .35) / .6); LIGHTS["front"].hide_render = False; LIGHTS["front"].data.energy = mix(17, 72, clamp((k - .35) / .6))
        bigclock(27 - 9 * k); out = ease(clamp((T - 1.75) / .32)); BIG.location = (.25 + 0 * out, -1.2, 1.35 + 2.2 * out); cam((mix(.05, .35, e), mix(-3.35, -3.1, e), 1.3), (.3, 0, 1.33), 28, mix(-.04, .05, e))
    elif i == "teach":
        room.people = ("teacher",); room(t, 18.0, 0); up = pop(clamp(T / .35)); teacher((-.14, -1.0, 0), 0, f, t, rh=(mix(.34, .3, up), mix(-.1, -.32, up), mix(.55, 1.26, up)), lh=(-.34, -.14, .62), brow=.9); cam((.05, mix(-2.75, -2.5, e), 1.3), (.0, -.6, 1.16), 33, dof=(-.14, -1.2, 1.2), fst=2.2)
    elif i == "wide":
        room.people = ("teacher",); room(t, 18.0, 0); w1 = clamp((t - word("Sanab")) / .35); teacher((-.72, -.75, 0), .35, f, t, lh=(-.36, -.12, .6), rh=vmix((.52, -.22, .98 + .04 * math.sin(t * 5)), (.2, -.42, .95), ease(w1)), look=(-.35 * (1 - ease(w1)), 0), brow=.7); cam((mix(.16, .0, e), mix(-3.7, -3.45, e), 1.42), (.0, .6, 1.12), 24)
        ANCH.update(p1=(.62, 1, 1.75), p2=(-.17, .6, .72), p3=(1.0, .55, .95), p4=(-.35, .15, .16), p5=(-.18, 1.85, .42))
    elif i in ("market", "label"):
        show("market", "seller", "dad", "teacher"); lights(m_sun=330, m_fill=110); world("#a9cdf0", .55); SEL.pose((-.3, -.3, .98), (.34, -.3, 1.0 + .03 * math.sin(t * 6)), (.35, .05), .4 + .4 * abs(math.sin(t * 9)) if i == "market" else 0, 1 if f % 60 < 3 else 0)
        if i == "market":
            g = ease(clamp((t - word("archani")) / .7)); DAD.root.location = M + V((mix(-.45, -.62, g), mix(-.6, -.72, g), 0)); DAD.root.rotation_euler = (0, 0, mix(2.7, .5, g)); BOX.scale = (.92,) * 3; dx = V((mix(-.05, -.5, g), mix(.12, -1.0, g), mix(.88, .55, g) + .16 * math.sin(math.pi * g))); BOX.location = M + dx; BOX.rotation_euler = (0, 0, .5 * g)
            DAD.pose((-.16, -.36, .82), (.16, -.36, .82), (-.1, 0), .5 * g, 1 if f % 47 < 3 else 0, 1); teacher(M + V((.84, -.95, 0)), -.45, f, t, rh=(.32, -.14, .6), lh=(-.12, -.42, .92), look=(.55, 0), brow=-.6, angry=.6); cam(M + V((mix(.35, .05, e), mix(-3.9, -3.45, e), 1.5)), M + V((.08, .2, 1.18)), 25)
        else:
            tn = ease(clamp((t - word("olovga") + .05) / .55)); BOX.scale = (1,) * 3; BOX.location = M + V((.1, -.45, .87)); BOX.rotation_euler = (0, 0, math.pi * tn); DAD.root.location = M + V((-2.6, -2, 0)); teacher(M + V((-.52, -.62, 0)), .55, f, t, rh=(.36, -.36, mix(.86, .97, tn)), lh=(-.32, -.14, .6), look=(-.4, 0), brow=.8); cam(M + V((mix(-.1, -.08, e), mix(-2.75, -2.4, e), 1.42)), M + V((-.16, 0, 1.24)), 30, dof=M + V((0, -.58, 1.3)), fst=4); ANCH.update(lab=tuple(M + V((.1, -.6, 1.72))))
    elif i == "clock6": room(t, mix(17.97, 18, clamp(T / .4)), 0); cam((mix(-.1, -.12, e), mix(.3, .75, e), 2.05), (-.12, 1.85, 2.14), 30)
    elif i == "heater":
        room(t, 18.05, 0); cam((mix(-1.0, -.8, e), mix(-1.65, -1.35, e), mix(.75, .62, e)), (.12, .85, .62), 30, dof=(-.05, .7, .5), fst=3); ANCH.update(c=(.05, .72, .48))
    elif i == "melt":
        a = ease(clamp((t - word("Issiqda") + .25) / 1.7)); fl = clamp((t - word("yonib") + .1) / .5); room(t, 18.4, 0, dam=a, wisp=clamp(a * 1.5), lick=fl); LIGHTS["f1"].data.energy = 7 * fl; LIGHTS["f1"].location = (.25, .4, .7); LIGHTS["f1"].hide_render = fl <= 0; cam((mix(-.32, -.2, e), mix(-.75, -.55, e), mix(.82, .74, e)), (.18, .75, .56), 34, dof=(.28, .65, .55), fst=2.2)
    elif i == "meter":
        m = ease(clamp((T - .05) / .8)); room.people = ("teacher",); h = HBAD.lerp(HGOOD, m); room(t, 18.5, 0, heat=h); teacher(h + V((.36, -.42, 0)), 1.1, f, t, lh=(-.02, -.4, .66), rh=(.2, -.36, .66), look=(-.5 * m, 0), brow=.5, step=t * 11 if m < .98 else None); cam((mix(-.25, -.3, e), -3.35, 1.25), (-.22, .6, .92), 25); ANCH.update(a=(-.88, .35, .5), b=(.12, .35, .5))
    elif i in ("wire", "xray", "newwire"):
        show("wire"); hot = 0 if i == "wire" else 1; world("#2b1c1a", .4); zap = max(0, math.sin(t * 17) * math.sin(t * 7.3)) ** .5 if i == "xray" else 0
        if i == "newwire":
            y = ease(clamp((t - word("almashtiring") + .28) / .4)); OLD.location = Wi + V((0, 0, 3.4 * ease(clamp((T - .1) / .55)))); NEW.location = Wi + V((0, 0, -1.2 * (1 - pop(y)) if y > 0 else -3)); INA.default_value = 1; HOT.default_value = 0; WSP.set(t, 0, (0, 0, 0)); WSM.set(t, 0, (0, 0, 0)); lights(w_key=260, w_rim=130); cam(Wi + V((mix(.2, .0, e), -3.2, 1.25)), Wi + V((0, 0, .62)), 30, dof=Wi + V((0, 0, .45)), fst=.9); ANCH.update(ok=tuple(Wi + V((0, 0, 1.45))))
        else:
            OLD.location = Wi; NEW.location = Wi + V((0, 0, -3)); xr = ease(clamp(T / .45)) if hot else 0; INA.default_value = 1 - .78 * xr; HOT.default_value = 0 if not hot else xr * (.8 + .9 * zap); WSP.set(t, xr, Wi + V((0, -.05, .45)), 1.0, 1.4, 2.4); WSM.set(t, .8 * xr, Wi + V((0, 0, .6)), .3, .5, 1.3); lights(w_key=260 - 120 * xr, w_rim=130, w_hot=xr * (26 + 60 * zap))
            cam(Wi + (V((mix(-1.5, -.1, e), mix(-2.6, -2.3, e), 1.3)) if i == "wire" else V((mix(-.1, .25, e) + sh(.006), mix(-2.3, -1.75, e), 1.15))), Wi + V((mix(-.9, 0, e) if i == "wire" else 0, 0, .5)), 32, dof=Wi + V((0, -.1, .45)), fst=1.0); ANCH.update(c=tuple(Wi + V((0, -.1, .45))))
    elif i in ("strip", "overload", "outlet"):
        show("strip"); world("#2b211c", .45); tw = [word("girlyanda", 0), word("televizor") - .1, word("isitgich", 1) - .1]; hot = ease(clamp(T / 1.1)) if i == "overload" else (1 - ease(clamp((T - .35) / .6)) if i == "outlet" else 0); mv = ease(clamp((T - .15) / 1.05)) if i == "outlet" else 0; ox = V((.55, 2.33, 1.75))
        for k in range(3):
            a = pop(clamp((t - tw[k] + .22) / .3)); base = V((-.95 + .95 * k, 0, .48)); p = base + V((0, -.15 * (1 - a), 2.6 * (1 - a))); d = V((0, 0, 1)); shk = hot * .02 * math.sin(t * 40 + k)
            if k == 2 and mv > 0: p = base.lerp(ox + V((0, -.16, 0)), mv) + V((0, -.9, .55)) * math.sin(math.pi * mv); d = V((0, 0, 1)).lerp(V((0, -1, 0)), ease(mv * 1.3)).normalized()
            PLUGS[k].location = S0 + p + V((shk, 0, -.06 * hot * (i == "overload"))); PLUGS[k].rotation_euler = d.to_track_quat("Z", "Y").to_euler(); q = S0 + p + d * .55; g = V(((-1.5, .1, 1.7)[k], -1.6, 0)); recable(PCAB[k], [q, q + d * .55 + V((0, 0, .02)), q + d * .75 + g * .25 + V((0, 0, -.1)), S0 + V((g.x * 1.1, -1.5, .1)), S0 + V((g.x * 1.7, -3.2, .1))])
        co = SCO.copy(); sag = hot * (i == "overload" or mv < 1); co[:, 2] += sag * (-.07 * np.cos(co[:, 0] * 2.1) - .035 * np.sin(co[:, 0] * 9 + 1)) * (co[:, 2] > 0); co[:, 1] *= 1 + .13 * sag * np.exp(-(co[:, 0] / .8) ** 2); SBODY.data.vertices.foreach_set("co", co.ravel()); SBODY.data.update(); SHOT.default_value = .45 * hot * (1 + .2 * math.sin(t * 25)); inp(SBM, "Base Color").default_value = tuple(mix(a, b, hot * .8) for a, b in zip(lin("#f2eee4"), lin("#7a1d0c")))
        for k, o in enumerate(SOCK): o.location.z = .455 - .05 * sag
        SSM.set(t, hot * 1.0, S0 + V((.2, 0, .6)), .9, .4, 2.2); SSP.set(t, hot * (i == "overload"), S0 + V((.9, -.1, .5)), 1.2, 1.3, 3.2); lights(s_key=420 - 200 * hot, s_rim=150, s_hot=130 * hot)
        if i == "outlet": cam(S0 + V((mix(.1, .45, mv), mix(-4.6, -3.6, mv), mix(2.5, 2.3, mv))), S0 + V((mix(.05, .5, mv), mix(0, 1.6, mv), mix(.7, 1.35, mv))), 30); ANCH.update(ok=tuple(S0 + ox + V((0, -.1, 1.05))))
        else: j = sh(.012) * hot; cam(S0 + V((mix(-.5, .15, e) + j, mix(-4.9, -4.5, e), mix(3.1, 2.7, e) + j)), S0 + V((0, 0, .72)), 29)
        ANCH.update(**{f"l{k}": tuple(S0 + V((-.95 + .95 * k, 0, 1.55))) for k in range(3)})
    elif i == "five":
        room.people = ("teacher",); room(t, 23, 0, preset="dim", heat=HGOOD, hon=False, tvon=False); up = pop(clamp(T / .35)); teacher((-.2, -1.0, 0), .05, f, t, rh=(mix(.34, .3, up), mix(-.1, -.3, up), mix(.55, 1.24, up)), lh=(-.34, -.12, .6), brow=1); cam((mix(.15, .1, e), mix(-2.8, -2.6, e), 1.3), (.02, -.5, 1.18), 32, dof=(-.2, -1.2, 1.2), fst=2.2)
    elif i == "unplug":
        show("unplug"); tp = word("uzing") + .1; g = ease(clamp((t - START["unplug"]) / .9)); pl = ease(clamp((t - tp) / .3)); off = t > tp + .06; world("#1a1a30", .5); y = .78 - .95 * pl; UP.location = U0 + V((0, y, 1.9)); UH.location = U0 + V((mix(2.6, .33, g), mix(-1.2, y - .42, g), mix(.3, 1.82, g))); q = UP.location + V((0, -.55, 0)); recable(UC, [q, q + V((-.02, -.25, -.12)), q + V((-.35, -.2, -.9)), U0 + V((-.7, .2, .5)), U0 + V((-1.2, .5, -.4)), U0 + V((-1.6, .6, -1.2))])
        for k, b in enumerate(UB): b.default_value = 0 if off else 1.3 + .6 * math.sin(t * 3 + k)
        lights(u_key=60 if off else 190, u_glow=0 if off else 60, u_moon=130 if off else 40); cam(U0 + V((mix(-.35, -.1, e), mix(-5.3, -4.7, e), 2.5)), U0 + V((.12, .8, 2.35)), 28); ANCH.update(ok=tuple(U0 + V((0, .8, 3.1))))
    elif i == "clock3": k = ease(clamp(T / .95)); room(t, mix(23, 27, k), 0, preset="night", on=False, heat=HGOOD, hon=False, tvon=False); cam((-.13, mix(.35, .95, e), 2.08), (-.14, 1.85, 2.15), 30); LIGHTS["front"].data.energy = 24
    elif i == "quiet": room(t, 3.02, 0, preset="night", on=False, heat=HGOOD, hon=False, tvon=False); LIGHTS["front"].data.energy = 24; cam((mix(-.15, .05, u), mix(-3.2, -2.7, u), 1.15), (.25, 1, 1.25), 25)
    elif i == "sleep2": bedroom(t, False); sleepers(t); cam(B + V((mix(-.2, 0, e), mix(-.8, -.95, e), 2.4)), B + V((-.05, .52, .35)), 27)
    elif i == "bucket":
        room.people = ("teacher", "dad"); st = ease(clamp((t - word("suv") + .05) / .3)); room(t, 3.1, .42, preset="night", on=False, heat=HGOOD, hon=False, tvon=False, spark=1, bucket=True, smoke=.9); LIGHTS["front"].hide_render = False; LIGHTS["front"].data.energy = 44
        DAD.root.location = V((mix(-.95, -.62, ease(clamp(T / .5))), -.62, 0)); DAD.root.rotation_euler = (0, 0, 2.05); DAD.pose((-.13, -.4, .74), (.13, -.4, .74), (.1 + .55 * st, 0), .5, 0, 1, step=t * 12 if T < .5 else None); hd = DAD.root.location + V((.36, .19, 0)); BUCKET.location = hd + V((0, 0, .56)); BUCKET.rotation_euler = (0, mix(.25, 0, st), 0)
        teacher((mix(1.5, .42, st), -.95, 0), -.35, f, t, lh=(-.42, -.28, 1.05), rh=(.36, -.16, .6), look=(-.5 * st, 0), brow=-.3, angry=1); cam((mix(.1, .02, e), mix(-3.6, -3.35, e), 1.3), (-.02, .3, 1.1), 26); ANCH.update(x=tuple(hd + V((0, -.1, .72))))
    elif i in ("run", "door", "call"):
        show("hall", "teacher", *(("dad", "mom", "kid") if i == "run" else ())); world("#6f86a8", .35); cl = ease(clamp((T - .1) / .5)) if i == "door" else (1 if i == "call" else 0); DOOR.rotation_euler = (0, 0, mix(-1.75, 0, cl)); on = i != "call"; HF.set(t, 1 if on else 0); HSM.set(t, 1 - cl, D0 + V((0, 1.9, 1.3)), .5, .4, 1.7); fl = 1 + .2 * math.sin(t * 21); HBS.default_value = 1.4 * fl; lights(h_key=120, h_cool=60, h_fire=90 * fl * (1 - cl))
        if i == "run":
            for k, (P, x, d) in enumerate(((KID, .06, 0), (MOM, .3, .32), (DAD, -.2, .62))): yy = 1.5 + d - 2.9 * clamp(T / .95); P.root.location = D0 + V((x + .14 * (1.5 - yy) * (1 if k != 2 else -.6), yy, .04 * abs(math.sin(t * 13 + k)))); P.root.rotation_euler = (0, 0, 0); q = math.sin(t * 13 + k); P.pose((-.26, -.2 * q - .15, .75 + .1 * q), (.26, .2 * q - .15, .75 - .1 * q), (0, 0), .8, 0, 1, step=t * 13 + k)
            teacher(D0 + V((.98, .72, 0)), -.6, f, t, lh=(-.4, -.25, .95), rh=(.36 + .1 * math.sin(t * 14), -.3, 1.15), look=(.3, 0), brow=.8); cam(D0 + V((0, -2.9, 1.2)), D0 + V((0, 1, 1.08)), 27)
        elif i == "door": teacher(D0 + V((mix(.85, .16, cl), .6, 0)), math.pi - .35 - .6 * (1 - cl), f, t, rh=(.18, -.42, .98), lh=(-.12, -.4, .98), talk=False); cam(D0 + V((mix(.2, .1, e), -2.7, 1.25)), D0 + V((0, 1, 1.1)), 27)
        else:
            up = pop(clamp(T / .3)); teacher(D0 + V((-.2, -.35, 0)), .08, f, t, rh=(.26, mix(-.1, -.46, up), mix(.6, 1.02, up)), lh=(-.34, -.12, .58), look=(-.15, .05), brow=.7, phone=((.255, mix(-.12, -.52, up), mix(.72, 1.16, up)), (.0, .0, -.0))); cam(D0 + V((.1, mix(-2.15, -1.8, e), 1.28)), D0 + V((-.02, 0, 1.18)), 31)
    elif i in ("final", "socket"):
        room.people = ("teacher",); tp = TL["dur"] - .95; off = t > tp; room(t, 20, 0, preset="eve", heat=HGOOD, hon=False, on=not off, tvon=False)
        if i == "final": w2 = ease(clamp((t - word("Izohga")) / .3)); teacher((-.12, -1.0, 0), 0, f, t, rh=vmix((.3, -.34, .95), (.16, -.38, .6 + .05 * math.sin(t * 11)), w2), lh=vmix((-.3, -.34, .95), (-.34, -.12, .58), w2), look=(0, .12 * w2), brow=.9); cam((.05, mix(-2.8, -2.6, e), 1.3), (.0, -.5, 1.14), 32, dof=(-.12, -1.2, 1.2), fst=2.2)
        else:
            g = ease(clamp((T - .1) / .5)); teacher((-.62, mix(-.6, -.5, g), 0), mix(.2, 1.0, g) if t < tp - .35 else mix(1.0, .1, ease((t - tp + .35) / .35)), f, t, rh=(.42, -.3, .82) if t < tp - .35 else (.3, -.3, 1.2), lh=(-.3, -.2, .6), look=(-.5 * g if t < tp - .35 else 0, .1), brow=.8, blink=0); cam((mix(.1, .0, e), mix(-3.3, -3.0, e), 1.25), (-.08, .5, 1.05), 26); ANCH.update(o=(-.18, 1.84, .42))
            if t > tp + .1: TE.lids[1].scale = (1.04, .8, 1.2)
            if off: LIGHTS["ceil"].data.energy = 46; LIGHTS["moon"].data.energy = 24; LIGHTS["front"].data.energy = 58

def proj(): cm = lambda p: world_to_camera_view(sc, CAM, V(p)); return {k: [round(cm(p).x, 4), round(1 - cm(p).y, 4)] for k, p in ANCH.items()}
if __name__ == "__main__":
    out = os.path.join(HERE, "out")
    if "--anchors" in A:
        R = []
        for f in range(N): update(f); bpy.context.view_layer.update(); R.append(proj())
        json.dump(R, open(os.path.join(out, "anchors.json"), "w")); print("anchors", len(R))
    elif "--stills" in A:
        os.makedirs(out + "/stills", exist_ok=True)
        for f in [int(x) for x in arg("--stills").split(",")]: update(f); t0 = time.time(); r.filepath = f"{out}/stills/s_{f:04d}.png"; bpy.ops.render.render(write_still=True); print("STILL", f, round(time.time() - t0, 1), flush=True)
    elif "--render" in A:
        fd = out + "/" + arg("--dir", "frames"); os.makedirs(fd, exist_ok=True); a, b, st = int(arg("--from", 0)), int(arg("--to", N - 1)), int(arg("--step", 1))
        for f in range(a, b + 1, st):
            p = f"{fd}/f_{f:04d}.png"
            if os.path.exists(p) and os.path.getsize(p) > 5000: continue
            update(f); t0 = time.time(); r.filepath = p + ".tmp.png"; bpy.ops.render.render(write_still=True); os.replace(p + ".tmp.png", p); print("F", f, round(time.time() - t0, 1), flush=True)
