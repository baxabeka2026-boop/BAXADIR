"""Small Blender kit for the fire-safety short: materials, meshes, people, tree, fire. No downloaded assets."""
import math, os, random
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector
from mathutils import noise as mnoise

V = Vector
HERE = os.path.dirname(os.path.abspath(__file__)); TEX = os.path.join(HERE, "out", "tex")
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"


def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)


def mat(name, color="#888888", rough=.6, metal=0, emit=None, strength=0, tex=None, scale=None, alpha=1, coat=0, trans=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); i = b.inputs
    i["Base Color"].default_value = lin(color); i["Roughness"].default_value = rough; i["Metallic"].default_value = metal
    i["Alpha"].default_value = alpha; i["Coat Weight"].default_value = coat; i["Transmission Weight"].default_value = trans
    if emit: i["Emission Color"].default_value = lin(emit); i["Emission Strength"].default_value = strength; m.cycles.emission_sampling = "NONE"
    if tex:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(os.path.join(TEX, tex)); nt.links.new(t.outputs[0], i["Base Color"])
        if scale:
            c = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = scale
            nt.links.new(c.outputs["UV"], mp.inputs[0]); nt.links.new(mp.outputs[0], t.inputs[0])
    m["_"] = 1
    return m


def soften(m, power=1.6, attr=None):
    """fade the silhouette of puffs and flames: alpha falls toward the edge (and toward the flame tip)"""
    nt = m.node_tree; out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"); src = out.inputs[0].links[0].from_socket
    lw = nt.nodes.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .5; pw = nt.nodes.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = power; nt.links.new(lw.outputs["Facing"], pw.inputs[0]); fac = pw.outputs[0]
    if attr:
        a = nt.nodes.new("ShaderNodeAttribute"); a.attribute_name = attr; q = nt.nodes.new("ShaderNodeMath"); q.operation = "POWER"; q.inputs[1].default_value = 3.5; nt.links.new(a.outputs["Fac"], q.inputs[0]); mx = nt.nodes.new("ShaderNodeMath"); mx.operation = "ADD"; mx.use_clamp = True; nt.links.new(fac, mx.inputs[0]); nt.links.new(q.outputs[0], mx.inputs[1]); fac = mx.outputs[0]
    t = nt.nodes.new("ShaderNodeBsdfTransparent"); x = nt.nodes.new("ShaderNodeMixShader"); nt.links.new(fac, x.inputs[0]); nt.links.new(src, x.inputs[1]); nt.links.new(t.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], out.inputs[0]); return m


def inp(m, name): return next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs[name]


def link(o, parent=None):
    bpy.context.scene.collection.objects.link(o)
    if parent is not None: o.parent = parent
    return o


def empty(loc=(0, 0, 0), parent=None, name="e"):
    o = link(bpy.data.objects.new(name, None), parent); o.location = loc; return o


def from_bm(bm, name, m=None, parent=None, loc=(0, 0, 0), smooth=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth: me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    if m: me.materials.append(m)
    o = link(bpy.data.objects.new(name, me), parent); o.location = loc; return o


def box(size, loc, m, parent=None, bevel=.02, seg=2, rot=None, name="box"):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * .45), segments=seg, profile=.5, affect="EDGES")
    uv = bm.loops.layers.uv.new()
    for f in bm.faces:
        n = f.normal; ax = max(range(3), key=lambda k: abs(n[k])); a, b = [(1, 2), (0, 2), (0, 1)][ax]
        for l in f.loops: l[uv].uv = (l.vert.co[a] / size[a] + .5, l.vert.co[b] / size[b] + .5)
    o = from_bm(bm, name, m, parent, loc, smooth=bool(bevel))
    if bevel: o.data.set_sharp_from_angle(angle=math.radians(50))
    if rot: o.rotation_euler = rot
    return o


def ball(r, loc, m, parent=None, scale=(1, 1, 1), seg=20, name="ball"):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(8, seg // 2 + 2), radius=r)
    o = from_bm(bm, name, m, parent, loc); o.scale = scale; return o


def cyl(r, h, loc, m, parent=None, r2=None, seg=24, rot=None, bevel=0, name="cyl"):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    if bevel: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .7], offset=bevel, segments=2, profile=.5, affect="EDGES")
    o = from_bm(bm, name, m, parent, loc); o.data.set_sharp_from_angle(angle=math.radians(45))
    if rot: o.rotation_euler = rot
    return o


def lathe(prof, loc, m, parent=None, seg=28, sy=1.0, name="lathe"):
    bm = bmesh.new(); rings = []
    for r, z in prof: rings.append([bm.verts.new((r * math.cos(a), r * sy * math.sin(a), z)) for a in [2 * math.pi * k / seg for k in range(seg)]])
    for A, B in zip(rings, rings[1:]):
        for k in range(seg): bm.faces.new((A[k], A[(k + 1) % seg], B[(k + 1) % seg], B[k]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1]); return from_bm(bm, name, m, parent, loc)


def torus(R, r, loc, m, parent=None, seg=48, rs=10, rot=None, name="torus"):
    bm = bmesh.new(); g = [[bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))) for b in [2 * math.pi * j / rs for j in range(rs)]] for a in [2 * math.pi * i / seg for i in range(seg)]]
    for i in range(seg):
        for j in range(rs): bm.faces.new((g[i][j], g[(i + 1) % seg][j], g[(i + 1) % seg][(j + 1) % rs], g[i][(j + 1) % rs]))
    o = from_bm(bm, name, m, parent, loc)
    if rot: o.rotation_euler = rot
    return o


def catmull(P, n=14):
    P = [V(p) for p in P]; Q = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; out = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]
        for k in range(n):
            t = k / n; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-1]]


def tube_co(pts, r, rs=8):
    up = V((0, 0, 1)); co = []
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); a = d.cross(up if abs(d.z) < .95 else V((1, 0, 0))).normalized(); b = d.cross(a)
        rr = r(i / max(1, len(pts) - 1)) if callable(r) else r
        co += [p + (a * math.cos(q) + b * math.sin(q)) * rr for q in [2 * math.pi * k / rs for k in range(rs)]]
    return co


def cable(P, r, m, parent=None, n=14, rs=8, name="cable"):
    pts = catmull(P, n); co = tube_co(pts, r, rs); k = len(pts)
    fs = [(i * rs + j, i * rs + (j + 1) % rs, (i + 1) * rs + (j + 1) % rs, (i + 1) * rs + j) for i in range(k - 1) for j in range(rs)] + [tuple(range(rs))[::-1], tuple(range((k - 1) * rs, k * rs))]
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(c) for c in co], [], fs); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.materials.append(m)
    o = link(bpy.data.objects.new(name, me), parent); o["n"] = n; o["r"] = r if not callable(r) else 0; o["rs"] = rs; return o


def recable(o, P):
    co = tube_co(catmull(P, o["n"]), o["r"], o["rs"]); o.data.vertices.foreach_set("co", np.array([tuple(c) for c in co], np.float32).ravel()); o.data.update()


def text(s, size, loc, m, parent=None, rot=(math.pi / 2, 0, 0), ext=.004, align="CENTER"):
    c = bpy.data.curves.new("t", "FONT"); c.body = s; c.size = size; c.extrude = ext; c.align_x = align; c.align_y = "CENTER"; c.font = bpy.data.fonts.load(FONT, check_existing=True)
    c.materials.append(m); o = link(bpy.data.objects.new("text", c), parent); o.location = loc; o.rotation_euler = rot; return o


def aim(o, a, b, r=None):
    """unit cylinder (depth 1) stretched from a to b"""
    a, b = V(a), V(b); d = b - a; q = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    o.matrix_local = Matrix.Translation((a + b) / 2) @ q @ Matrix.Diagonal((1, 1, max(d.length, 1e-4), 1))


# ------------------------------------------------------------------ people
class Person:
    """Stylised toy person, about 1.5 m, faces -Y. pose(): hands in local coordinates, look, mouth 0..1, blink, smile"""

    def __init__(s, loc=(0, 0, 0), coat="#1d2b4f", trousers="#26304a", skin="#f0b48c", hat="helmet", scale=1, stripes=False, tache=True, hair="#2a1a12", female=False, sleeves=None):
        s.root = empty(loc, name="person"); s.root.scale = (scale,) * 3; R = s.root
        mc = mat("coat", coat, .75); mt = mat("trousers", trousers, .8); ms = mat("skin", skin, .55); mb = mat("boot", "#17171b", .4); mk = mat("ink", "#15110f", .35); mw = mat("white", "#ffffff", .25)
        mh = mat("hair", hair, .6); s.ms = ms
        s.legs = []
        for x in (-.1, .1):
            s.legs.append((cyl(.075, .36, (x, 0, .27), mt, R), ball(.1, (x, -.045, .07), mb, R, (1, 1.45, .75))))
        body = [(.17, .38), (.215, .42), (.225, .5), (.215, .68), (.2, .82), (.165, .95), (.09, 1.03), (.05, 1.06)]
        if female: body = [(.27, .22), (.26, .4), (.215, .62), (.185, .82), (.15, .95), (.085, 1.03), (.05, 1.06)]
        lathe(body, (0, 0, 0), mc, R, sy=.82)
        if stripes:
            my = mat("band", "#e8ff3a", .35, emit="#d6f02a", strength=.35); mg = mat("grey", "#d5dadd", .3)
            for z, r in ((.53, .229), (.76, .213)):
                lathe([(r, z - .035), (r, z + .035)], (0, 0, 0), my, R, sy=.82); lathe([(r + .003, z - .012), (r + .003, z + .012)], (0, 0, 0), mg, R, sy=.82)
            box((.03, .02, .42), (0, -.186, .72), mg, R, .005)
        s.head = empty((0, 0, 1.05), R, "head"); H = s.head
        ball(.215, (0, 0, .2), ms, H, (1, .95, 1.02), 28); cyl(.06, .1, (0, 0, .0), ms, H)
        for x in (-1, 1): ball(.045, (x * .212, 0, .19), ms, H, (.6, 1, 1.2), 12)
        ball(.036, (0, -.212, .175), ms, H, (1, 1, .9), 14)
        s.eyes = []; s.brows = []; s.lids = []
        for x in (-1, 1):
            w = ball(.052, (x * .08, -.172, .235), mw, H, (1, .55, 1.15), 16); p = ball(.027, (x * .078, -.2, .235), mk, H, (1, .5, 1.1), 14); ball(.008, (x * .078 + .009, -.215, .247), mw, H, seg=8)
            s.eyes.append((w, p)); s.lids.append(ball(.057, (x * .08, -.176, .235), ms, H, (1.03, .8, 0.01), 16))
            s.brows.append(box((.085, .022, .02), (x * .082, -.195, .315), mh, H, .009))
        s.mouth = ball(.05, (0, -.186, .098), mat("mouth", "#5a1418", .5), H, (1, .45, .2), 16)
        if tache:
            for x in (-1, 1): ball(.045, (x * .04, -.207, .132), mh, H, (1.15, .5, .42), 12).rotation_euler = (0, x * .25, 0)
        if hat == "helmet":
            r = mat("helmet", "#d8232a", .22, coat=.6); g = mat("gold", "#f2c14e", .25, .8)
            lathe([(.245, .27), (.25, .3), (.238, .37), (.19, .46), (.1, .515), (.01, .53)], (0, .005, 0), r, H, sy=1.05); lathe([(.24, .272), (.325, .262), (.33, .275), (.24, .3)], (0, .02, 0), r, H, sy=1.12)
            box((.035, .4, .05), (0, .01, .5), r, H, .015, rot=(0, 0, 0)); cyl(.055, .02, (0, -.262, .37), g, H, rot=(math.pi / 2 - .25, 0, 0)); text("101", .045, (0, -.276, .37), mk, H, (math.pi / 2 - .25, 0, 0), .001)
        elif hat == "doppi":
            d = mat("doppi", "#141414", .8, tex="doppi.png"); ball(.222, (0, .01, .215), mh, H, (1.0, .98, .98), 24).location.y = .03
            box((.33, .33, .14), (0, .01, .4), d, H, .045, 3)
        elif hat == "hair" or hat == "kid":
            ball(.226, (0, .035, .23), mh, H, (1.0, .97, 1.0), 24)
            if hat == "kid":
                for k in range(3): ball(.05, (-.05 + .05 * k, -.1, .425), mh, H, (.8, 1.4, .6), 10)
        elif hat == "scarf":
            ball(.24, (0, .035, .215), mat("scarf", "#c2185b", .8, tex="ikat.png"), H, (1.0, .97, 1.03), 24); ball(.07, (0, .23, .12), mat("scarf2", "#c2185b", .8), H, (1, 1, 1.3), 12)
        s.arms = []; mg = mat("glove", "#f2b632", .6) if stripes else ms; msl = mat("sleeve", sleeves or coat, .75)
        for x in (-1, 1):
            s.arms.append((cyl(.058, 1, (0, 0, 0), msl, R, .05), cyl(.05, 1, (0, 0, 0), msl, R, .045), ball(.054, (0, 0, 0), msl, R), ball(.064, (0, 0, 0), mg, R, (1, .8, 1.1)), ball(.03, (0, 0, 0), mg, R, (1, 1, 1.5)), x))
        s.pose()

    def pose(s, lh=(-.36, -.08, .52), rh=(.36, -.08, .52), look=(0, 0), mouth=0, blink=0, brow=0, angry=0, tilt=0, step=None):
        for (up, lo, el, ha, th, x), t in zip(s.arms, (lh, rh)):
            S = V((x * .185, 0, .93)); T = V(t); d = T - S; L1, L2 = .27, .27; L = min(max(d.length, .1), L1 + L2 - .005); T = S + d.normalized() * L
            a = (L1 * L1 - L2 * L2 + L * L) / (2 * L); hgt = math.sqrt(max(0, L1 * L1 - a * a)); pole = V((x * .8, .35, -.7)); n = d.normalized(); pole = (pole - n * pole.dot(n)).normalized()
            E = S + n * a + pole * hgt; aim(up, S, E); aim(lo, E, T); el.location = E; ha.location = T + n * .03; th.location = T + n * .045 + V((-x * .05, -.01, .035))
        s.head.rotation_euler = (look[1], tilt, look[0])
        s.mouth.scale = (1 - .25 * mouth, .45, .16 + .75 * mouth)
        for l in s.lids: l.scale = (1.04, .8, .01 + 1.2 * blink)
        for b, x in zip(s.brows, (-1, 1)): b.location.z = .318 + .03 * brow; b.rotation_euler = (0, x * (.12 - angry * .5), 0)
        if step is not None:
            for (leg, boot), x in zip(s.legs, (-1, 1)):
                q = math.sin(step) * x; boot.location = (x * .1, -.045 - .2 * q, .07 + max(0, math.cos(step) * x) * .1); leg.rotation_euler = (-.55 * q, 0, 0); leg.location.y = -.09 * q


# ------------------------------------------------------------------ tree
TREE_H, TREE_R = 1.75, .62


def tree(loc, seed=3, scale=1, bulbs=True):
    rnd = random.Random(seed); R = empty(loc, name="tree"); R.scale = (scale,) * 3
    m = bpy.data.materials.new("needles"); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"); b.inputs["Roughness"].default_value = .5
    at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "tint"; mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; burn = nt.nodes.new("ShaderNodeValue"); burn.outputs[0].default_value = 0
    cols = [x for x in mx.inputs if x.type == "RGBA"]; cols[1].default_value = lin("#1a0d06"); nt.links.new(at.outputs["Color"], cols[0]); nt.links.new(burn.outputs[0], mx.inputs[0]); nt.links.new(next(o for o in mx.outputs if o.type == "RGBA"), b.inputs["Base Color"])
    vs, fs, tint = [], [], []
    def tri(a, bb, c, t): i = len(vs); vs.extend([a, bb, c]); fs.append((i, i + 1, i + 2)); tint.extend([t] * 3)
    greens = [lin("#1f7a3d"), lin("#2a9148"), lin("#17602f"), lin("#3aa655")]
    tiers = 13
    for k in range(tiers):
        u = k / (tiers - 1); z = .3 + u * (TREE_H - .38); rad = TREE_R * (1 - u) ** .9 + .05; nb = int(20 - 13 * u)
        for j in range(nb):
            a = 2 * math.pi * (j + .5 * (k % 2) + rnd.uniform(-.15, .15)) / nb; d = V((math.cos(a), math.sin(a), 0)); L = rad * rnd.uniform(.9, 1.08); drop = .2 * L
            for q in range(16):
                f = .18 + .82 * q / 15; p = d * L * f + V((0, 0, z - drop * f * f + .05 * f)); side = V((-d.y, d.x, 0)); ln = .085 * (1.15 - .5 * f) * rnd.uniform(.8, 1.15)
                for sg in (-1, 1):
                    dirn = (d * .75 + side * sg * rnd.uniform(.6, 1) + V((0, 0, rnd.uniform(-.25, .4)))).normalized(); w = (dirn.cross(V((0, 0, 1)))).normalized() * .011 + V((0, 0, .004)); t = greens[rnd.randrange(4)]
                    tri(p - w, p + w, p + dirn * ln, t)
                dirn = (d * .6 + V((0, 0, rnd.uniform(.5, 1)))).normalized(); tri(p - side * .01, p + side * .01, p + dirn * ln * .9, greens[rnd.randrange(4)])
    me = bpy.data.meshes.new("needles"); me.from_pydata([tuple(v) for v in vs], [], fs); ca = me.color_attributes.new("tint", "FLOAT_COLOR", "POINT"); ca.data.foreach_set("color", np.array(tint, np.float32).ravel()); me.materials.append(m)
    needles = link(bpy.data.objects.new("needles", me), R)
    cyl(.035, TREE_H - .2, (0, 0, TREE_H / 2), mat("trunk", "#4a3323", .8), R, .01, 10); ms = mat("stand", "#2c6b3f", .5)
    for a in range(3): box((.5, .045, .03), (0, 0, .05), ms, R, .01, rot=(0, 0, a * math.pi / 3))
    cyl(.05, .14, (0, 0, .11), ms, R)
    T = {"root": R, "needles": needles, "burn": burn.outputs[0], "bulbs": [], "co": np.array([tuple(v) for v in vs], np.float32)}
    gold = mat("gold", "#f6c445", .2, .85); red = mat("bauble", "#d81e2c", .15, .3, coat=.6); blue = mat("bauble2", "#2f7de1", .15, .3, coat=.6)
    bm = bmesh.new(); pt = []
    for i in range(10): r = .13 if i % 2 == 0 else .055; pt.append((r * math.sin(i * math.pi / 5), r * math.cos(i * math.pi / 5)))
    f = [bm.verts.new((x, -.03 if 0 else 0, z)) for x, z in pt]; c1 = bm.verts.new((0, -.04, 0)); c2 = bm.verts.new((0, .04, 0))
    for i in range(10): bm.faces.new((f[i], f[(i + 1) % 10], c1)); bm.faces.new((f[(i + 1) % 10], f[i], c2))
    T["star"] = from_bm(bm, "star", mat("star", "#ffd24a", .25, .4, emit="#ffc93c", strength=1.2), R, (0, 0, TREE_H + .1), False)
    T["balls"] = []
    for i in range(30):
        u = (i + .5) / 30; z = .32 + u * (TREE_H - .55); a = i * 2.4; r = (TREE_R * (1 - (z - .3) / (TREE_H - .38)) ** .9 + .05) * .97; T["balls"].append(ball(.042 if i % 3 else .05, (r * math.cos(a), r * math.sin(a), z - .09), (red, gold, blue)[i % 3], R, seg=14))
    if bulbs:
        pal = ["#ff3b30", "#ffd60a", "#34e06a", "#3aa0ff"]; path = []
        for i in range(260):
            u = i / 259; z = .34 + u * (TREE_H - .45); a = u * 7 * 2 * math.pi; r = (TREE_R * max(0, 1 - (z - .3) / (TREE_H - .38)) ** .9 + .05) * .99; path.append(V((r * math.cos(a), r * math.sin(a), z - .05 - .012 * math.sin(i * .9))))
        T["wire"] = cable(path, .006, mat("wire", "#1c5b34", .5), R, 1, 5); T["wire0"] = path[0]; T["bm"] = []
        for c in range(4):
            bm = bmesh.new()
            for i in range(c * 3, 260, 12): bmesh.ops.create_icosphere(bm, subdivisions=2, radius=.021, matrix=Matrix.Translation(path[i] + V((path[i].x, path[i].y, 0)).normalized() * .015))
            mm = mat("bulb%d" % c, pal[c], .3, emit=pal[c], strength=1.6); T["bm"].append(inp(mm, "Emission Strength")); T["bulbs"].append(from_bm(bm, "bulbs", mm, R))
    return T


# ------------------------------------------------------------------ fire, smoke, embers: one mesh each, shape is a pure function of time
def _emission_attr(name, stops, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); a = nt.nodes.new("ShaderNodeAttribute"); a.attribute_name = "heat"; r = nt.nodes.new("ShaderNodeValToRGB"); e = nt.nodes.new("ShaderNodeEmission"); o = nt.nodes.new("ShaderNodeOutputMaterial")
    el = r.color_ramp.elements; el[0].position, el[0].color = stops[0][0], lin(stops[0][1]); el[1].position, el[1].color = stops[-1][0], lin(stops[-1][1])
    for p, c in stops[1:-1]: el.new(p).color = lin(c)
    nt.links.new(a.outputs["Fac"], r.inputs[0]); nt.links.new(r.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0]); e.inputs[1].default_value = strength; m.cycles.emission_sampling = "NONE"; return m


class Fire:
    RINGS, SEG = 9, 8

    def __init__(s, anchors, parent=None, size=1, seed=5):
        """anchors: (x, y, z, height, radius)"""
        s.A = np.array(anchors, np.float32); n = len(s.A); r = np.random.default_rng(seed); s.ph = r.uniform(0, 100, n); s.sp = r.uniform(1.1, 1.9, n); s.k = r.uniform(.75, 1.2, n); s.size = size
        u = np.linspace(0, 1, s.RINGS); s.u = u; s.prof = np.sin(np.pi * np.clip(u * .97 + .03, 0, 1) ** .72) ** .9 * (1 - u) ** .3; a = np.linspace(0, 2 * np.pi, s.SEG, endpoint=False); s.ca, s.sa = np.cos(a), np.sin(a)
        fs = []; R, S = s.RINGS, s.SEG
        for i in range(n):
            o = i * R * S
            for q in range(R - 1):
                for j in range(S): fs.append((o + q * S + j, o + q * S + (j + 1) % S, o + (q + 1) * S + (j + 1) % S, o + (q + 1) * S + j))
        me = bpy.data.meshes.new("fire"); me.from_pydata([(0, 0, 0)] * (n * R * S), [], fs); me.polygons.foreach_set("use_smooth", [True] * len(fs)); at = me.attributes.new("heat", "FLOAT", "POINT")
        tone = r.uniform(-.12, .12, n); h = (u[None, :, None] + tone[:, None, None]) * np.ones((n, R, S)); at.data.foreach_set("value", h.astype(np.float32).ravel())
        me.materials.append(soften(_emission_attr("fire", [(0, "#ff8a10"), (.14, "#ffc832"), (.34, "#ffa414"), (.58, "#ff5a08"), (.82, "#e02404"), (1, "#8c1002")], 1.35), 2.2, "heat")); s.o = link(bpy.data.objects.new("fire", me), parent)

    def set(s, t, I):
        s.o.hide_render = I <= .01
        if I <= .01: return
        A, n = s.A, len(s.A); u = s.u[None, :, None]; ph = s.ph[:, None, None]; sp = s.sp[:, None, None]
        flick = .72 + .28 * np.sin(t * 9 * s.sp + s.ph) * np.sin(t * 5.3 + s.ph * 2.1) + .16 * np.sin(t * 17 + s.ph * 3)
        grow = np.clip(I * 1.6 - (A[:, 2] - A[:, 2].min()) / max(.01, np.ptp(A[:, 2])) * .6, 0, 1); H = (A[:, 3] * s.k * flick * grow * s.size)[:, None, None]; Rr = (A[:, 4] * (.45 + .55 * grow) * (.9 + .1 * flick) * np.sqrt(np.clip(grow, 0, 1)) * s.size)[:, None, None]
        sx = np.sin(t * 7 * sp + ph - u * 4.5) * u ** 1.3 * .16 * H * 1.4 + np.sin(t * 2.1 + ph) * u * .08 * H; sy = np.cos(t * 6.1 * sp + ph * 1.7 - u * 4) * u ** 1.3 * .13 * H
        rr = Rr * s.prof[None, :, None]; pull = 1 - .45 * u          # flames lean toward the axis as they rise
        x = A[:, 0][:, None, None] * pull + sx + rr * s.ca[None, None, :]; y = A[:, 1][:, None, None] * pull + sy + rr * s.sa[None, None, :]; z = A[:, 2][:, None, None] + u * H + 0 * x
        s.o.data.vertices.foreach_set("co", np.stack([x, y, z], -1).astype(np.float32).ravel()); s.o.data.update()


def tree_fire(parent, n=62, seed=9):
    r = random.Random(seed); A = []
    for i in range(n):
        u = (i + .5) / n; z = .3 + u ** 1.15 * (TREE_H - .35); a = i * 2.39996; rad = (TREE_R * (1 - (z - .3) / (TREE_H - .3)) ** .9 + .03) * r.uniform(.72, 1.0); A.append((rad * math.cos(a), rad * math.sin(a), z - .08, r.uniform(.5, .95), r.uniform(.07, .12)))
    A += [(0, 0, TREE_H - .15, .75, .12), (.05, .03, TREE_H - .4, .8, .14), (-.06, 0, TREE_H - .5, .7, .13)]; return Fire(A, parent)


class Puffs:
    """smoke balls (kind='smoke') or sparks (kind='ember'): rise from origin, loop, shape depends on time only"""

    def __init__(s, n, kind, m, seed=2, top=2.6):
        r = np.random.default_rng(seed); s.n, s.kind, s.top = n, kind, top; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3 if kind == "smoke" else 2, radius=1); bm.verts.ensure_lookup_table(); s.unit = np.array([tuple(v.co) for v in bm.verts], np.float32); f = [[v.index for v in q.verts] for q in bm.faces]; bm.free(); k = len(s.unit)
        s.rough = 1 + sum(.13 / (q + 1) * np.sin(s.unit @ (r.standard_normal((3, n)) * (2.6 + 2 * q)) + r.uniform(0, 6, n)) for q in range(3)).T[:, :, None] if kind == "smoke" else 1
        me = bpy.data.meshes.new(kind); me.from_pydata([(0, 0, 0)] * (n * k), [], [tuple(i * k + v for v in q) for i in range(n) for q in f]); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.materials.append(soften(m, .85) if kind == "smoke" else m); s.o = link(bpy.data.objects.new(kind, me)); s.p = r.uniform(0, 1, (n, 5))

    def set(s, t, I, org, spread=.35, speed=.45, size=1.0):
        s.o.hide_render = I <= .01
        if I <= .01: return
        p = s.p; u = (p[:, 0] + t * speed * (.7 + .6 * p[:, 1])) % 1.0; a = p[:, 2] * 6.283 + t * (.5 if s.kind == "smoke" else 2) * (p[:, 3] - .5)
        if s.kind == "smoke":
            z = org[2] + u * 2.2; over = np.clip(z - s.top, 0, 9); z = np.minimum(z, s.top - .06 * p[:, 4]); rad = spread * (.25 + u) * p[:, 3] + over * 2.6; R = (.07 + .2 * u) * np.sin(np.pi * np.clip(u * 1.02, 0, 1)) ** .5 * I * size; dy = -over * .9
            c = np.stack([org[0] + rad * np.cos(a), org[1] + rad * np.sin(a) * .6 + dy, z], -1); s_ = np.array([1.15, 1.15, .8])
        else:
            z = org[2] + u * 1.9; rad = spread * (.4 + u) * p[:, 3]; R = (.004 + .009 * p[:, 4]) * np.sin(np.pi * u) * I * size; c = np.stack([org[0] + rad * np.cos(a) + .1 * np.sin(t * 6 + p[:, 1] * 40), org[1] + rad * np.sin(a), z], -1); s_ = 1
        co = c[:, None, :] + s.unit[None] * s.rough * R[:, None, None] * s_; s.o.data.vertices.foreach_set("co", co.astype(np.float32).ravel()); s.o.data.update()


def textures():
    from PIL import Image, ImageDraw, ImageFilter
    os.makedirs(TEX, exist_ok=True); rng = np.random.default_rng(4)
    # Uzbek style rug: dark red field, three medallions, borders
    W, H = 720, 1080; im = Image.new("RGB", (W, H), "#8f1420"); d = ImageDraw.Draw(im)
    for i, c in enumerate(["#1d1b2e", "#e9d9b0", "#8f1420", "#1f3f6e", "#e9d9b0", "#8f1420"]): q = i * 17; d.rectangle((q, q, W - q, H - q), fill=c)
    for k in range(12, H, 54): [d.polygon([(x, k), (x + 14, k + 16), (x, k + 32), (x - 14, k + 16)], fill="#e6a23a") for x in (59, W - 59)]
    for k in range(40, W, 54): [d.polygon([(k, y), (k + 14, y + 14), (k, y + 28), (k - 14, y + 14)], fill="#e6a23a") for y in (46, H - 74)]
    for cy in (230, 540, 850):
        for r, c in ((150, "#1d1b2e"), (134, "#e9d9b0"), (120, "#b3202c"), (84, "#1f3f6e"), (56, "#e9d9b0"), (36, "#8f1420")):
            d.polygon([(W / 2 + r * 1.5 * math.cos(a) * (1 if i % 2 else .82), cy + r * math.sin(a) * (1 if i % 2 else .82)) for i, a in enumerate(np.linspace(0, 2 * math.pi, 17)[:-1])], fill=c)
        for sx in (-1, 1): d.polygon([(W / 2 + sx * 262, cy + 155), (W / 2 + sx * 236, cy + 190), (W / 2 + sx * 210, cy + 155), (W / 2 + sx * 236, cy + 120)], fill="#e6a23a")
    a = np.asarray(im).astype(float) * (1 + .1 * rng.standard_normal((H, W, 1))); Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(os.path.join(TEX, "rug.png"))
    # ikat (atlas) quilt: feathered vertical motifs
    S = 768; y, x = np.mgrid[0:S, 0:S] / S; fe = .02 * np.sin(y * 300 + 9 * np.sin(x * 40)) + .012 * np.sin(y * 811); out = np.zeros((S, S, 3)); pal = [np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) for h in ("#7a1fa2", "#ffd23c", "#d81b60", "#ffffff", "#1565c0", "#1b1b2f", "#ffb300")]; out[:] = pal[2]
    X = (x * 4) % 1 - .5; Y = (y * 2.5 + .5 * (np.floor(x * 4) % 2)) % 1 - .5; D = np.abs(X + fe * 1.2) * 1.5 + np.abs(Y + fe) * 1.05
    for th, c in ((.56, 0), (.47, 1), (.4, 5), (.33, 3), (.26, 4), (.17, 6), (.09, 2)): out[D < th] = pal[c]
    Image.fromarray(out.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1)).save(os.path.join(TEX, "ikat.png"))
    # do'ppi: black with white almond (qalampir) motifs
    im = Image.new("RGB", (512, 512), "#101012"); d = ImageDraw.Draw(im)
    for cx in (128, 384):
        for cy in (128, 384): d.ellipse((cx - 60, cy - 88, cx + 44, cy + 60), fill="#f4f4f0"); d.ellipse((cx - 38, cy - 60, cx + 22, cy + 38), fill="#101012"); d.ellipse((cx - 22, cy - 30, cx + 6, cy + 14), fill="#f4f4f0")
    for k in range(0, 512, 26): d.ellipse((k, 6, k + 13, 19), fill="#f4f4f0"); d.ellipse((k, 490, k + 13, 503), fill="#f4f4f0")
    im.save(os.path.join(TEX, "doppi.png"))
    # floor boards
    W, H = 1024, 1024; a = np.zeros((H, W, 3)); base = np.array([150, 98, 58]); yy = np.arange(H)[:, None]
    for i in range(8):
        x0 = i * 128; g = 1 + .03 * np.sin(yy / 40 + 6 * np.sin(yy / 190 + i) + np.arange(128)[None] / (6 + i % 3)) + .03 * rng.standard_normal((H, 128)); a[:, x0:x0 + 128] = base * rng.uniform(.82, 1.1) * g[..., None]; a[:, x0:x0 + 3] *= .45; a[(i * 311) % H:(i * 311) % H + 3, x0:x0 + 128] *= .45
    Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(os.path.join(TEX, "wood.png"))
