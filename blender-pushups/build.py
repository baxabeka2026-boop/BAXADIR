"""5 Push-ups Challenge - 10 s, 16:9, built and rendered in Blender (bpy module, Cycles CPU). One reproducible script.
  python3 build.py -- --stills 1,60,150 [--scale 50] [--samples 12]   -> out/stills/
  python3 build.py -- --render [--from 1 --to 300] [--scale 100]      -> out/frames/ (resumable: finished frames are skipped)
  python3 build.py -- --save out/scene.blend
Scale: 1 unit = 1 m. The camera looks along +Y. Every pose is a pure function of time, baked to keys per frame."""
import bpy, bmesh, json, math, os, random, sys
from mathutils import Vector, Quaternion, Matrix, Euler
HERE = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
arg = lambda k, d=None: argv[argv.index(k) + 1] if k in argv else d
TL = json.load(open(os.path.join(HERE, "timeline.json"))); FPS = TL["fps"]; TOTAL = int(TL["seconds"] * FPS); BEAT = 60 / TL["bpm"]
NOTES, FIN, TX = TL["notes"], TL["finish"], TL["text"]; V = Vector; random.seed(5)
clamp = lambda v, a=0.0, b=1.0: max(a, min(b, v)); lerp = lambda a, b, k: a + (b - a) * k
def sm(a, b, v): k = clamp((v - a) / (b - a)); return k * k * k * (k * (k * 6 - 15) + 10)
def srgb(h): c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
mixc = lambda a, b, k: tuple(lerp(x, y, k) for x, y in zip(a, b))

# ------------------------------------------------------------------ scene
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
S.render.engine = "CYCLES"; S.cycles.device = "CPU"; S.cycles.samples = int(arg("--samples", TL["samples"])); S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .1; S.cycles.adaptive_min_samples = 4
S.cycles.use_denoising = True; S.cycles.denoiser = "OPENIMAGEDENOISE"; S.cycles.max_bounces = 1; S.cycles.diffuse_bounces = 0; S.cycles.glossy_bounces = 1; S.cycles.transmission_bounces = 0; S.cycles.transparent_max_bounces = 2
S.cycles.caustics_reflective = S.cycles.caustics_refractive = False; S.cycles.sample_clamp_indirect = 3; S.render.use_persistent_data = True; S.render.threads_mode = "FIXED"; S.render.threads = int(arg("--threads", 4)); S.cycles.denoising_prefilter = "FAST"; S.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
if "--eevee" in argv:
    S.render.engine = next(i.identifier for i in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items if "EEVEE" in i.identifier); ee = S.eevee; ee.taa_render_samples = int(arg("--samples", 16))
    for k_, v_ in (("use_raytracing", "--rt" in argv), ("shadow_ray_count", 1), ("shadow_step_count", 4), ("use_shadows", True), ("shadow_resolution_scale", .5), ("use_fast_gi", False), ("use_overscan", False)):
        try: setattr(ee, k_, v_)
        except Exception as e: print("skip", k_)
S.render.fps = FPS; S.frame_start, S.frame_end = 1, TOTAL; S.render.resolution_x, S.render.resolution_y = TL["width"], TL["height"]; S.render.resolution_percentage = int(arg("--scale", 100))
if "--res" in argv: S.render.resolution_x, S.render.resolution_y = map(int, arg("--res").split("x"))
VT = [i.identifier for i in bpy.types.ColorManagedViewSettings.bl_rna.properties["view_transform"].enum_items]; S.view_settings.view_transform = "Khronos PBR Neutral" if "Khronos PBR Neutral" in VT else "Standard"; print("VIEW", S.view_settings.view_transform, VT)
S.view_settings.exposure = float(arg("--exp", 0)); S.render.use_motion_blur = "--mb" in argv; S.render.motion_blur_shutter = .42

def mat(name, col, rough=.45, emit=0, coat=0, metal=0, alpha=1):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"); c = srgb(col) if isinstance(col, str) else col
    b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal; b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = .15
    if emit: b.inputs["Emission Color"].default_value = (*c, 1); b.inputs["Emission Strength"].default_value = emit
    b.inputs["Alpha"].default_value = alpha; m["b"] = b.name; m.cycles.emission_sampling = "NONE"; return m
bs = lambda m: m.node_tree.nodes[m["b"]]
M = dict(skin=mat("skin", "#B86E3F", .5, coat=.15), skinD=mat("skinD", "#8E4C2B", .55), kit=mat("kit", "#FF2E22", .5, coat=.2), cream=mat("cream", "#FFEBD0", .6), hair=mat("hair", "#1C0E28", .55, coat=.2),
         lime=mat("lime", "#A6F01E", .4, coat=.4), white=mat("white", "#F7F7FF", .4, coat=.3), black=mat("black", "#0A0612", .25, coat=.6), gold=mat("gold", "#FFC01E", .4, coat=.3), teeth=mat("teeth", "#FFFFFF", .3, emit=.12), mouth=mat("mouth", "#5E0C22", .6), tongue=mat("tongue", "#FF5468", .5),
         glint=mat("glint", "#FFFFFF", .3, emit=3), sweat=mat("sweat", "#8FE4FF", .05, emit=.25, coat=1), dark=mat("dark", "#0B1030", .7), steel=mat("steel", "#38427E", .5))

def link(o, parent=None): S.collection.objects.link(o); o.parent = parent; return o
def mesh(name, vs, fs, m, parent=None, smooth=True, mi=None):
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); 
    for x in (m if isinstance(m, list) else [m]): me.materials.append(x)
    if smooth: me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    if mi: me.polygons.foreach_set("material_index", mi)
    me.update(); return link(bpy.data.objects.new(name, me), parent)
def empty(name, parent=None): return link(bpy.data.objects.new(name, None), parent)
def sup(name, rx, ry, rz, m, n=2.0, parent=None, loc=(0, 0, 0), seg=28, rings=16):   # superellipsoid
    e = 2 / n; f = lambda x: math.copysign(abs(x) ** e, x); vs = [(0, 0, -rz)]
    for i in range(1, rings):
        a = -math.pi / 2 + math.pi * i / rings
        vs += [(rx * f(math.cos(a)) * f(math.cos(2 * math.pi * j / seg)), ry * f(math.cos(a)) * f(math.sin(2 * math.pi * j / seg)), rz * f(math.sin(a))) for j in range(seg)]
    vs.append((0, 0, rz)); fs = [(0, 1 + (j + 1) % seg, 1 + j) for j in range(seg)]
    for i in range(rings - 2): fs += [(1 + i * seg + j, 1 + i * seg + (j + 1) % seg, 1 + (i + 1) * seg + (j + 1) % seg, 1 + (i + 1) * seg + j) for j in range(seg)]
    l = len(vs) - 1; fs += [(l, l - seg + j, l - seg + (j + 1) % seg) for j in range(seg)]
    o = mesh(name, vs, fs, m, parent); o.location = loc; return o
def capsule(name, r0, r1, L, m, parent=None, seg=20, h=6):        # along +Z from the origin
    prof = [(r0 * math.cos(a), r0 * math.sin(a)) for a in [-math.pi / 2 + math.pi / 2 * i / h for i in range(1, h + 1)]] + [(r1 * math.cos(a), L + r1 * math.sin(a)) for a in [math.pi / 2 * i / h for i in range(h)]]
    vs = [(0, 0, -r0)] + [(r * math.cos(2 * math.pi * j / seg), r * math.sin(2 * math.pi * j / seg), z) for r, z in prof for j in range(seg)] + [(0, 0, L + r1)]; k = len(prof)
    fs = [(0, 1 + (j + 1) % seg, 1 + j) for j in range(seg)] + [(1 + i * seg + j, 1 + i * seg + (j + 1) % seg, 1 + (i + 1) * seg + (j + 1) % seg, 1 + (i + 1) * seg + j) for i in range(k - 1) for j in range(seg)]
    l = len(vs) - 1; fs += [(l, l - seg + j, l - seg + (j + 1) % seg) for j in range(seg)]; return mesh(name, vs, fs, m, parent)
def box(name, sx, sy, sz, m, loc=(0, 0, 0), bevel=0, parent=None):
    vs = [(x * sx / 2, y * sy / 2, z * sz / 2) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]; o = mesh(name, vs, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, parent, smooth=bool(bevel)); o.location = loc
    if bevel: b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 3
    return o
FONT = bpy.data.fonts.load(os.path.join(HERE, "assets/BarlowCondensed-BlackItalic.ttf"))
def text(name, s, size, m, back=True, parent=None, ext=.035):     # stands upright, faces -Y
    root = empty(name, parent)
    for i, (mm, off, y) in enumerate([(m, 0, 0)] + ([(M["black"], size * .055, .03)] if back else [])):
        cu = bpy.data.curves.new(name + str(i), "FONT"); cu.body = s; cu.font = FONT; cu.size = size; cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.extrude = ext; cu.offset = off; cu.resolution_u = 4; cu.space_character = 1.12
        if not i: cu.bevel_depth = size * .006; cu.bevel_resolution = 1
        cu.materials.append(mm); o = link(bpy.data.objects.new(name + "_t" + str(i), cu), root); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, y, 0)
    return root

# ------------------------------------------------------------------ stadium
def ground_mat():
    m = mat("pitch", "#0F5A34", .3, coat=.35); nt = m.node_tree; b = bs(m); tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); w = nt.nodes.new("ShaderNodeMath"); w.operation = "PINGPONG"; w.inputs[1].default_value = 1.4
    g = nt.nodes.new("ShaderNodeMath"); g.operation = "GREATER_THAN"; g.inputs[1].default_value = .7; mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; ca, cb = [s for s in mx.inputs if s.type == "RGBA"][:2]; ca.default_value = (*srgb("#0B4A2E"), 1); cb.default_value = (*srgb("#137042"), 1)
    nt.links.new(tc.outputs["Object"], sp.inputs[0]); nt.links.new(sp.outputs["Y"], w.inputs[0]); nt.links.new(w.outputs[0], g.inputs[0]); nt.links.new(g.outputs[0], mx.inputs["Factor"]); nt.links.new(next(s for s in mx.outputs if s.type == "RGBA"), b.inputs["Base Color"]); return m
mesh("pitch", [(-40, -14, 0), (40, -14, 0), (40, 16, 0), (-40, 16, 0)], [(0, 1, 2, 3)], ground_mat(), smooth=False)
line = mat("line", "#E9FFF2", .5, emit=.25)
def ring(r, w, n=96): return [(math.cos(2 * math.pi * i / n) * q, math.sin(2 * math.pi * i / n) * q, .004) for q in (r - w, r + w) for i in range(n)], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
v_, f_ = ring(2.35, .045); mesh("circle", v_, f_, line, smooth=False).location = (0, .6, 0); box("line", 60, .09, .008, line, (0, 6.6, .002))
crowd_cols = [mat("c%d" % i, c, .8, emit=.05) for i, c in enumerate(["#3D55E8", "#6F86FF", "#C9D3FF", "#FF5A4A", "#FFC94A", "#2B3AA8", "#9C5BFF"])] + [mat("cs%d" % i, c, .8, emit=.04) for i, c in enumerate(["#D9A074", "#8E5A38", "#F0C39C"])]
def person(vs, fs, mi, x, y, z, s, c, sk):
    b = len(vs); n = 7
    for r, h in ((.2, 0), (.21, .22), (.12, .36)): vs += [(x + r * s * math.cos(2 * math.pi * j / n), y + r * s * .7 * math.sin(2 * math.pi * j / n), z + h * s) for j in range(n)]
    for i in range(2): fs += [(b + i * n + j, b + i * n + (j + 1) % n, b + (i + 1) * n + (j + 1) % n, b + (i + 1) * n + j) for j in range(n)]; mi += [c] * n
    fs.append(tuple(b + 2 * n + j for j in range(n))); mi.append(c); b = len(vs); R = .125 * s; cz = z + .47 * s
    for a in (-.9, 0, .9): vs += [(x + R * math.cos(a) * math.cos(2 * math.pi * j / n), y + R * math.cos(a) * math.sin(2 * math.pi * j / n), cz + R * math.sin(a)) for j in range(n)]
    for i in range(2): fs += [(b + i * n + j, b + i * n + (j + 1) % n, b + (i + 1) * n + (j + 1) % n, b + (i + 1) * n + j) for j in range(n)]; mi += [sk] * n
    fs.append(tuple(b + 2 * n + j for j in range(n))); mi.append(sk)
G = [([], [], []) for _ in range(3)]; bend = lambda x: -(abs(x) / 15) ** 2.2 * 4.2
def tier(y0, z0, rows, dy, dz, wid):
    for k in range(rows):
        n = int(2 * wid / .5)
        for i in range(n):
            x = -wid + i * .5 + (k % 2) * .25 + random.uniform(-.05, .05)
            if random.random() < .93: vs, fs, mi = G[random.randrange(3)]; person(vs, fs, mi, x, y0 + k * dy + bend(x), z0 + k * dz + random.uniform(-.03, .05), random.uniform(.92, 1.12), random.randrange(7), 7 + random.randrange(3))
        N = 24; pv = [(-wid - 1 + (2 * wid + 2) * i / N, y0 + k * dy + d + bend(-wid - 1 + (2 * wid + 2) * i / N), z0 + k * dz + h) for i in range(N + 1) for d, h in ((-.3, -dz - .02), (-.3, 0), (dy + .1, 0))]
        mesh("step", pv, [(i * 3 + a, i * 3 + 3 + a, i * 3 + 4 + a, i * 3 + 1 + a) for i in range(N) for a in (0, 1)], M["dark"], smooth=False)
tier(9.6, 1.05, 9, .62, .42, 15); tier(16.2, 6.6, 8, .62, .5, 18)
CROWD = [mesh("crowd%d" % i, *G[i][:2], crowd_cols, mi=G[i][2]) for i in range(3)]
N = 110; led = mat("led", "#1E5BFF", .5, emit=.95); blk = M["black"]
pv = [(-17 + 34 * i / N, 9.0 + bend(-17 + 34 * i / N), h) for i in range(N + 1) for h in (.02, .8)]; mesh("led", pv, [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(N)], [led, blk], smooth=False, mi=[0 if i % 5 < 2 else 1 for i in range(N)])
pv = [(-19 + 38 * i / N, 15.5 + bend(-19 + 38 * i / N), h) for i in range(N + 1) for h in (5.4, 6.25)]; mesh("ribbon", pv, [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(N)], [led, blk], smooth=False, mi=[1 if i % 7 else 0 for i in range(N)])
lamp = mat("lamp", "#FFF6DA", .4, emit=26)
for x, y in ((-12, 13.5), (-4.6, 18.6), (4.6, 18.6), (12, 13.5)):
    p = empty("rack"); p.location = (x, y, 11.3); p.rotation_euler = (-.35, 0, math.atan2(x, 16) * -1); box("frame", 3.2, .25, 1.5, M["steel"], (0, 0, 0), .05, p); box("pole", .3, .3, 9, M["steel"], (0, .6, -4.4), 0, p)
    for i in range(5):
        for j in range(2): o = sup("bulb", .23, .1, .23, lamp, 2, p, (-1.2 + i * .6, -.16, -.34 + j * .68), 12, 8)

# ------------------------------------------------------------------ lane
LX, LW, PAD, SPEED = 2.04, .52, -.62, 2.5
COL = {"L": "#FFA51A", "D": "#12B4FF", "R": "#6BEA2A", "C": "#FF2A86", "H": "#FF1E34"}
LANE = empty("lane"); LANE.location = (0, 0, 0)
box("deck", LW * 3 + .16, 9.4, .09, mat("deck", "#070B2A", .16, coat=1), (LX, PAD + 4.3, .055), .03, LANE)
rail = mat("rail", "#E4ECFF", .4, emit=1.0); thin = mat("thin", "#7F92E8", .4, emit=.35)
for i in range(4): box("rail", .035 if i % 3 == 0 else .014, 9.2, .03, rail if i % 3 == 0 else thin, (LX + (i - 1.5) * LW, PAD + 4.35, .115), 0, LANE)
PADS = {}
for i, k in enumerate("LDR"):
    m = mat("pad" + k, COL[k], .3, emit=.5); PADS[k] = m; x = LX + (i - 1) * LW; box("pad", LW - .07, .36, .03, m, (x, PAD, .112), .012, LANE); box("padi", LW - .13, .30, .02, M["dark"], (x, PAD, .122), .01, LANE); g = mat("glow" + k, COL[k], .3, emit=.15); PADS[k + "i"] = g; box("padg", LW - .14, .29, .012, g, (x, PAD, .1305), 0, LANE)
TILES = []; LABM = mat("labm", "#FFFFFF", .4, emit=.6)
for i, n in enumerate(NOTES):
    for t, k in [(n["t"], "H" if n.get("hold") else n["k"])] + ([(n["t"] + BEAT, "C")] if n.get("clap") else []):
        full = k in "CH"; w = LW * 3 - .06 if full else LW - .07; x = LX + (0 if full else ("LDR".index(k) - 1) * LW); hold = n.get("hold", 0) if k == "H" else 0; L = .3 if not hold else hold * SPEED
        o = box("tile", w, L, .1, mat("tile%d%s" % (i, k), COL[k], .3, emit=.38, coat=.5), (x, 0, .18), .03 if not hold else .02, LANE); lab = text("lab", {"H": "HOLD"}.get(k, TX[k]), .27 if full else .235, LABM, parent=LANE, ext=.012); TILES.append((o, lab, t, hold, L, x))
BL = [box("beat", LW * 3, .022, .012, thin, (LX, 0, .112), 0, LANE) for _ in range(20)]

# ------------------------------------------------------------------ the keeper
ALL = []
HEAD = empty("HEAD"); FACE = {}
sup("skull", .335, .3, .315, M["skin"], 2.5, HEAD, seg=40, rings=24)
for s in (-1, 1): sup("ear", .05, .06, .085, M["skinD"], 2, HEAD, (s * .335, .02, -.01))
r = random.Random(3)
for i in range(46):                                                # curls
    z = 1 - (i + .5) / 46 * .98; a = i * 2.39996; q = math.sqrt(1 - z * z); x, y = q * math.cos(a), q * math.sin(a)
    if y < -.3 and z < .5: continue
    R = r.uniform(.1, .13); sup("curl", R, R, R, M["hair"], 2, HEAD, (x * .32, y * .29 + .035, .05 + z * .31), 18, 12)
sup("cap", .335, .29, .26, M["hair"], 2.3, HEAD, (0, .05, .1))
EY = -.262
EYES, SQ = empty("eyes", HEAD), empty("squeeze", HEAD); PUP = []
for s in (-1, 1):
    sup("eyerim", .098, .05, .11, M["black"], 2, EYES, (s * .13, EY - .012, .035)); sup("eye", .088, .055, .1, M["white"], 2, EYES, (s * .13, EY - .02, .035))
    p = empty("pupil", EYES); p.location = (s * .118, EY - .066, .035); sup("p", .046, .02, .052, M["black"], 2, p); sup("g", .015, .01, .017, M["glint"], 2, p, (-.016, -.017, .02), 12, 8); PUP.append((p, s))
    for d in (-1, 1): c = capsule("sq", .019, .019, .1, M["black"], SQ); c.location = (s * .075, EY - .05, .035); c.rotation_euler = (0, s * (math.pi / 2 + d * .52), 0)
BROW = []
for s in (-1, 1): b = empty("brow", HEAD); c = capsule("b", .028, .028, .13, M["hair"], b); c.rotation_euler = (0, math.pi / 2, 0); c.location = (-.065, 0, 0); BROW.append((b, s))
sup("nose", .045, .045, .038, M["skinD"], 2, HEAD, (0, -.318, -.055))
GRIT, GRIN = empty("grit", HEAD), empty("grin", HEAD)
sup("lip", .128, .04, .064, M["black"], 3.2, GRIT, (0, -.262, -.165)); sup("teeth", .112, .045, .049, M["teeth"], 3.6, GRIT, (0, -.27, -.165))
for i in range(-2, 3): box("gap", .009, .012, .092, M["black"], (i * .042, -.314 + abs(i) * .0035, -.165), 0, GRIT)
box("gaph", .21, .012, .009, M["black"], (0, -.313, -.165), 0, GRIT)
def halfdisc(w, h, d, m, par, loc, top=0): n = 24; P = [(w * math.cos(math.pi + math.pi * i / n), h * math.sin(math.pi + math.pi * i / n)) for i in range(n + 1)]; vs = [(x, y0, z) for y0 in (-d, d) for x, z in P]; k = n + 1; o = mesh("hd", vs, [tuple(range(k))[::-1], tuple(range(k, 2 * k))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], m, par, smooth=False); o.location = loc; return o
halfdisc(.155, .135, .03, M["black"], GRIN, (0, -.262, -.1)); halfdisc(.135, .113, .03, M["mouth"], GRIN, (0, -.27, -.108)); box("ut", .235, .06, .036, M["teeth"], (0, -.275, -.125), .012, GRIN); sup("tg", .07, .03, .035, M["tongue"], 2, GRIN, (0, -.285, -.2))
SWEAT = [sup("sweat", .02, .014, .03, M["sweat"], 2, HEAD, (0, 0, 0), 14, 10) for _ in range(4)]

def kit_mat():                                                     # sash across the chest from object coordinates
    m = mat("jersey", "#FF2E22", .5, coat=.2); nt = m.node_tree; tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); a = nt.nodes.new("ShaderNodeMath"); a.operation = "MULTIPLY_ADD"; a.inputs[1].default_value = 1.25; c = nt.nodes.new("ShaderNodeMath"); c.operation = "COMPARE"; c.inputs[1].default_value = .12; c.inputs[2].default_value = .062
    mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; ca, cb = [s for s in mx.inputs if s.type == "RGBA"][:2]; ca.default_value = (*srgb("#FF2E22"), 1); cb.default_value = (*srgb("#FFEBD0"), 1); nt.links.new(tc.outputs["Object"], sp.inputs[0]); nt.links.new(sp.outputs["X"], a.inputs[0]); nt.links.new(sp.outputs["Z"], a.inputs[2]); nt.links.new(a.outputs[0], c.inputs[0]); nt.links.new(c.outputs[0], mx.inputs["Factor"]); nt.links.new(next(s for s in mx.outputs if s.type == "RGBA"), bs(m).inputs["Base Color"]); return m
TORSO = empty("TORSO"); sup("jersey", .3, .19, .4, kit_mat(), 2.7, TORSO, (0, 0, -.3), 36, 22); PELV = sup("shorts", .235, .175, .17, M["cream"], 2.6)
ARM, LEG = [], []
for s in (-1, 1):
    U = capsule("upper", .078, .072, .34, M["skin"]); sl = capsule("sleeve", .108, .1, .16, M["kit"], U); arm_b = None
    if s > 0: q = capsule("band", .112, .11, .035, M["gold"], U); q.location = (0, 0, .07); q.scale = (1, 1, .4)
    Fo = capsule("fore", .072, .058, .34, M["skin"]); cu = capsule("cuff", .073, .07, .05, M["white"], Fo); cu.location = (0, 0, .25)
    H = empty("hand"); sup("palm", .095, .1, .05, M["lime"], 2.8, H, (0, -.05, 0)); sup("patch", .055, .06, .02, M["white"], 2.4, H, (0, -.05, .04))
    for i in range(4): f = capsule("finger", .034, .032, .105, M["lime"], H, 14, 5); f.location = ((i - 1.5) * .054, -.12, -.008); f.rotation_euler = (math.pi / 2, 0, (i - 1.5) * .2)
    th = capsule("thumb", .034, .03, .075, M["lime"], H, 14, 5); th.location = (-s * .075, -.045, -.005); th.rotation_euler = (math.pi / 2, 0, -s * .95); ARM.append((s, U, Fo, H))
    T = capsule("thigh", .088, .075, .32, M["skin"]); sl = capsule("leg", .118, .112, .14, M["cream"], T); Sh = capsule("shin", .075, .06, .32, M["kit"]); B = empty("boot"); sup("shoe", .078, .13, .075, M["white"], 2.6, B, (0, -.03, 0)); box("sole", .15, .27, .03, M["lime"], (0, -.03, -.07), .012, B); LEG.append((s, T, Sh, B))
def football():
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1); bmesh.ops.bevel(bm, geom=list(bm.verts), offset=33.333, offset_type="PERCENT", segments=1, affect="VERTICES"); 
    for f in bm.faces: f.material_index = 1 if len(f.verts) == 5 else 0; f.smooth = True
    ins = bmesh.ops.inset_individual(bm, faces=list(bm.faces), thickness=.035, depth=0); [setattr(f, "material_index", 2) for f in ins["faces"]]
    bmesh.ops.triangulate(bm, faces=list(bm.faces)); bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=3, use_grid_fill=True)
    for v in bm.verts: v.co = v.co.normalized() * .19
    me = bpy.data.meshes.new("ball"); bm.to_mesh(me); [me.materials.append(x) for x in (M["white"], M["black"], M["dark"])]; return link(bpy.data.objects.new("ball", me))
BALL = football()

# ---- pose as a function of time: h height, x lean, c hands together
K = [(-1, 1, 0, 0, "io")]; key = lambda *a: K.append(a + (("io",) if len(a) == 4 else ()))
for n in NOTES:
    t, d, xs = n["t"], BEAT, {"L": -1, "R": 1}.get(n["k"], 0); pre = t - .72 * d
    if K[-1][0] < pre: key(pre, 1, 0, 0)
    key(t, 0, xs, 0, "in")
    if n.get("clap"): key(t + .16 * d, 0, 0, 0); key(t + d, 1.72, 0, 1, "out"); key(t + 1.45 * d, 1, 0, 0, "in")
    elif n.get("hold"): e = t + n["hold"]; key(t + .1, .06, 0, 0); key(e - .1, .03, 0, 0, "lin"); key(e + .22, .5, 0, 0); key(e + .5, 1.06, 0, 0, "out"); key(e + .62, 1, 0, 0)
    else: key(t + .14 * d, .02, xs, 0); key(t + .9 * d, 1, 0, 0, "out")
key(FIN + .32, 1, 0, 0); key(FIN + .56, -.42, 0, 0, "in"); key(FIN + .7, -.2, 0, 0, "out"); key(FIN + .86, -.36, 0, 0); key(99, -.36, 0, 0)
EA = dict(io=lambda k: 2 * k * k if k < .5 else 1 - 2 * (1 - k) ** 2, lin=lambda k: k, out=lambda k: 1 - (1 - k) ** 2.2); EA["in"] = lambda k: k ** 1.8
def body(t):
    i = next(i for i in range(1, len(K)) if K[i][0] > t); a, b = K[i - 1], K[i]; k = EA[b[4]](clamp((t - a[0]) / max(1e-4, b[0] - a[0]))); return [lerp(a[j], b[j], k) for j in (1, 2, 3)]
HN = NOTES[-1]; H0, H1 = HN["t"], HN["t"] + HN["hold"]
strain = lambda t: sm(H0, H0 + .3, t) * (1 - sm(H1 + .3, H1 + .5, t)) * (.5 + .5 * clamp((t - H0) / (H1 - H0)))
LASTQ = {}
def setq(o, q):
    p = LASTQ.get(o.name); q = q.copy()
    if p and p.dot(q) < 0: q.negate()
    LASTQ[o.name] = q; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = q
def bone(o, a, b): o.location = a; setq(o, (b - a).to_track_quat("Z", "Y"))
def ik(a, b, l1, l2, hint):
    d = b - a; D = clamp(d.length, .02, l1 + l2 - .002); u = d.normalized(); q = (l1 * l1 - l2 * l2 + D * D) / (2 * D); p = (hint - u * hint.dot(u)).normalized(); return a + u * q + p * math.sqrt(max(0, l1 * l1 - q * q))
def CAMP(t): camera(t); return cam.location
def pose(t):
    h, x, c = body(t); st = strain(t); tr = st * .008 * math.sin(t * 63) + st * .005 * math.sin(t * 101); lift = max(0, h - 1); end = t - FIN; sx = x * .3 + tr; sz = lerp(.245, .64, h) if h >= 0 else .245 + h * .16; sz += tr * .5; sh = V((sx, .06, sz)); hp = V((sx * .5, .7, .1 + (sz - .1) * .6 + lift * .12)); ax = (sh - hp).normalized()
    TORSO.location = sh; rt = V((1, -.35 * x * .4, 0)).normalized(); up = ax; fw = up.cross(rt).normalized(); rt = fw.cross(up); setq(TORSO, Matrix((rt, fw * 1, up)).transposed().to_quaternion())
    PELV.location = hp; setq(PELV, TORSO.rotation_quaternion); hc = sm(.3, .95, c)
    for s, U, Fo, H in ARM:
        a = sh + rt * s * .27 + V((0, 0, .0)); fl = V((s * .52, -.02, .075)); cl = V((sx * .3 + s * .1, -.47, sz - .3)); w = fl.lerp(cl, hc) + V((0, -.12, 0)) * math.sin(hc * math.pi) * .6; el = ik(a, w, .34, .34, V((s * 1, .75, .55 - .9 * hc))); bone(U, a, el); bone(Fo, el, w)
        H.location = w + V((0, -.01, -.025 * (1 - hc))); q0 = Euler((0, 0, s * .22)).to_quaternion(); y_ = V((s * .22, .2, -1)).normalized(); z_ = V((s * .62, -.78, 0)); z_ = (z_ - y_ * z_.dot(y_)).normalized(); q1 = Matrix((y_.cross(z_), y_, z_)).transposed().to_quaternion(); setq(H, q0.slerp(q1, hc))
    for s, T, Sh, B in LEG: a = hp + V((s * .115, .06, -.02)); w = V((s * .24 + sx * .1, 1.32, .16 + lift * .05)); kn = ik(a, w, .32, .32, V((s * .7, 0, -.6 + .9 * clamp(1 - h)))); bone(T, a, kn); bone(Sh, kn, w); B.location = w + V((0, .02, -.06)); setq(B, Euler((-1.0, 0, s * .15)).to_quaternion())
    hl = body(t - .04)[0]; hz = (lerp(.245, .64, hl) if hl >= 0 else .245 + hl * .16); v = (body(t + .02)[0] - body(t - .02)[0]) / .04; HEAD.location = V((sx * 1.1 + tr, -.2, max(.33, hz + .255) + tr)); setq(HEAD, Euler((-.12 - .05 * clamp(v * .25, -1, 1) - (.16 if end > .5 else 0), x * .1, x * -.08 + .75 * math.atan2(CAMP(t).x - sx, .2 - CAMP(t).y))).to_quaternion()); sq = clamp(v * .012, -.05, .05); HEAD.scale = (1.06 - sq, 1.06 - sq, 1.06 + sq)
    squeeze = (st > .3 or 0 < end < .95); EYES.scale = (1, 1, .08 if (t % 2.3) > 2.2 and not squeeze and t < FIN else 1); grin = end > .95
    for o, on in ((EYES, not squeeze), (SQ, squeeze), (GRIT, not grin and t > .9), (GRIN, grin or t <= .9)): show(o, on)
    for p, s in PUP: p.location = V((s * .118 + .022, EY - .066, .035 + .008))
    for b, s in BROW: an = (.42 + .18 * st) if not grin and t > .9 else -.12; b.location = V((s * .13, EY - .035, .15 - (.022 if not grin and t > .9 else -.035))); b.rotation_euler = (0, s * -an, 0)
    k = clamp((t - 2) / 5)
    for i, o in enumerate(SWEAT): ph = (t * .6 + i * .29) % 1; X = (-.25, .26, -.2, .22)[i]; o.location = V((X, -.235 + abs(X) * .1, .12 - ph * .24)); z = (1 if i < k * 5 else 0) * sm(0, .15, ph) * (1 - sm(.8, 1, ph)); o.scale = (max(z, .001),) * 3
def show(o, on):
    for ch in o.children_recursive: ch.hide_render = not on

# ------------------------------------------------------------------ camera, light, words
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); S.collection.objects.link(cam); S.camera = cam; cam.data.sensor_width = 36; cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 1.1
#        t     position            look               lens
CAM = [(0.0, (-1.75, -3.5, .36), (.62, .9, 1.02), 25), (1.25, (.92, -4.75, 1.42), (.98, .6, .86), 38), (5.3, (1.12, -4.45, 1.36), (1.0, .6, .84), 38), (5.75, (.42, -2.55, .72), (.30, 0, .50), 40), (7.15, (.30, -2.2, .66), (.27, 0, .49), 40), (7.75, (.95, -4.7, 1.3), (1.0, .6, .84), 38), (10.0, (.80, -4.45, 1.22), (.98, .6, .84), 38)]
def camera(t):
    i = next((i for i in range(1, len(CAM)) if CAM[i][0] > t), len(CAM) - 1); a, b = CAM[i - 1], CAM[i]; u = clamp((t - a[0]) / (b[0] - a[0])); k = (1 - (1 - u) ** 3) if i == 1 else u if i in (2, 4, 6) else sm(0, 1, u)
    p, l = V(a[1]).lerp(V(b[1]), k), V(a[2]).lerp(V(b[2]), k); hit = max((math.exp(-(t - q) * 13) for q in HITS if q <= t), default=0); p.z += .02 * hit * math.sin(t * 90); cam.location = p; setq(cam, (l - p).to_track_quat("-Z", "Y")); cam.data.lens = lerp(a[3], b[3], k); cam.data.dof.focus_distance = (V((0, -.35, .6)) - p).length
HITS = [n["t"] for n in NOTES] + [n["t"] + BEAT for n in NOTES if n.get("clap")] + [FIN + .56]
def area(name, loc, look, size, e, col): d = bpy.data.lights.new(name, "AREA"); d.size = size; d.energy = e; d.color = col; o = link(bpy.data.objects.new(name, d)); o.location = loc; o.rotation_euler = (V(look) - V(loc)).to_track_quat("-Z", "Y").to_euler(); return d
KEY = area("key", (-2.6, -4.2, 4.6), (0, 0, .5), 1.8, 330, (1, .93, .84)); FILL = area("fill", (3.6, -4.4, 2.2), (.6, 0, .5), 2.4, 60, (.6, .72, 1)); RL = area("rimL", (-3.2, 3.4, 3.4), (0, .2, .6), 1.6, 420, (.25, .5, 1)); RR = area("rimR", (3.4, 3.8, 3.4), (0, .2, .6), 1.6, 420, (1, .35, .6)); CR = area("crowdL", (0, 1.5, 9), (0, 14, 3), 9, 620, (.6, .7, 1))
W = bpy.data.worlds.new("w"); S.world = W; W.use_nodes = True; bg = next(n for n in W.node_tree.nodes if n.type == "BACKGROUND"); bg.inputs[0].default_value = (*srgb("#101A52"), 1); bg.inputs[1].default_value = .4
em = lambda n, c, e=1.6: mat("tx" + n, c, .35, emit=e)
WORDS = []   # (object, start, end, anchor, size-in)   anchor: world position, or camera-space when "cam"
tw = em("w", "#FFFFFF", .75); ty = em("y", "#FFB400", .7); P = V((LX - .04, .5, 1.58))
WORDS += [(text("hook", TX["hook"], .58, tw), 0, 1.05, P)]
seq = [(n["t"], n["k"] if not n.get("hold") else "D") for n in NOTES] + [(n["t"] + BEAT, "C") for n in NOTES if n.get("clap")]; seq.sort(); pt = 1.05
for t, k in seq: WORDS.append((text("cue" + k, TX[k], .64, em("c" + k + str(t), COL[k], .8)), pt, t + .12, P)); pt = t + .12
WORDS.append((text("hold", TX["H"], .25, em("h", COL["H"], 1.0)), H0 + .12, H1 + .12, "cam"))
for i, n in enumerate(NOTES[:-1]): WORDS.append((text("n%d" % n["n"], str(n["n"]), .62, tw), n["t"], NOTES[i + 1]["t"], V((1.02, .75, 1.13))))
WORDS += [(text("e1", TX["end1"], .46, tw), FIN + .1, 99, V((LX - .02, .3, 1.42))), (text("e2", TX["end2"], .46, tw), FIN + .2, 99, V((LX - .02, .3, 1.02))), (text("e3", TX["cta"], .54, ty), FIN + .75, 99, V((LX + .05, .1, .5)))]
CONF = []; cm = [mat("cf%d" % i, c, .5, emit=.5) for i, c in enumerate(["#FFB90F", "#FF2A86", "#12B4FF", "#6BEA2A", "#FFFFFF"])]
for i in range(130): CONF.append((box("cf", .075, .045, .004, cm[i % 5]), random.uniform(-2.2, 4.4), random.choice((random.uniform(-2.2, -1.5), random.uniform(.7, 3.4), random.uniform(.7, 3.4))), random.uniform(2.2, 4.2), random.uniform(1.0, 1.9), random.uniform(0, 6), random.uniform(3, 9)))
FXR = [mesh("fx", *ring(1, .035), mat("fx%d" % i, COL[k], .5, emit=3), smooth=False) for i, (t, k) in enumerate(seq)]

def key_all(objs, f):
    for o in objs:
        o.keyframe_insert("location", frame=f); o.keyframe_insert("rotation_quaternion" if o.rotation_mode == "QUATERNION" else "rotation_euler", frame=f); o.keyframe_insert("scale", frame=f)
def frame(f):
    t = (f - 1) / FPS; pose(t); camera(t); mv = [HEAD, TORSO, PELV, BALL, cam, LANE] + [o for a in ARM + LEG for o in a[1:]] + [b for b, _ in BROW] + [p for p, _ in PUP] + SWEAT + [EYES]
    bt = (t / BEAT) % 1; hop = math.sin(bt * math.pi); clapj = sum(1 for n in NOTES if n.get("clap") and n["t"] + BEAT <= t < n["t"] + 2 * BEAT); BALL.location = V((.95, -.05, .19 + hop * (.07 + .22 * clapj))); BALL.rotation_euler = (t * 1.2, .4, t * 1.9)
    for i, o in enumerate(CROWD): o.location = V((0, 0, .16 * max(0, math.sin((t / BEAT + i / 3) * math.pi * 1.0)) ** 2 * (1 + sm(FIN, FIN + .3, t)))); mv.append(o)
    LANE.location.z = -1.2 * sm(H1 + .5, H1 + 1.0, t) if t > 6 else 0
    for o, lab, tn, hold, L, x in TILES:
        y0 = PAD + (tn - t) * SPEED; near = max(PAD, y0) if hold else y0; far = y0 + L if hold else y0; on = (0 < tn - t if not hold else t < tn + hold) and near < PAD + 8.8; far = min(far, PAD + 8.9)
        if hold: ln = max(.02, far - near); o.location = V((x, near + ln / 2, .18)); o.scale = (1, ln / L, 1)
        else: o.location = V((x, near + .15, .18))
        lab.location = V((x, near + (.18 if hold else .22), .36)); lab.scale = (1, 1, 1); o.hide_render = not on; [setattr(c, "hide_render", not on or tn - t < -.02) for c in lab.children]; mv += [o, lab]
        for q in [o] + list(lab.children): q.keyframe_insert("hide_render", frame=f)
    for i, o in enumerate(BL): y = PAD + ((i * BEAT - t) % (20 * BEAT)) * SPEED; o.location = V((LX, y, .112)); o.hide_render = y > PAD + 8.8; o.keyframe_insert("hide_render", frame=f); mv.append(o)
    for k in "LDR":                                               # pads flash on a hit
        e = max([math.exp(-(t - q) * 8) for q, kk in seq if q <= t and (kk == k or kk == "C")] + [0]) ; e = max(e, 1.0 if H0 <= t < H1 else 0); b = bs(PADS[k + "i"]).inputs["Emission Strength"]; b.default_value = .1 + 1.3 * e; b.keyframe_insert("default_value", frame=f)
    st = sm(H0, H0 + .2, t) * (1 - sm(H1 + .2, H1 + .45, t)); win = sm(FIN, FIN + .25, t); red = (1, .06, .08); gold = (1, .72, .2)
    for d, c0, e0 in ((RL, (.25, .5, 1), 420), (RR, (1, .35, .6), 420), (CR, (.6, .7, 1), 620)): d.color = mixc(mixc(c0, red, st), gold, win); d.energy = e0 * (1 + .5 * st + .25 * win + .22 * math.exp(-bt * 4)); d.keyframe_insert("color", frame=f); d.keyframe_insert("energy", frame=f)
    KEY.color = mixc((1, .93, .84), (1, .5, .42), st * .75); KEY.energy = 330 * (1 - .3 * st); KEY.keyframe_insert("color", frame=f); KEY.keyframe_insert("energy", frame=f)
    lc = bs(led).inputs["Emission Color"]; lc.default_value = (*mixc(mixc(srgb("#2E7BFF"), srgb("#FF1022"), st), srgb("#FF9500"), win), 1); lc.keyframe_insert("default_value", frame=f)
    cm_ = Matrix.LocRotScale(cam.location, cam.rotation_quaternion, None)
    for o, a, b, an in WORDS:
        on = a <= t < b; e = t - a; s = 1 + .32 * math.exp(-e * 15) if on else 1
        if an == "cam": o.location = cm_ @ V((.42, .27, -1.9)); q = cam.rotation_quaternion @ Euler((-math.pi / 2, 0, 0)).to_quaternion(); setq(o, q); s *= 1 + .04 * math.sin(t * 40) * st
        else: o.location = an + (V((.3, 0, .34)) * (1 - sm(0, .95, t)) + V((0, 0, .1)) if o.name == "hook" else V((0, 0, 0)))
        if o.name == "e3" and on: s *= 1 + .05 * math.exp(-bt * 5)
        o.scale = (s,) * 3
        for c in o.children: c.hide_render = not on; c.keyframe_insert("hide_render", frame=f)
        mv.append(o)
    for i, o in enumerate(FXR): tn, k = seq[i]; e = (t - tn) / .55; on = 0 <= e < 1; o.location = V((-.25 if k == "L" else .25 if k == "R" else 0, .25, .012 + i * .001)); r_ = .35 + 1.5 * (1 - (1 - clamp(e)) ** 2); o.scale = (r_, r_ * .9, 1); o.hide_render = not on; o.keyframe_insert("hide_render", frame=f); b = bs(o.data.materials[0]).inputs["Emission Strength"]; b.default_value = 4 * (1 - clamp(e)) ** 2; b.keyframe_insert("default_value", frame=f); mv.append(o)
    for o, x, y, z0, vz, ph, sp in CONF: e = t - FIN; o.hide_render = e < 0; o.keyframe_insert("hide_render", frame=f); z = z0 + 1.2 - max(0, e) * vz; o.location = V((x + .14 * math.sin(e * 3 + ph), y, z if z > .01 else .01)); o.rotation_euler = (ph + e * sp, ph * 2 + e * sp * .7, ph) if z > .01 else (0, 0, ph); mv.append(o)
    for g in (EYES, SQ, GRIT, GRIN):
        for c in g.children_recursive: c.keyframe_insert("hide_render", frame=f)
    cam.data.keyframe_insert("lens", frame=f); cam.data.dof.keyframe_insert("focus_distance", frame=f); key_all(mv, f)

if "--stills" in argv:
    fr = [int(x) for x in arg("--stills").split(",")]; os.makedirs(os.path.join(HERE, "out/stills"), exist_ok=True); import time
    for f in fr:
        for g in (f - 1, f, f + 1): frame(g)
        S.frame_set(f); S.render.filepath = os.path.join(HERE, "out/stills/s_%04d.png" % f); t0 = time.time(); bpy.ops.render.render(write_still=True); print("STILL", f, round(time.time() - t0, 1), "s", flush=True)
elif "--render" in argv or "--save" in argv:
    for f in range(0, TOTAL + 2): frame(f)
    if "--save" in argv: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(arg("--save"))); sys.exit()
    S.frame_start, S.frame_end = int(arg("--from", 1)), int(arg("--to", TOTAL)); S.frame_step = int(arg("--step", 1)); S.render.use_overwrite = False; S.render.use_placeholder = False
    S.render.image_settings.file_format = "JPEG"; S.render.image_settings.quality = 96; S.render.filepath = os.path.join(HERE, "out/frames/f_####"); bpy.ops.render.render(animation=True)
