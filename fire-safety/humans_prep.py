"""Collect Microsoft Rocketbox people (MIT licence, github.com/microsoft/Microsoft-Rocketbox) and motion clips into one .blend.
  python humans_prep.py ROCKETBOX_DIR OUT.blend"""
import bpy, glob, os, sys, contextlib, io
R, OUT = sys.argv[1:3]
WHO = {"teacher": "Professions/Fire_Male_01", "dad": "Adults/Male_Adult_02", "seller": "Adults/Male_Adult_05", "mom": "Adults/Female_Adult_09", "kid": "Children/Male_Child_01"}
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.render.fps = 30


def fbx(p):
    old = set(bpy.data.objects)
    with contextlib.redirect_stdout(io.StringIO()): bpy.ops.import_scene.fbx(filepath=p)
    return [o for o in bpy.data.objects if o not in old]


def node(nt, t, **k):
    n = nt.nodes.new(t)
    for a, b in k.items(): setattr(n, a, b)
    return n


def material(m, tdir, who):
    """rebuild as Principled: colour, normal, roughness from the specular map; skin gets subsurface, hair cards get alpha"""
    n = m.name.split(".")[0]; f = lambda s: next(iter(glob.glob(f"{tdir}/*{n.split('_', 1)[1]}_{s}.tga")), None); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = node(nt, "ShaderNodeOutputMaterial"); b = node(nt, "ShaderNodeBsdfPrincipled"); nt.links.new(b.outputs[0], out.inputs[0]); i = b.inputs
    def img(p, data=False): t = node(nt, "ShaderNodeTexImage"); t.image = bpy.data.images.load(p, check_existing=True); t.image.colorspace_settings.name = "Non-Color" if data else "sRGB"; return t
    c, nm, sp = f("color"), f("normal"), f("specular"); print(who, m.name, [os.path.basename(x) if x else None for x in (c, nm, sp)])
    if c: t = img(c); nt.links.new(t.outputs[0], i["Base Color"])
    if "opacity" in n: nt.links.new(t.outputs["Alpha"], i["Alpha"]); i["Roughness"].default_value = .55; return
    if nm: t = img(nm, True); q = node(nt, "ShaderNodeNormalMap"); q.inputs[0].default_value = .9; nt.links.new(t.outputs[0], q.inputs[1]); nt.links.new(q.outputs[0], i["Normal"])
    head, helmet = n.endswith("head"), "helmet" in n; lo, hi = (.62, .36) if head else ((.35, .12) if helmet else (.92, .5))
    if sp: t = img(sp, True); r = node(nt, "ShaderNodeMapRange"); r.inputs[1].default_value = 0; r.inputs[2].default_value = .6; r.inputs[3].default_value = lo; r.inputs[4].default_value = hi; nt.links.new(t.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], i["Roughness"])
    if head: i["Subsurface Weight"].default_value = .22; i["Subsurface Radius"].default_value = (1, .35, .18); i["Subsurface Scale"].default_value = .012
    if helmet: i["Coat Weight"].default_value = .4


for k, p in WHO.items():
    d = f"{R}/Assets/Avatars/{p}"; new = fbx(f"{d}/Export/{os.path.basename(p)}_facial.fbx")
    for o in new:
        o.name = f"{k}_{'rig' if o.type == 'ARMATURE' else 'mesh' if o.type == 'MESH' else o.name}"
        if o.type == "MESH":
            [material(m, d + "/Textures", k) for m in o.data.materials]; sk = o.data.shape_keys; keep = ("Basis", "AA_VI_", "AK_")
            for kb in [q for q in sk.key_blocks if not q.name.startswith(keep)]: o.shape_key_remove(kb)
        if o.animation_data: o.animation_data_clear()
base = set(bpy.data.objects); acts = set(bpy.data.actions)
for a in acts: bpy.data.actions.remove(a)
for p in sorted(glob.glob(f"{R}/Assets/Animations/*/*.fbx")):
    n = os.path.basename(p).split(".")[0]; old = set(bpy.data.actions); new = fbx(p); arm = next(o for o in new if o.type == "ARMATURE"); a = arm.animation_data.action; a.name = n; a.use_fake_user = True; print(n, a.frame_range[:], len(new))
    for o in new: bpy.data.objects.remove(o)
    for q in [q for q in bpy.data.actions if q not in old and q != a]: bpy.data.actions.remove(q)
for b in (bpy.data.armatures, bpy.data.meshes): [b.remove(x) for x in list(b) if x.users == 0]
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=False); print("saved", os.path.getsize(OUT) >> 20, "MB")

# ---- clips as plain arrays (30 fps): object location, euler, bone quaternions
import numpy as np
bones = [b.name for b in bpy.data.objects["teacher_rig"].data.bones]; Z = {"bones": np.array(bones)}
for a in list(bpy.data.actions):
    fc = {(f.data_path, f.array_index): f for f in a.layers[0].strips[0].channelbags[0].fcurves}; F = int(a.frame_range[1])
    def track(p, i, d):
        f = fc.get((p, i)); out = np.full(F, d, np.float32)
        if f: v = np.empty(len(f.keyframe_points) * 2, np.float32); f.keyframe_points.foreach_get("co", v); out = np.interp(np.arange(1, F + 1), v[::2], v[1::2]).astype(np.float32)
        return out
    Z[a.name + "/loc"] = np.stack([track("location", i, 0) for i in range(3)], 1); Z[a.name + "/rot"] = np.stack([track("rotation_euler", i, 0) for i in range(3)], 1)
    Z[a.name + "/q"] = np.stack([np.stack([track(f'pose.bones["{b}"].rotation_quaternion', i, 1.0 if i == 0 else 0.0) for i in range(4)], 1) for b in bones], 1)
    bpy.data.actions.remove(a)
np.savez_compressed(OUT.replace(".blend", "_clips.npz"), **Z)
# ---- uniform: remove the stock name tag and foreign badge
from PIL import Image, ImageDraw, ImageFont
p = f"{R}/Assets/Avatars/Professions/Fire_Male_01/Textures/m138_body_color.tga"; im = Image.open(p).convert("RGB"); d = ImageDraw.Draw(im); k = 2.048; q = lambda *v: tuple(int(x * k) for x in v)
def clone(src, dst): im.paste(im.crop(q(*src)), q(*dst)[:2])
clone((450, 262, 556, 292), (450, 226)); clone((400, 508 - 28, 448, 508 - 20), (400, 490)) if False else d.rectangle(q(404, 490, 443, 500), fill=(24, 26, 29))
f = ImageFont.truetype("/usr/share/fonts/opentype/inter/InterDisplay-Black.otf", 74); t = Image.new("RGBA", (300, 90)); ImageDraw.Draw(t).text((150, 45), "101", font=f, fill=(214, 214, 206, 235), anchor="mm"); t = t.rotate(180); im.paste(t, (int(501 * k) - 150, int(241 * k) - 45), t)
for cx in (153, 851):
    d.ellipse(q(cx - 14, 586, cx + 14, 632), fill=(176, 26, 30)); d.polygon([q(cx + x, 609 + y) for x, y in ((0, -17), (6, -6), (10, 5), (6, 14), (-6, 14), (-10, 5), (-5, -3), (-2, -8))], fill=(240, 176, 40)); d.polygon([q(cx + x, 609 + y) for x, y in ((0, -4), (4, 6), (3, 13), (-3, 13), (-4, 6))], fill=(255, 226, 120))
im.save(OUT.replace(".blend", "_uniform.png")); bpy.data.images[os.path.basename(p)].filepath = OUT.replace(".blend", "_uniform.png")
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=False); print("saved", os.path.getsize(OUT) >> 20, "MB")
