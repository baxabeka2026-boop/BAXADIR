"""DENI 3D Blender - "What if a 1 km asteroid hit Earth?" (40 s, 9:16). The whole film as ONE reproducible script.

  python3 build.py -- --stills 1,200,500 --scale 100     # test stills -> out/stills/   (bpy module, no Blender UI)
  python3 build.py -- --render [--from 1 --to 1200]      # PNG sequence -> out/frames/
  python3 build.py -- --save out/scene.blend             # open in Blender to look around
(With a Blender install: blender -b -P build.py -- <same args>.)

Two places on one map: SPACE (Earth r=60 at the origin, the asteroid flies in from deep space) and GROUND (a stylized
landscape with a small town at x=5000; the fireball, flash, shockwave, crater and dust). Scale is stylized, not real.
Every animated property is baked per frame from pure functions of the frame number, so any frame renders alone.
"""
import bpy, bmesh, json, math, os, random, sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
arg = lambda k, d=None: argv[argv.index(k) + 1] if k in argv and argv.index(k) + 1 < len(argv) else d
TL = json.load(open(os.path.join(HERE, "timeline.json"), encoding="utf-8"))
FPS, TOTAL, F_IMP = TL["fps"], TL["frames"], TL["impact"]
SHOTS = TL["shots"]
shot_of = lambda f: next(s for s in SHOTS if s["a"] <= f <= s["b"])


# ---------------------------------------------------------------- helpers
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.fps = FPS; s.frame_start = 1; s.frame_end = TOTAL
    s.render.resolution_x, s.render.resolution_y = TL["width"], TL["height"]
    engines = [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
    s.render.engine = next(e for e in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE", "CYCLES") if e in engines) \
        if TL.get("engine", "eevee") == "eevee" else "CYCLES"
    vt = [i.identifier for i in bpy.types.ColorManagedViewSettings.bl_rna.properties["view_transform"].enum_items]
    s.view_settings.view_transform = "AgX" if "AgX" in vt else "Filmic"
    try: s.view_settings.look = "AgX - Medium High Contrast"
    except Exception: pass
    if hasattr(s, "eevee") and hasattr(s.eevee, "taa_render_samples"): s.eevee.taa_render_samples = int(TL.get("samples", 16))
    if hasattr(s, "cycles"): s.cycles.samples = int(TL.get("samples", 16))
    ee = getattr(s, "eevee", None)
    for k, v in (("shadow_resolution_scale", 0.5), ("use_shadow_jitter_viewport", False), ("use_raytracing", False),
                 ("shadow_ray_count", 1), ("shadow_step_count", 4), ("volumetric_samples", 16)):
        if ee is not None and hasattr(ee, k):
            try: setattr(ee, k, v)
            except Exception: pass
    return s


def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def bsdf_of(m): return next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")


def material(name, color, rough=0.6, metal=0.0, emit=None, strength=0.0, alpha=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = bsdf_of(m)
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = strength
    if alpha < 1.0:
        b.inputs["Alpha"].default_value = alpha
        if hasattr(m, "surface_render_method"): m.surface_render_method = "BLENDED"
        elif hasattr(m, "blend_method"): m.blend_method = "BLEND"
    return m


def ramp_material(name, stops, scale=3.0, detail=8.0, rough=0.8, coords="Generated", alpha_stops=None, emission=0.0):
    """noise -> colour ramp -> base colour (and optionally alpha): planets, terrain, clouds"""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = bsdf_of(m)
    tc = nt.nodes.new("ShaderNodeTexCoord"); nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale; nz.inputs["Detail"].default_value = detail
    nt.links.new(tc.outputs[coords], nz.inputs["Vector"])
    cr = nt.nodes.new("ShaderNodeValToRGB"); el = cr.color_ramp.elements
    el[0].position, el[0].color = stops[0][0], (*srgb(stops[0][1]), 1)
    el[1].position, el[1].color = stops[-1][0], (*srgb(stops[-1][1]), 1)
    for p, c in stops[1:-1]:
        e = el.new(p); e.color = (*srgb(c), 1)
    nt.links.new(nz.outputs["Fac"], cr.inputs["Fac"]); nt.links.new(cr.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = rough
    if emission:
        nt.links.new(cr.outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = emission
    if alpha_stops:
        ca = nt.nodes.new("ShaderNodeValToRGB"); ea = ca.color_ramp.elements
        ea[0].position, ea[0].color = alpha_stops[0], (0, 0, 0, 1); ea[1].position, ea[1].color = alpha_stops[1], (1, 1, 1, 1)
        nt.links.new(nz.outputs["Fac"], ca.inputs["Fac"]); nt.links.new(ca.outputs["Color"], b.inputs["Alpha"])
        if hasattr(m, "surface_render_method"): m.surface_render_method = "BLENDED"
    return m


def add(op, mat=None, smooth=True, **kw):
    op(**kw); o = bpy.context.active_object
    if mat: o.data.materials.append(mat)
    if smooth and o.type == "MESH":
        for p in o.data.polygons: p.use_smooth = True
    return o


def smoothstep(u):
    u = max(0.0, min(1.0, u)); return u * u * u * (u * (u * 6 - 15) + 10)


def clamp01(u): return max(0.0, min(1.0, u))


def key(o, f, loc=None, rot=None, scale=None, hide=None):
    if loc is not None: o.location = loc; o.keyframe_insert("location", frame=f)
    if rot is not None: o.rotation_euler = rot; o.keyframe_insert("rotation_euler", frame=f)
    if scale is not None:
        o.scale = (scale, scale, scale) if isinstance(scale, (int, float)) else scale; o.keyframe_insert("scale", frame=f)
    if hide is not None:
        o.hide_render = hide; o.keyframe_insert("hide_render", frame=f)
        o.hide_viewport = hide; o.keyframe_insert("hide_viewport", frame=f)


def constant_interp(o):
    ad = o.animation_data
    if ad and ad.action:
        try:
            for fc in ad.action.fcurves:
                for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"
        except AttributeError:  # Blender 5 layered actions
            for layer in ad.action.layers:
                for strip in layer.strips:
                    for cb in strip.channelbags:
                        for fc in cb.fcurves:
                            for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"


# ---------------------------------------------------------------- places
E = Vector((0, 0, 0)); R_EARTH = 60.0
PE = Vector((0.2, -0.92, 0.33)).normalized() * R_EARTH          # where it enters, seen from space
A0 = Vector((40, -260, 60))                                      # asteroid start in deep space
G = Vector((5000, 0, 0))                                         # ground place
I = G.copy()                                                     # impact point
FB0 = G + Vector((-700, 1100, 1000))                             # fireball enters the ground sky here
TOWN = G + Vector((330, -620, 0))


def ast(f):
    """asteroid centre in SPACE, frames 1..420, accelerating toward the entry point"""
    u = clamp01((f - 1) / 419.0)
    return A0.lerp(PE * 1.03, u ** 1.7)


def fireball(f):
    u = clamp01((f - 421) / (F_IMP - 421))
    return FB0.lerp(I + Vector((0, 0, 8)), u ** 1.35)


# ---------------------------------------------------------------- world
def build_world(scene):
    rnd = random.Random(7)
    obj = {}
    # ---- stars: tiny emissive triangles on a huge sphere (one mesh)
    me = bpy.data.meshes.new("stars"); bm = bmesh.new()
    for i in range(1800):
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); p = d * 3500
        a = d.orthogonal().normalized(); b = d.cross(a); s = rnd.uniform(3, 9)
        v = [bm.verts.new(p + a * s), bm.verts.new(p + b * s), bm.verts.new(p - a * s * 0.7 - b * s * 0.7)]
        bm.faces.new(v)
    bm.to_mesh(me); bm.free()
    stars = bpy.data.objects.new("stars", me); scene.collection.objects.link(stars)
    stars.data.materials.append(material("star", (1, 1, 1), emit=(1, 0.97, 0.9), strength=6.0))
    obj["stars"] = stars
    # ---- Earth: noise continents, cloud shell, atmosphere rim
    earth = add(bpy.ops.mesh.primitive_uv_sphere_add, ramp_material("earth", [(0.0, "#0f3570"), (0.5, "#1f5fae"), (0.53, "#d8c48e"),
        (0.56, "#4f8a3c"), (0.66, "#3a6b2e"), (0.74, "#8a7a50"), (0.8, "#f4f6f8"), (1.0, "#ffffff")], scale=0.035, detail=3, rough=0.7, coords="Object"),
        radius=R_EARTH, segments=128, ring_count=64, location=E)
    clouds = add(bpy.ops.mesh.primitive_uv_sphere_add, None, radius=R_EARTH * 0.5, segments=8, ring_count=4, location=E)  # placeholder (hidden inside)
    atm = add(bpy.ops.mesh.primitive_uv_sphere_add, None, radius=R_EARTH * 1.025, segments=96, ring_count=48, location=E)
    am = bpy.data.materials.new("atmo"); am.use_nodes = True; nt = am.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial"); lw = nt.nodes.new("ShaderNodeLayerWeight"); lw.inputs["Blend"].default_value = 0.12
    em = nt.nodes.new("ShaderNodeEmission"); em.inputs["Color"].default_value = (*srgb("#6fb3ff"), 1); em.inputs["Strength"].default_value = 1.6
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(lw.outputs["Facing"], mx.inputs["Fac"]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs["Surface"])
    if hasattr(am, "surface_render_method"): am.surface_render_method = "BLENDED"
    atm.data.materials.append(am)
    obj.update(earth=earth, clouds=clouds, atm=atm)
    # dust patch seen from space at the end (flattened grey blobs hugging the surface around PE)
    dust_sp = []
    dm = material("dust_space", srgb("#8a7766"), 1.0, alpha=0.85)
    n0 = PE.normalized()
    for k in range(0):
        off = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * 9
        p = (PE + off).normalized() * (R_EARTH * 1.015)
        o = add(bpy.ops.mesh.primitive_uv_sphere_add, dm, radius=rnd.uniform(5, 9), segments=24, ring_count=12, location=p)
        o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(p.normalized())
        o.scale = (1, 1, 0.12); dust_sp.append(o)
    obj["dust_space"] = dust_sp
    # ---- asteroid: displaced rocky icosphere
    rock = material("rock", srgb("#6e655c"), 0.95)
    astr = add(bpy.ops.mesh.primitive_ico_sphere_add, rock, subdivisions=5, radius=1.6, location=A0)
    tex = bpy.data.textures.new("rocktex", "CLOUDS"); tex.noise_scale = 0.55; tex.noise_depth = 4
    dmod = astr.modifiers.new("disp", "DISPLACE"); dmod.texture = tex; dmod.strength = 0.55
    astr.scale = (1.0, 0.82, 0.9)
    obj["ast"] = astr
    # plasma shell + tail spheres (emissive), used in shot 3
    glow = add(bpy.ops.mesh.primitive_uv_sphere_add, material("plasma", (1, 0.6, 0.2), emit=srgb("#ffb347"), strength=12, alpha=0.55),
        radius=2.1, segments=32, ring_count=16, location=A0)
    tail = []
    for k in range(14):
        c = srgb("#fff2c0") if k < 3 else srgb("#ff8a2a") if k < 8 else srgb("#c8401a")
        t = add(bpy.ops.mesh.primitive_uv_sphere_add, material(f"tail{k}", c, emit=c, strength=10 - k * 0.55, alpha=0.75 - k * 0.04),
            radius=1.4 - k * 0.07, segments=24, ring_count=12, location=A0)
        tail.append(t)
    obj.update(glow=glow, tail=tail)
    # ---- GROUND: rolling terrain with fields, a lake, a small town, trees, distant hills
    terr = add(bpy.ops.mesh.primitive_grid_add, ramp_material("fields", [(0.0, "#5f8f3a"), (0.4, "#7aa848"), (0.5, "#c9b45a"),
        (0.6, "#8fb04f"), (1.0, "#4e7a32")], scale=9.0, detail=4, rough=0.95, coords="Generated"),
        x_subdivisions=220, y_subdivisions=220, size=7000, location=G)
    ttex = bpy.data.textures.new("terr", "CLOUDS"); ttex.noise_scale = 1.6
    tm = terr.modifiers.new("hills", "DISPLACE"); tm.texture = ttex; tm.strength = 70; tm.mid_level = 0.6
    terr.modifiers.new("sub", "SUBSURF").levels = 0
    lake = add(bpy.ops.mesh.primitive_circle_add, material("lake", srgb("#2f6fa8"), 0.15), vertices=48, radius=260,
        fill_type="NGON", location=G + Vector((-900, -300, 6)))
    walls = [srgb(c) for c in ("#e9e2d2", "#d9c9a8", "#f0eadf", "#c9b9a0")]
    roofs = [srgb(c) for c in ("#b5432f", "#8a3a2a", "#5a4a42", "#c46a3a")]
    wm = [material(f"wall{i}", c, 0.8) for i, c in enumerate(walls)]; rm = [material(f"roof{i}", c, 0.7) for i, c in enumerate(roofs)]
    for k in range(70):
        x, y = TOWN.x + rnd.uniform(-230, 230), TOWN.y + rnd.uniform(-160, 160)
        w, d, h = rnd.uniform(9, 18), rnd.uniform(9, 16), rnd.uniform(6, 14)
        hz = add(bpy.ops.mesh.primitive_cube_add, wm[k % 4], smooth=False, size=1, location=(x, y, h / 2 - 2))
        hz.scale = (w, d, h + 4); hz.rotation_euler.z = rnd.uniform(0, 3.14)
        rf = add(bpy.ops.mesh.primitive_cone_add, rm[k % 4], smooth=False, vertices=4, radius1=max(w, d) * 0.75, depth=h * 0.6,
            location=(x, y, h + 2 + h * 0.3 - 2)); rf.rotation_euler.z = hz.rotation_euler.z + 0.785
    leaf = material("leaf", srgb("#3f7a34"), 0.9); bark = material("bark", srgb("#6a4a32"), 0.9)
    for k in range(160):
        a = rnd.uniform(0, 6.28); r = rnd.uniform(60, 900)
        x, y = TOWN.x + math.cos(a) * r, TOWN.y + math.sin(a) * r * 0.8
        h = rnd.uniform(14, 26)
        add(bpy.ops.mesh.primitive_cone_add, leaf, vertices=10, radius1=h * 0.32, depth=h, location=(x, y, h * 0.55))
    hm = material("hill", srgb("#5a7a52"), 1.0)
    for k in range(10):
        a = -1.2 + k * 0.32; r = 3600
        o = add(bpy.ops.mesh.primitive_uv_sphere_add, hm, radius=rnd.uniform(500, 900), segments=32, ring_count=16,
            location=G + Vector((math.cos(a) * r, math.sin(a) * r + 1500, -150)))
        o.scale.z = 0.35
    obj["terrain"] = terr
    # ---- fireball over the ground (core + tail)
    fbm = material("fbcore", (1, 0.9, 0.7), emit=srgb("#fff4d8"), strength=40)
    fb = add(bpy.ops.mesh.primitive_uv_sphere_add, fbm, radius=14, segments=32, ring_count=16, location=FB0)
    fbt = []
    for k in range(16):
        c = srgb("#ffd27a") if k < 4 else srgb("#ff7a2a") if k < 10 else srgb("#a83a20")
        fbt.append(add(bpy.ops.mesh.primitive_uv_sphere_add, material(f"fbt{k}", c, emit=c, strength=18 - k, alpha=0.8 - k * 0.04),
            radius=13 - k * 0.6, segments=20, ring_count=10, location=FB0))
    obj.update(fb=fb, fbt=fbt)
    # ---- impact: flash dome, shockwave ring, debris, crater, dust column, haze
    flash = add(bpy.ops.mesh.primitive_uv_sphere_add, material("flash", (1, 0.85, 0.6), emit=srgb("#fff0c8"), strength=60, alpha=0.9),
        radius=1, segments=48, ring_count=24, location=I)
    ring = add(bpy.ops.mesh.primitive_torus_add, material("shock", (1, 1, 1), emit=srgb("#ffe9c9"), strength=6, alpha=0.6),
        major_radius=1, minor_radius=0.03, major_segments=96, minor_segments=8, location=I + Vector((0, 0, 20)))
    rimm = material("rim", srgb("#7a5c42"), 1.0); bowl = material("bowl", srgb("#3a2a22"), 1.0, emit=srgb("#ff5a1a"), strength=0.0)
    rim = add(bpy.ops.mesh.primitive_torus_add, rimm, major_radius=380, minor_radius=95, major_segments=96, minor_segments=24, location=I)
    rim.scale = (1, 1, 0.32)
    rtex = bpy.data.textures.new("rimtex", "CLOUDS"); rtex.noise_scale = 0.4
    rd = rim.modifiers.new("rough", "DISPLACE"); rd.texture = rtex; rd.strength = 30
    floor = add(bpy.ops.mesh.primitive_circle_add, bowl, vertices=96, radius=390, fill_type="NGON", location=I + Vector((0, 0, 40)))
    debris = []
    dbm = material("debris", srgb("#5a4638"), 1.0, emit=srgb("#ff6a20"), strength=2.0)
    for k in range(60):
        o = add(bpy.ops.mesh.primitive_ico_sphere_add, dbm, smooth=False, subdivisions=1, radius=rnd.uniform(6, 16), location=I)
        o["v"] = (rnd.uniform(-1, 1) * 160, rnd.uniform(-1, 1) * 160, rnd.uniform(120, 320)); debris.append(o)
    dust = []
    dcols = [material(f"dust{i}", srgb(c), 1.0) for i, c in enumerate(("#b8a690", "#a8957e", "#c4b39c", "#9a8670"))]
    for k in range(46):
        o = add(bpy.ops.mesh.primitive_ico_sphere_add, dcols[k % 4], subdivisions=3, radius=1, location=I)
        o["p"] = (rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(0, 1), rnd.uniform(0.6, 1.4)); dust.append(o)
    obj.update(flash=flash, ring=ring, rim=rim, floor=floor, debris=debris, dust=dust)
    return obj


# ---------------------------------------------------------------- animation (baked per frame)
def animate(scene, o):
    stars, astr, glow, tail = o["stars"], o["ast"], o["glow"], o["tail"]
    for f in range(1, TOTAL + 1):
        sh = shot_of(f); space = sh["scene"].startswith("space")
        key(stars, f, hide=not space)
        for nm in ("earth", "clouds", "atm"): key(o[nm], f, hide=not space)
        for d in o["dust_space"]: key(d, f, hide=f < 1051)
        # asteroid in space
        a = ast(f); on = f <= 420
        key(astr, f, loc=a, rot=(f * 0.021, f * 0.013, f * 0.008), hide=not on)
        heat = smoothstep((f - 300) / 90.0) if on else 0.0
        key(glow, f, loc=a, scale=0.2 + 0.55 * heat, hide=not (on and heat > 0.02))
        back = (A0 - PE).normalized()
        for k, t in enumerate(tail):
            key(t, f, loc=a + back * (2.4 + k * 1.6 * heat), scale=max(0.05, heat * (1.0 + k * 0.02)), hide=not (on and heat > 0.05))
        o["clouds"].rotation_euler.z = f * 0.0006; o["clouds"].keyframe_insert("rotation_euler", frame=f)
        # fireball over the ground (shot 4 until impact)
        fbon = 421 <= f < F_IMP; p = fireball(f)
        key(o["fb"], f, loc=p, scale=1.0 + 2.0 * clamp01((f - 421) / (F_IMP - 421)), hide=not fbon)
        dirb = (FB0 - I).normalized()
        for k, t in enumerate(o["fbt"]):
            key(t, f, loc=p + dirb * (k * 26 + 10) * (1 + 1.5 * clamp01((f - 421) / 120)), scale=1.0 + 1.6 * clamp01((f - 421) / 135), hide=not fbon)
        # impact
        tI = f - F_IMP
        fl = clamp01(tI / 18.0); fade = 1 - clamp01((tI - 18) / 70.0)
        key(o["flash"], f, scale=max(0.01, 420 * smoothstep(fl) ** 0.6), hide=not (0 <= tI < 90))
        rr = 30 + 2600 * (1 - (1 - clamp01(tI / 160.0)) ** 2)
        key(o["ring"], f, scale=(rr, rr, rr * 0.6), hide=not (0 <= tI < 165))
        cr = smoothstep(tI / 45.0)
        key(o["rim"], f, scale=(max(0.01, cr), max(0.01, cr), max(0.01, cr * 0.32)), hide=tI < 2)
        key(o["floor"], f, scale=max(0.01, cr), hide=tI < 2)
        for d in o["debris"]:
            vx, vy, vz = d["v"]; ts = max(0.0, tI) / FPS
            key(d, f, loc=I + Vector((vx * ts, vy * ts, 30 + vz * ts - 4.9 * 9 * ts * ts)), rot=(ts * 3, ts * 2, 0), hide=not (2 <= tI < 150))
        for d in o["dust"]:
            px, py, pz, s = d["p"]; u = clamp01(tI / 330.0); late = clamp01((f - 886) / 160.0)
            h = 60 + 1400 * (1 - (1 - u) ** 2) * pz            # column rises
            cap = smoothstep((pz - 0.65) / 0.3)                  # the top spreads into a mushroom cap
            spread = (50 + 120 * u) * (1 - cap) + (120 + 520 * u) * cap
            spread *= 1 + 0.5 * late
            rad = (40 + 150 * u) * s * (1 + 0.5 * cap) * (1 + 0.4 * late)
            key(d, f, loc=I + Vector((px * spread, py * spread, h)), scale=max(0.01, rad), hide=tI < 6 or space)
    for ob in [stars, astr, glow, *tail, o["earth"], o["clouds"], o["atm"], o["fb"], *o["fbt"], o["flash"], o["ring"], o["rim"],
               o["floor"], *o["debris"], *o["dust"], *o["dust_space"]]:
        pass


def build_light(scene):
    w = bpy.data.worlds.new("sky"); scene.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); scene.collection.objects.link(sun)
    sun.data.angle = math.radians(1.5)
    for f in range(1, TOTAL + 1):
        sc = shot_of(f)["scene"]
        if sc.startswith("space"):
            sky, st, en, col, rot = "#000000", 0.0, 5.0, "#fff6ea", (math.radians(75), 0, math.radians(-25))
        else:
            dust = clamp01((f - 860) / 170.0)
            def mixh(a, b, t):
                ca, cb = [int(a[i:i + 2], 16) for i in (1, 3, 5)], [int(b[i:i + 2], 16) for i in (1, 3, 5)]
                return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(ca, cb))
            sky = mixh("#8fc0ee", "#a07a5c", dust); st = 1.0 - 0.45 * dust
            en = 4.2 - 2.9 * dust; col = mixh("#fff1dc", "#ff9a5a", dust)
            rot = (math.radians(50 + 12 * dust), 0, math.radians(155))
            if F_IMP <= f < F_IMP + 40:   # flash lights the whole sky
                k = 1 - (f - F_IMP) / 40.0; st += 6 * k; sky = mixh(sky, "#fff2d8", k)
        bg.inputs["Color"].default_value = (*srgb(sky), 1); bg.inputs["Color"].keyframe_insert("default_value", frame=f)
        bg.inputs["Strength"].default_value = st; bg.inputs["Strength"].keyframe_insert("default_value", frame=f)
        sun.data.energy = en; sun.data.keyframe_insert("energy", frame=f)
        sun.data.color = srgb(col); sun.data.keyframe_insert("color", frame=f)
        sun.rotation_euler = rot; sun.keyframe_insert("rotation_euler", frame=f)
    return sun


def cam_at(f):
    """camera (pos, look, lens) per frame: one main move per shot"""
    sh = shot_of(f); u = smoothstep((f - sh["a"]) / max(1, sh["b"] - sh["a"])); lin = (f - sh["a"]) / max(1, sh["b"] - sh["a"])
    sc = sh["scene"]
    if sc == "space_wide":
        a = ast(f); to_e = (E - a).normalized()
        return a + Vector((7, -13, 3.0)) * (1 - 0.2 * u), a + to_e * 40, 30
    if sc == "space_chase":
        a = ast(f); d = (PE - a).normalized(); side = d.cross(Vector((0, 0, 1))).normalized()
        return a - d * (11 - 3 * u) + Vector((0, 0, 2.6)) + side * 2.0, a + d * 35, 32
    if sc == "space_entry":
        a = ast(f); d = (PE - a).normalized(); side = d.cross(Vector((0, 0, 1))).normalized()
        return a - d * (6 - 1.5 * u) + Vector((0, 0, 12 - 2 * u)) + side * 2, a + d * 3, 30
    if sc == "ground_look_up":
        p = fireball(f)
        return TOWN + Vector((-300, -260, 30 + 4 * u)), TOWN.lerp(p, 0.75 + 0.25 * u) + Vector((0, 0, 60)), 22
    if sc == "impact_wide":
        sh_off = 0.0
        tI = f - F_IMP
        if 0 <= tI < 9: sh_off = (1 if tI % 2 else -1) * 18 * (1 - tI / 9)
        return G + Vector((1300 + sh_off, -2600 + 200 * u, 650 - 80 * u)), I + Vector((0, 0, 260 + 80 * u)), 26
    if sc == "crater_orbit":
        an = -1.0 + 0.7 * u
        return I + Vector((3000 * math.sin(an), -3000 * math.cos(an), 800 - 100 * u)), I + Vector((0, 0, 450 + 250 * u)), 28
    if sc == "dust_pullback":
        return G + Vector((1800, -3200, 400)).lerp(Vector((3200, -6200, 1500)), u), I + Vector((0, 0, 700 + 200 * u)), 26
    # space_end: pull back from the dusty patch to the whole planet
    n = PE.normalized(); side = n.cross(Vector((0, 0, 1))).normalized()
    return E + n * (R_EARTH * (1.9 + 1.5 * u)) + side * 18 + Vector((0, 0, 12)), E + n * (R_EARTH * 0.5) * (1 - 0.6 * u), 32


def build_camera(scene):
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); scene.collection.objects.link(cam); scene.camera = cam
    tgt = bpy.data.objects.new("cam_target", None); scene.collection.objects.link(tgt)
    tr = cam.constraints.new("TRACK_TO"); tr.target = tgt; tr.track_axis = "TRACK_NEGATIVE_Z"; tr.up_axis = "UP_Y"
    cam.data.sensor_fit = "VERTICAL"; cam.data.clip_start = 0.5; cam.data.clip_end = 20000
    for f in range(1, TOTAL + 1):
        p, l, mm = cam_at(f)
        cam.location = p; cam.keyframe_insert("location", frame=f)
        tgt.location = l; tgt.keyframe_insert("location", frame=f)
        cam.data.lens = mm; cam.data.keyframe_insert("lens", frame=f)
    return cam


# ---------------------------------------------------------------- main
scene = reset()
objs = build_world(scene)
animate(scene, objs)
build_light(scene)
build_camera(scene)
scene.render.resolution_percentage = int(arg("--scale", "100"))
scene.render.image_settings.file_format = "PNG"
if arg("--save"):
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, arg("--save")))
if arg("--stills"):
    os.makedirs(os.path.join(HERE, "out", "stills"), exist_ok=True)
    for f in map(int, arg("--stills").split(",")):
        scene.frame_set(f); scene.render.filepath = os.path.join(HERE, "out", "stills", f"s_{f:04d}.png")
        bpy.ops.render.render(write_still=True); print("still", f, flush=True)
if "--render" in argv:
    scene.frame_start = int(arg("--from", "1")); scene.frame_end = int(arg("--to", str(TOTAL)))
    scene.render.use_overwrite = False; scene.render.use_placeholder = True
    scene.render.filepath = os.path.join(HERE, "out", "frames", "f_")
    bpy.ops.render.render(animation=True)
