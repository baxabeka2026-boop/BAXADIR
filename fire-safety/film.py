"""Realistic cut of the fire-safety lesson (9:16, 24 fps). update(f) places everything for frame f, so any frame renders alone.
  HUMANS=dir python film.py --stills 10,200 [--scale 100] [--samples 12]   |   --render --dir D --from a --to b --step s   |   --anchors
Before: humans_prep.py (people), tex.py (textures), firesim.py tree|tree2|small|smoke (flames). People: Microsoft Rocketbox (MIT)."""
import json, math, os, random, sys, time
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector as V
from bpy_extras.object_utils import world_to_camera_view
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as K
from kit import mat, box, ball, cyl, lathe, torus, cable, recable, text, empty, inp, lin, from_bm, link
bpy.ops.wm.read_factory_settings(use_empty=True)
import human as HU
from human import Human

HERE = K.HERE; TL = json.load(open(os.path.join(HERE, "timeline.json"), encoding="utf-8")); FPS = TL["fps"]; N = TL["frames"]; SH = TL["shots"]; WORDS = TL["words"]
A = sys.argv; arg = lambda k, d=None: A[A.index(k) + 1] if k in A else d
clamp = lambda x, a=0., b=1.: max(a, min(b, x)); ease = lambda u: (lambda x: x * x * x * (x * (x * 6 - 15) + 10))(clamp(u)); mix = lambda a, b, u: a + (b - a) * u
vmix = lambda a, b, u: V(a).lerp(V(b), u)
def pop(u): u = clamp(u); return 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2 if u < 1 else 1
def word(w, n=0): return [q for q in WORDS if q["w"].strip(".,!?:").lower() == w.lower()][n]["s"]
START = {s["id"]: s["a"] / FPS for s in SH}; VIS = HU.lipsync(WORDS, N, FPS, TL["mouth"]); sc = bpy.context.scene; pi = math.pi
SETS = {}
class Set:
    def __init__(s, name): s.name = name
    def __enter__(s): s.n = set(bpy.data.objects.keys()); return s
    def __exit__(s, *a): SETS.setdefault(s.name, []).extend(o for o in bpy.data.objects if o.name not in s.n)
LIGHTS = {}
def light(name, kind, loc, look=None, size=1, color="#ffffff", spot=None, blend=.6):
    d = bpy.data.lights.new(name, kind); o = link(bpy.data.objects.new(name, d)); o.location = loc; d.color = lin(color)[:3]; d.energy = 0
    if kind == "AREA": d.size = size
    else: d.shadow_soft_size = size
    if kind == "SPOT": d.spot_size = math.radians(spot or 60); d.spot_blend = blend
    if look: o.rotation_euler = (V(look) - V(loc)).to_track_quat("-Z", "Y").to_euler()
    LIGHTS[name] = o; return o

# ================================================================== materials with texture, bump and uneven roughness
_IM = {}
def image(n, data=True):
    if n not in _IM: _IM[n] = bpy.data.images.load(os.path.join(K.TEX, n + ".png")); _IM[n].colorspace_settings.name = "Non-Color" if data else "sRGB"
    return _IM[n]
def pbr(name, color="#888888", rough=.6, tex=None, uv=(1, 1), bump=None, bstr=.2, buv=None, noise=None, smudge=0, tint=None, **k):
    """noise=(scale, strength, detail): procedural bump in object space"""
    m = mat(name, color, rough, **k); nt = m.node_tree; b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); tc = nt.nodes.new("ShaderNodeTexCoord"); new = nt.nodes.new; ln = nt.links.new
    def mp(s, src="UV"): q = new("ShaderNodeMapping"); q.inputs["Scale"].default_value = (*s, 1) if len(s) == 2 else s; ln(tc.outputs[src], q.inputs[0]); return q.outputs[0]
    if tex:
        t = new("ShaderNodeTexImage"); t.image = image(tex, False); ln(mp(uv), t.inputs[0]); c = t.outputs[0]
        if tint: x = new("ShaderNodeMix"); x.data_type = "RGBA"; x.blend_type = "MULTIPLY"; x.inputs[0].default_value = 1; q = [i for i in x.inputs if i.type == "RGBA"]; ln(c, q[0]); q[1].default_value = lin(tint); c = next(o for o in x.outputs if o.type == "RGBA")
        ln(c, b.inputs["Base Color"])
    h = None
    if bump: t = new("ShaderNodeTexImage"); t.image = image(bump); ln(mp(buv or uv), t.inputs[0]); h = t.outputs[0]; dist = .004
    if noise: q = new("ShaderNodeTexNoise"); q.inputs["Scale"].default_value = noise[0]; q.inputs["Detail"].default_value = noise[2] if len(noise) > 2 else 4; ln(tc.outputs["Object"], q.inputs["Vector"]); h = q.outputs[0]; bstr = noise[1]; dist = noise[3] if len(noise) > 3 else .02
    if h: q = new("ShaderNodeBump"); q.inputs["Strength"].default_value = bstr; q.inputs["Distance"].default_value = dist; ln(h, q.inputs["Height"]); ln(q.outputs[0], b.inputs["Normal"])
    if smudge: t = new("ShaderNodeTexImage"); t.image = image("smudge"); ln(mp((uv[0] * .7, uv[1] * .7)), t.inputs[0]); r = new("ShaderNodeMapRange"); r.inputs[3].default_value = max(.03, rough - smudge); r.inputs[4].default_value = min(1, rough + smudge); ln(t.outputs[0], r.inputs[0]); ln(r.outputs[0], b.inputs["Roughness"])
    return m
floorm = pbr("floorm", "#7a4a28", .34, "floor", (3.5, 3.5), "floor_h", .35, smudge=.14, coat=.12); wallm = pbr("wallm", "#cdbf9f", .82, "wallp", (4.6, 2.8), "wallp_h", .18); sidew = pbr("sidew", "#cdbf9f", .82, "wallp", (5.6, 2.8), "wallp_h", .18)
trim = pbr("trimm", "#e9e4d8", .42, noise=(60, .04)); ceilm = pbr("ceilm", "#e6e1d6", .9, noise=(14, .08)); black = pbr("blackm", "#141519", .38, noise=(220, .05, 2, .002)); dgrey = mat("dgrey", "#2b2d31", .42); steel = mat("steelm", "#b9bdc2", .26, .95); brass = pbr("brassm", "#b98a35", .24, metal=1, smudge=.1); white = pbr("whitep", "#e8e4da", .36, noise=(300, .03, 2, .001)); wmat = mat("wmat", "#f4f1ea", .5); inkm = mat("inkm", "#141210", .4); redm = mat("redm", "#a3161f", .4)

def soft(size, loc, m, parent=None, rot=None, puff=.12, name="cushion"):
    """cushion or pillow: rounded box that bulges in the middle"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=9, use_grid_fill=True); uv = bm.loops.layers.uv.new(); a, b, c = [q / 2 for q in size]
    for v in bm.verts:
        x, y, z = v.co; rr = lambda p, q: (1 - max(abs(p), abs(q)) ** 6 * .22); v.co = (x * a * rr(y, z), y * b * rr(x, z), z * c * (.55 + .45 * (1 - abs(x) ** 3) ** .5 * (1 - abs(y) ** 3) ** .5 + puff * (1 - x * x) * (1 - y * y)))
    for f in bm.faces:
        for l in f.loops: l[uv].uv = (l.vert.co.x / size[0] + .5, l.vert.co.y / size[1] + .5 + l.vert.co.z)
    o = from_bm(bm, name, m, parent, loc)
    if rot: o.rotation_euler = rot
    return o
def tris(name, co, m, tint=None, parent=None):
    """mesh of loose triangles from an (n*3, 3) array"""
    n = len(co); me = bpy.data.meshes.new(name); me.vertices.add(n); me.loops.add(n); me.polygons.add(n // 3); me.vertices.foreach_set("co", co.astype(np.float32).ravel()); me.loops.foreach_set("vertex_index", np.arange(n, dtype=np.int32)); me.polygons.foreach_set("loop_start", np.arange(0, n, 3, dtype=np.int32)); me.update(calc_edges=True); me.materials.append(m)
    if tint is not None: me.color_attributes.new("tint", "FLOAT_COLOR", "POINT").data.foreach_set("color", tint.astype(np.float32).ravel())
    return link(bpy.data.objects.new(name, me), parent)

# ================================================================== artificial tree: PVC needles on wire twigs, glass baubles, LED string, tinsel
TREE_H, TREE_R = 1.8, .64
trad = lambda z: TREE_R * np.clip(1 - (z - .24) / (TREE_H - .26), 0, 1) ** .88 + .05
def needles_mat():
    m = bpy.data.materials.new("needles"); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Roughness"].default_value = .42; new, ln = nt.nodes.new, nt.links.new
    at = new("ShaderNodeAttribute"); at.attribute_name = "tint"; mx = new("ShaderNodeMix"); mx.data_type = "RGBA"; burn = new("ShaderNodeValue"); burn.outputs[0].default_value = 0; q = [i for i in mx.inputs if i.type == "RGBA"]; q[1].default_value = lin("#120a06"); ln(at.outputs["Color"], q[0]); ln(burn.outputs[0], mx.inputs[0]); ln(next(o for o in mx.outputs if o.type == "RGBA"), b.inputs["Base Color"])
    tc = new("ShaderNodeTexCoord"); no = new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 9; ln(tc.outputs["Object"], no.inputs["Vector"]); r = new("ShaderNodeMapRange"); r.inputs[1].default_value = .5; r.inputs[2].default_value = .75; r.inputs[4].default_value = 4; ln(no.outputs[0], r.inputs[0]); mu = new("ShaderNodeMath"); mu.operation = "MULTIPLY"; ln(r.outputs[0], mu.inputs[0]); ln(burn.outputs[0], mu.inputs[1]); ln(mu.outputs[0], b.inputs["Emission Strength"]); b.inputs["Emission Color"].default_value = lin("#ff8420"); m.cycles.emission_sampling = "NONE"
    return m, burn.outputs[0]
def real_tree(loc, seed=3, scale=1.0, dress=True, dens=300, tiers=21):
    r = np.random.default_rng(seed); R = empty(loc, name="tree"); R.scale = (scale,) * 3; seg = []                    # twigs: (start, end)
    for k in range(tiers):
        u = k / (tiers - 1); z = .27 + u * (TREE_H - .36); rad = float(trad(z)); nb = int(round(17 - 10.5 * u)); off = r.uniform(0, 6)
        for j in range(nb):
            a = off + 2 * pi * (j + r.uniform(-.18, .18)) / nb; L = rad * r.uniform(.88, 1.08); d = np.array([math.cos(a), math.sin(a), 0]); sd = np.array([-d[1], d[0], 0]); pt = lambda s: d * L * s + np.array([0, 0, z + L * (.16 * s - .30 * s * s) + r.uniform(-.004, .004)])
            P = [pt(s) for s in np.linspace(.12, 1, 7)]; seg += list(zip(P, P[1:]))
            for s in (.34, .48, .62, .75, .88):
                for q in (-1, 1): p0 = pt(s); l = L * (.42 - .22 * s) + .045; e = p0 + (d * r.uniform(.55, .85) + sd * q * r.uniform(.6, .9) + np.array([0, 0, r.uniform(-.12, .3)])) * l; seg.append((p0, e))
    seg.append((np.array([0, 0, TREE_H - .22]), np.array([0, 0, TREE_H - .01]))); S = np.array(seg); L = np.linalg.norm(S[:, 1] - S[:, 0], axis=1); n = np.maximum(3, (L * dens).astype(int)); ix = np.repeat(np.arange(len(S)), n); M = len(ix); t = r.random(M)[:, None]; ax = (S[:, 1] - S[:, 0])[ix] / L[ix][:, None]; p = S[ix, 0] * (1 - t) + S[ix, 1] * t
    v = r.standard_normal((M, 3)); v -= ax * (v * ax).sum(1, keepdims=True); v /= np.linalg.norm(v, axis=1, keepdims=True); dr = v * .8 + ax * r.uniform(.3, .75, M)[:, None]; dr /= np.linalg.norm(dr, axis=1, keepdims=True); w = np.cross(dr, r.standard_normal((M, 3))); w /= np.linalg.norm(w, axis=1, keepdims=True); ln = r.uniform(.022, .036, M)[:, None]; W = .00125 * (300 / dens) ** .5
    co = np.stack([p - w * W, p + w * W, p + dr * ln], 1).reshape(-1, 3); g = np.array([lin(c) for c in ("#1c4a2b", "#255c35", "#17402a", "#2f6b3c", "#3d7a45")])[r.integers(0, 5, M)]; dp = np.clip(np.hypot(p[:, 0], p[:, 1]) / trad(p[:, 2]), .25, 1.05); g = g * (.35 + .75 * dp)[:, None]; g[:, 3] = 1; tint = np.stack([g, g, g * [1.5, 1.4, 1.3, 1]], 1).reshape(-1, 4)
    nm, burn = needles_mat(); nd = tris("needles", co, nm, tint, R); wd = mat("trunkm", "#2c2018", .8); cyl(.018, TREE_H - .1, (0, 0, TREE_H / 2), wd, R, .008, 10); st = mat("standm", "#1d2a20", .4, .5)
    for a in range(3): box((.52, .03, .022), (0, 0, .035), st, R, .006, rot=(0, 0, a * pi / 3))
    cyl(.028, .2, (0, 0, .13), st, R); T = {"root": R, "needles": nd, "burn": burn, "co": co.astype(np.float32), "tint": tint.astype(np.float32), "bm": [], "bulbs": [], "balls": []}
    if not dress: return T
    gl = [mat("gl%d" % i, c, .07, .55, coat=1) for i, c in enumerate(("#a8101c", "#c8962e", "#8b0f1a", "#b9bcc4", "#1d4a86"))]; gold = mat("capg", "#c9a24a", .3, 1)
    for i in range(46):
        u = (i + .5) / 46; z = .30 + u ** 1.12 * (TREE_H - .52); a = i * 2.39996 + r.uniform(-.2, .2); rr = float(trad(z)) * r.uniform(.86, .98); s = r.uniform(.024, .038) * (1.1 - .3 * u); q = (rr * math.cos(a), rr * math.sin(a), z - .05 - s - .1 * float(trad(z))); T["balls"].append(ball(s, q, gl[i % 5], R, seg=24)); cyl(s * .22, s * .3, (q[0], q[1], q[2] + s * 1.05), gold, R, seg=10)
    path = []; M2 = 330                                                                                  # LED string
    for i in range(M2): u = i / (M2 - 1); z = .32 + u ** 1.05 * (TREE_H - .44); a = u * 9 * 2 * pi; rr = float(trad(z)) * (.93 + .05 * math.sin(i * 2.1)); path.append(V((rr * math.cos(a), rr * math.sin(a), z - .16 * float(trad(z)) - .01 * math.sin(i * .9))))
    cable(path, .0022, mat("wirem", "#12331f", .5), R, 1, 5); T["wire0"] = path[0]; pal = ("#ffb35c", "#ff3020", "#ffc070", "#3a7bff", "#ffb35c", "#25c050")
    for c in range(6):
        bm = bmesh.new()
        for i in range(c, M2, 6): bmesh.ops.create_icosphere(bm, subdivisions=2, radius=.0068, matrix=Matrix.Translation(path[i] + V((path[i].x, path[i].y, 0)).normalized() * .008))
        mm = mat("led%d" % c, pal[c], .3, emit=pal[c], strength=14); T["bm"].append(inp(mm, "Emission Strength")); T["bulbs"].append(from_bm(bm, "leds", mm, R))
    m = 5200; u = np.sort(r.random(m)); z = .36 + u * (TREE_H - .56); a = u * 5.5 * 2 * pi + 1.3; rr = trad(z) * .97; c = np.stack([rr * np.cos(a), rr * np.sin(a), z - .12 * trad(z) - .035 * np.abs(np.sin(a * 3.5))], 1); d = r.standard_normal((m, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); w = np.cross(d, r.standard_normal((m, 3))); w /= np.linalg.norm(w, axis=1, keepdims=True); l = r.uniform(.014, .026, m)[:, None]
    T["tinsel"] = tris("tinsel", np.stack([c - w * .0012, c + w * .0012, c + d * l], 1).reshape(-1, 3), mat("tins", "#d9b25a", .2, 1), None, R)
    bm = bmesh.new(); pt = [((.11 if i % 2 == 0 else .046) * math.sin(i * pi / 5), (.11 if i % 2 == 0 else .046) * math.cos(i * pi / 5)) for i in range(10)]; f = [bm.verts.new((x, 0, zz)) for x, zz in pt]; c1, c2 = bm.verts.new((0, -.022, 0)), bm.verts.new((0, .022, 0))
    for i in range(10): bm.faces.new((f[i], f[(i + 1) % 10], c1)); bm.faces.new((f[(i + 1) % 10], f[i], c2))
    T["star"] = from_bm(bm, "star", mat("starm", "#d9a93f", .16, 1, emit="#ffb84a", strength=.5), R, (0, 0, TREE_H + .07), False); return T

# ================================================================== flames and smoke: simulated clips on camera-facing cards
class Card:
    def __init__(s, w, h, smoke_only=False, name="card"):
        me = bpy.data.meshes.new(name); me.from_pydata([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(); [setattr(uv.data[i], "uv", q) for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]
        m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); new, ln = nt.nodes.new, nt.links.new; s.tx = new("ShaderNodeTexImage"); s.tx.extension = "CLIP"; sp = new("ShaderNodeSeparateColor"); ln(s.tx.outputs[0], sp.inputs[0])
        def ma(op, a, b, cl=False): q = new("ShaderNodeMath"); q.operation = op; q.use_clamp = cl; [ln(v, q.inputs[i]) if hasattr(v, "links") else setattr(q.inputs[i], "default_value", v) for i, v in enumerate((a, b))]; return q.outputs[0]
        hv, sv = new("ShaderNodeValue"), new("ShaderNodeValue"); s.hv, s.sv = hv.outputs[0], sv.outputs[0]; heat = ma("MULTIPLY", sp.outputs[0], s.hv); r = new("ShaderNodeValToRGB"); el = r.color_ramp.elements; st = ((0, "#000000"), (.10, "#4a0d00"), (.26, "#d14a00"), (.45, "#ff7a05"), (.7, "#ffa31c"), (1, "#ffcf55")); el[0].position, el[0].color = 0, lin(st[0][1]); el[1].position, el[1].color = 1, lin(st[-1][1])
        for p, c in st[1:-1]: el.new(p).color = lin(c)
        ln(heat, r.inputs[0]); e = new("ShaderNodeEmission"); ln(r.outputs[0], e.inputs[0]); ln(ma("ADD", ma("MULTIPLY", ma("POWER", heat, 1.5), 4.6), .25) if not smoke_only else sv.outputs[0], e.inputs[1])
        sm = ma("MULTIPLY", sp.outputs[1], s.sv, True); tr = ma("MULTIPLY", ma("SUBTRACT", 1, ma("MULTIPLY", heat, 0 if smoke_only else .75, True)), ma("SUBTRACT", 1, sm)); t = new("ShaderNodeBsdfTransparent"); ln(tr, t.inputs[0]); ad = new("ShaderNodeAddShader"); ln(t.outputs[0], ad.inputs[0]); o = new("ShaderNodeOutputMaterial")
        se = new("ShaderNodeEmission"); s.sc = se.inputs[0]; s.sc.default_value = (.012, .010, .009, 1); ln(sm, se.inputs[1]); ad2 = new("ShaderNodeAddShader"); ln(ad.outputs[0], ad2.inputs[0]); ln(se.outputs[0], ad2.inputs[1])
        if smoke_only: ln(t.outputs[0], ad2.inputs[0])
        else: ln(e.outputs[0], ad.inputs[1])
        ln(ad2.outputs[0], o.inputs[0]); m.cycles.emission_sampling = "NONE"; me.materials.append(m); s.o = link(bpy.data.objects.new(name, me)); s.o.visible_shadow = s.o.visible_diffuse = False; s.o.hide_render = True
    CL = {}
    def set(s, seq, t, loc, I=1, smoke=1, flip=1, scale=1, tint=None):
        s.o.hide_render = I <= .01 and smoke <= .01
        if s.o.hide_render: return
        k = (seq, int(abs(t) * 24) % 100 + 1)
        if k not in Card.CL: im = bpy.data.images.load(os.path.join(HERE, "out", "fx", seq, f"{k[1]:04d}.png")); im.colorspace_settings.name = "Non-Color"; Card.CL[k] = im
        s.tx.image = Card.CL[k]; s.hv.default_value = 1.12 * I; s.sv.default_value = smoke; s.o.location = loc; d = V(CAM.location) - V(loc); s.o.rotation_euler = (0, 0, math.atan2(d.y, d.x) + pi / 2); s.o.scale = (flip * scale, 1, scale)
        if tint: s.sc.default_value = (*tint, 1)
class Haze:
    """rolling smoke layer: vertical card with moving 4D noise, denser toward the top"""
    def __init__(s, w, h, seed, name="haze", col=(.035, .026, .022)):
        me = bpy.data.meshes.new(name); me.from_pydata([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(); [setattr(uv.data[i], "uv", q) for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]
        m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); new, ln = nt.nodes.new, nt.links.new; tc = new("ShaderNodeTexCoord"); mp = new("ShaderNodeMapping"); mp.inputs["Location"].default_value = (seed * 3.1, seed, 0); s.loc = mp.inputs["Location"]; s.seed = seed; mp.inputs["Scale"].default_value = (1.0, 1, 1.7); ln(tc.outputs["Object"], mp.inputs[0]); no = new("ShaderNodeTexNoise"); no.noise_dimensions = "4D"; no.inputs["Scale"].default_value = 1.5; no.inputs["Detail"].default_value = 6; no.inputs["Roughness"].default_value = .58; no.inputs["Distortion"].default_value = .7; s.w = no.inputs["W"]; ln(mp.outputs[0], no.inputs["Vector"]); su = new("ShaderNodeSeparateXYZ"); ln(tc.outputs["UV"], su.inputs[0])
        def ma(op, a, b, cl=False): q = new("ShaderNodeMath"); q.operation = op; q.use_clamp = cl; [ln(v, q.inputs[i]) if hasattr(v, "links") else setattr(q.inputs[i], "default_value", v) for i, v in enumerate((a, b))]; return q.outputs[0]
        am = new("ShaderNodeValue"); s.am = am.outputs[0]; edge = ma("MULTIPLY", ma("MULTIPLY", ma("MULTIPLY", su.outputs[0], ma("SUBTRACT", 1, su.outputs[0])), 9, True), ma("POWER", ma("MULTIPLY", ma("SUBTRACT", 1, su.outputs[1]), 3.2, True), 1.5)); g = ma("POWER", su.outputs[1], 1.3); dn = ma("MULTIPLY", ma("MULTIPLY", ma("SUBTRACT", ma("ADD", no.outputs[0], ma("MULTIPLY", g, .55)), .62), 2.6, True), ma("MULTIPLY", s.am, edge), True); dn = ma("MULTIPLY", dn, ma("MULTIPLY", su.outputs[1], 3, True)); t = new("ShaderNodeBsdfTransparent"); ln(ma("SUBTRACT", 1, dn), t.inputs[0]); e = new("ShaderNodeEmission"); e.inputs[0].default_value = (*col, 1); s.col = e.inputs[0]; ln(ma("MULTIPLY", dn, ma("ADD", .35, no.outputs[0])), e.inputs[1]); ad = new("ShaderNodeAddShader"); ln(t.outputs[0], ad.inputs[0]); ln(e.outputs[0], ad.inputs[1]); o = new("ShaderNodeOutputMaterial"); ln(ad.outputs[0], o.inputs[0]); m.cycles.emission_sampling = "NONE"; me.materials.append(m); s.o = link(bpy.data.objects.new(name, me)); s.o.visible_shadow = s.o.visible_diffuse = False; s.o.hide_render = True
    def set(s, t, loc, am, col=None, rise=.25):
        s.o.hide_render = am <= .01
        if am <= .01: return
        s.o.location = loc; d = V(CAM.location) - V(loc); s.o.rotation_euler = (0, 0, math.atan2(d.y, d.x) + pi / 2); s.am.default_value = am; s.w.default_value = t * .35 + s.seed; s.loc.default_value = (s.seed * 3.1 + t * .06, s.seed, -t * rise)
        if col: s.col.default_value = (*col, 1)
cd = bpy.data.cameras.new("cam"); CAM = link(bpy.data.objects.new("cam", cd)); sc.camera = CAM; cd.sensor_fit = "VERTICAL"; cd.sensor_height = 36; cd.clip_start = .02
exec(open(os.path.join(HERE, "film_sets.py"), encoding="utf-8").read()); exec(open(os.path.join(HERE, "film_shots.py"), encoding="utf-8").read())
