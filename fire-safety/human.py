"""Realistic people for the film: Microsoft Rocketbox avatars (MIT licence) driven by motion-capture clips, plus look-at, arm IK, finger poses and Uzbek lip sync.
Everything is solved in plain matrices, so a pose is a pure function of its arguments."""
import math, os
import bpy
import numpy as np
from mathutils import Matrix, Quaternion as Q, Vector as V, Euler

DIR = os.environ.get("HUMANS", os.path.join(os.path.dirname(os.path.abspath(__file__)), "out", "humans"))
Z = np.load(os.path.join(DIR, "humans_clips.npz")); CLIP = {}
BN = [str(b) for b in Z["bones"]]; IX = {b[6:]: i for i, b in enumerate(BN)}


def clip(n):
    if n not in CLIP: CLIP[n] = (Z[n + "/loc"], Z[n + "/rot"], Z[n + "/q"])
    return CLIP[n]


def sample(n, t, loop=True, travel=False):
    """clip n at t seconds: location, euler, quaternions; ping-pong for gestures, wrap for gaits"""
    L, R, K = clip(n); F = len(L) - 1; x = t * 30
    if loop == "wrap": base = math.floor(x / (F - 1)); x = x - base * (F - 1)
    elif loop: x = abs((x + F) % (2 * F) - F); base = 0
    else: x = min(max(x, 0), F); base = 0
    i = min(int(x), F - 1); u = x - i; l = L[i] * (1 - u) + L[i + 1] * u; r = R[i] * (1 - u) + R[i + 1] * u; a, b = K[i], K[i + 1]; s = np.sign((a * b).sum(-1, keepdims=True)); s[s == 0] = 1; k = a * (1 - u) + b * s * u; k /= np.linalg.norm(k, axis=-1, keepdims=True)
    l = l.copy()
    if loop == "wrap" and not travel: l[1] -= L[0][1] + (L[-1][1] - L[0][1]) * x / F
    return l, r, k


FINGERS = {"open": (0, 0, 0, 0, 0), "relax": (.15, .25, .3, .35, .4), "point": (.55, 0, 1, 1, 1), "fist": (.7, 1, 1, 1, 1), "hold": (.35, .5, .55, .6, .65), "pinch": (.45, .55, .7, .85, .95), "flat": (0, .04, .04, .04, .06), "two": (.7, 0, 0, 1, 1)}


class Human:
    def __init__(s, name, loc=(0, 0, 0), scale=1.0, sub=1):
        with bpy.data.libraries.load(os.path.join(DIR, "humans.blend")) as (a, b): b.objects = [f"{name}_rig", f"{name}_mesh"]
        s.name = name; s.rig, s.mesh = b.objects; s.root = bpy.data.objects.new(name, None); sc = bpy.context.scene.collection.objects
        for o in (s.root, s.rig, s.mesh): sc.link(o)
        s.rig.parent = s.root; s.root.location = loc; s.root.scale = (scale,) * 3; s.sc = scale; s.objs = [s.root, s.rig, s.mesh]; s.att = []; s.rig.show_in_front = False
        if sub: m = s.mesh.modifiers.new("sub", "SUBSURF"); m.levels = m.render_levels = sub; m.boundary_smooth = "PRESERVE_CORNERS"
        s.mesh.data.polygons.foreach_set("use_smooth", [True] * len(s.mesh.data.polygons)); s.keys = s.mesh.data.shape_keys.key_blocks; s.face_on = {}
        B = s.rig.data.bones; s.pb = [s.rig.pose.bones[b] for b in BN]; s.par = [BN.index(B[b].parent.name) if B[b].parent else -1 for b in BN]; s.rest = [B[b].matrix_local.copy() for b in BN]
        s.rl = [(s.rest[p].inverted() @ m) if p >= 0 else m for m, p in zip(s.rest, s.par)]; s.kids = [[j for j, p in enumerate(s.par) if p == i] for i in range(len(BN))]
        s.len = {(k, sd): (s.rest[IX[f"{sd} {c}"]].translation - s.rest[IX[f"{sd} {k}"]].translation).length for sd in "LR" for k, c in (("UpperArm", "Forearm"), ("Forearm", "Hand"))}
        s.hf = s.rest[IX["Head"]].to_3x3().inverted() @ V((1, 0, 0)); s.hand = {}
        for sd in "LR":
            H = s.rest[IX[sd + " Hand"]].inverted(); g = lambda f: H @ s.rest[IX[f"{sd} {f}"]].translation; d = g("Finger2").normalized(); a = (g("Finger1") - g("Finger4")).normalized(); n = (a.cross(d) if sd == "R" else d.cross(a)).normalized(); s.hand[sd] = (d, n)
        s.rz = Matrix.Rotation(-math.pi / 2, 4, "Z")

    # matrices in armature space
    def _fk(s, i, stack=True):
        p = s.par[i]; s.M[i] = (s.M[p] @ s.rl[i] if p >= 0 else s.rl[i]) @ s.q[i].to_matrix().to_4x4()
        for k in s.kids[i]: s._fk(k)

    def _turn(s, i, rot):
        """rotate bone i by a rotation given in armature space, about its own head"""
        M = s.M[i]; N = rot.to_matrix().to_4x4() @ M.to_3x3().to_4x4(); p = s.par[i]; base = (s.M[p] @ s.rl[i] if p >= 0 else s.rl[i]); s.q[i] = (base.to_3x3().inverted() @ N.to_3x3()).to_quaternion(); s._fk(i)

    def pose(s, clip="m_idle_neutral_01", t=0, loop=True, mix=None, lh=None, rh=None, look=None, face=None, lean=(0, 0, 0), curl=None, z=0, tilt=0, feet=False, drop=1.0):
        """lh/rh: dict(p=(x,y,z) in root space, pole=, d=finger direction, n=palm normal, f=finger pose, w=weight). look: (yaw, pitch) extra, or ('at', world point, weight)"""
        l, r, k = sample(clip, t, loop)
        if mix:
            l2, r2, k2 = sample(mix[0], mix[1], loop); w = mix[2]; l = l * (1 - w) + l2 * w; r = r * (1 - w) + r2 * w; sg = np.sign((k * k2).sum(-1, keepdims=True)); sg[sg == 0] = 1; k = k * (1 - w) + k2 * sg * w; k /= np.linalg.norm(k, axis=-1, keepdims=True)
        if feet:                                                                     # remember where the feet stand before the hips go down
            s.rig.rotation_euler = r; s.G = Matrix.Translation(l) @ Euler(r).to_matrix().to_4x4() @ Matrix.Scale(.01, 4); s.q = [Q(x) for x in k.tolist()]; s.M = [None] * len(BN); [s._fk(i) for i, p in enumerate(s.par) if p < 0]; st = {sd: s.G @ s.M[IX[sd + " Foot"]] for sd in "LR"}
        s.rig.location = (l[0], l[1], l[2] + z); s.rig.rotation_euler = r; s.G = Matrix.Translation(s.rig.location) @ Euler(r).to_matrix().to_4x4() @ Matrix.Scale(.01, 4); s.q = [Q(x) for x in k.tolist()]; s.M = [None] * len(BN)
        for i, p in enumerate(s.par):
            if p < 0: s._fk(i)
        A = s.G.to_3x3().normalized().inverted(); ax = lambda v: (A @ V(v)).normalized()           # root space direction -> armature space
        if any(lean):
            for b, w in (("Spine", .4), ("Spine1", .3), ("Spine2", .3)):
                for v, a in zip(((1, 0, 0), (0, 1, 0), (0, 0, 1)), lean):
                    if a: s._turn(IX[b], Q(ax(v), a * w))
        if look:
            hd = IX["Head"]
            if look[0] == "at":
                tgt = s.G.inverted() @ (s.root.matrix_basis.inverted() @ V(look[1])); f = (s.M[hd].to_3x3() @ s.hf).normalized(); eye = s.M[hd].translation + f * 9 + s.M[hd].to_3x3() @ (s.rest[hd].to_3x3().inverted() @ V((0, 0, 1))) * 9; q = f.rotation_difference((tgt - eye).normalized()); w = look[2]; s._turn(IX["Neck"], Q().slerp(q, w * .35))
                f = (s.M[hd].to_3x3() @ s.hf).normalized(); q = f.rotation_difference((tgt - eye).normalized()); s._turn(hd, Q().slerp(q, w))
            if look[0] != "at" or len(look) > 3:
                y, p = look if look[0] != "at" else look[3:5]; s._turn(IX["Neck"], Q(ax((0, 0, 1)), y * .4)); s._turn(hd, Q(ax((0, 0, 1)), y * .6)); s._turn(hd, Q(ax((1, 0, 0)), p))
        if feet:
            for sd in "LR":
                th, ca, fo = (IX[f"{sd} {n}"] for n in ("Thigh", "Calf", "Foot")); W = s.G.inverted() @ st[sd]; S = s.M[th].translation.copy(); T = W.translation; L1, L2 = (s.rest[ca].translation - s.rest[th].translation).length, (s.rest[fo].translation - s.rest[ca].translation).length; d = T - S; L = min(d.length, (L1 + L2) * .999); n = d.normalized(); a = (L1 * L1 - L2 * L2 + L * L) / (2 * L); hh = math.sqrt(max(0, L1 * L1 - a * a)); pole = A @ V((0, -1, 0)); pole = (pole - n * pole.dot(n)).normalized(); E = S + n * a + pole * hh
                s._turn(th, (s.M[ca].translation - S).normalized().rotation_difference((E - S).normalized())); s._turn(ca, (s.M[fo].translation - s.M[ca].translation).normalized().rotation_difference((T - s.M[ca].translation).normalized())); s._turn(fo, (W.to_3x3().normalized() @ s.M[fo].to_3x3().normalized().transposed()).to_quaternion())
        if tilt: s._turn(IX["Head"], Q(ax((0, 1, 0)), tilt))
        Gi = s.G.inverted()
        if drop:                                                                      # the clips hold the arms away from the body: let hanging arms fall naturally
            for sd, sg in (("L", 1), ("R", -1)):
                u, ha = IX[sd + " UpperArm"], IX[sd + " Hand"]; S, T = s.G @ s.M[u].translation, s.G @ s.M[ha].translation; L = (s.len["UpperArm", sd] + s.len["Forearm", sd]) * .01; d = T - S; out = d.x * sg; k = min(1, max(0, (-d.z / L - .22) / .36)) * drop
                if out > .05 and k > 0: e = d.copy(); e.x = sg * (out * (1 - k) + (.03 + .2 * out) * k); s._turn(u, (A @ d).normalized().rotation_difference((A @ e).normalized()))
        for sd, h in (("L", lh), ("R", rh)):
            if not h: continue
            w = h.get("w", 1); u, fo, ha = (IX[f"{sd} {n}"] for n in ("UpperArm", "Forearm", "Hand"))
            if "p" in h and w > 0:
                S = s.M[u].translation.copy(); cur = s.M[ha].translation.copy(); T = cur.lerp(Gi @ V(h["p"]), w); L1, L2 = s.len["UpperArm", sd], s.len["Forearm", sd]; d = T - S; L = min(max(d.length, abs(L1 - L2) + 1), (L1 + L2) * .998); n = d.normalized(); T = S + n * L
                a = (L1 * L1 - L2 * L2 + L * L) / (2 * L); hh = math.sqrt(max(0, L1 * L1 - a * a)); pole = A @ V(h.get("pole", ((-.5 if sd == "R" else .5), .35, -1))); pole = (pole - n * pole.dot(n)).normalized(); E = S + n * a + pole * hh
                s._turn(u, (s.M[fo].translation - S).normalized().rotation_difference((E - S).normalized())); s._turn(fo, (s.M[ha].translation - s.M[fo].translation).normalized().rotation_difference((T - s.M[fo].translation).normalized()))
            if "d" in h and w > 0:
                ld, ln = s.hand[sd]; R0 = s.M[ha].to_3x3(); fr = lambda d, n: Matrix((d, n, d.cross(n))).transposed()
                d1 = ax(h["d"]); n1 = ax(h["n"]); n1 = (n1 - d1 * n1.dot(d1)).normalized(); d0 = (R0 @ ld).normalized(); n0 = R0 @ ln; n0 = (n0 - d0 * n0.dot(d0)).normalized(); s._turn(ha, Q().slerp((fr(d1, n1) @ fr(d0, n0).transposed()).to_quaternion(), w))
            if "f" in h:
                c = FINGERS[h["f"]] if isinstance(h["f"], str) else h["f"]; ld, ln = s.hand[sd]; R0 = s.M[ha].to_3x3(); axis = (R0 @ ld).cross(R0 @ ln).normalized(); th = (R0 @ ln).normalized()
                for j in range(5):
                    for seg in ("", "1", "2"):
                        b = IX.get(f"{sd} Finger{j}{seg}")
                        if b is None: continue
                        if w > .5: s.q[b] = Q() if j else s.q[b]; s._fk(b)
                        if j == 0: s._turn(b, Q((R0 @ ld).normalized(), (c[0] * .5) * (1 if sd == "L" else -1) * (1 if seg == "" else .3)) @ Q(axis, c[0] * .35))
                        else: s._turn(b, Q(axis, c[j] * (1.15 if seg == "" else 1.45 if seg == "1" else .9) + .06))
        for p, q in zip(s.pb, s.q): p.rotation_quaternion = q
        f = dict(face or {})
        for n in s.face_on:
            if n not in f: s.keys[n].value = 0
        for n, v in f.items(): s.keys[n].value = min(1, max(0, v))
        s.face_on = f
        for o, b, m in s.att: o.matrix_basis = s.world(b) @ m

    def world(s, bone): return s.root.matrix_basis @ s.G @ s.M[IX[bone]] @ Matrix.Scale(100, 4)
    def attach(s, o, bone, m): s.att.append((o, bone, m)); s.objs.append(o)
    def grip(s, sd, off=.09):
        """world position of the palm centre and the palm frame (columns: finger direction, palm normal, across)"""
        M = s.world(f"{sd} Hand"); d, n = s.hand[sd]; R = M.to_3x3().normalized(); d, n = (R @ d).normalized(), (R @ n).normalized(); return M.translation + d * off + n * .03, Matrix((d, n, d.cross(n))).transposed()
    def turn(s, a): s.root.rotation_euler = (0, 0, a)


# ------------------------------------------------------------------ Uzbek lip sync: letters -> visemes
VI = {"a": ("AA_VI_10_aa", .62), "o": ("AA_VI_13_O", .8), "e": ("AA_VI_11_E", .7), "i": ("AA_VI_12_I", .6), "u": ("AA_VI_14_U", .8), "ö": ("AA_VI_14_U", .7), "y": ("AA_VI_12_I", .4), "m": ("AA_VI_01_PP", 1), "b": ("AA_VI_01_PP", 1), "p": ("AA_VI_01_PP", 1), "f": ("AA_VI_02_FF", .9), "v": ("AA_VI_02_FF", .7),
      "t": ("AA_VI_04_DD", .6), "d": ("AA_VI_04_DD", .6), "n": ("AA_VI_08_nn", .6), "l": ("AA_VI_08_nn", .6), "s": ("AA_VI_07_SS", .7), "z": ("AA_VI_07_SS", .7), "š": ("AA_VI_06_CH", .8), "č": ("AA_VI_06_CH", .8), "j": ("AA_VI_06_CH", .8), "k": ("AA_VI_05_KK", .5), "g": ("AA_VI_05_KK", .5), "q": ("AA_VI_05_KK", .5), "x": ("AA_VI_05_KK", .4), "h": ("AA_VI_10_aa", .25), "r": ("AA_VI_09_RR", .6)}


def lipsync(words, frames, fps, env=None):
    names = sorted({v[0] for v in VI.values()}); W = {n: np.zeros(frames, np.float32) for n in names}; t = np.arange(frames) / fps
    for w in words:
        x = w["w"].lower()
        for a, b in (("o'", "ö"), ("oʻ", "ö"), ("g'", "g"), ("gʻ", "g"), ("sh", "š"), ("ch", "č"), ("ng", "n")): x = x.replace(a, b)
        L = [c for c in x if c in VI]
        if not L: continue
        d = np.array([1.5 if c in "aoeiuö" else .8 for c in L]); e = np.concatenate([[0], np.cumsum(d) / d.sum()]) * (w["e"] - w["s"]) + w["s"]
        for c, a, b in zip(L, e, e[1:]):
            n, amp = VI[c]; m = (a + b) / 2 - .03; h = max((b - a) * .75, .055); W[n] = np.maximum(W[n], amp * np.clip(1 - np.abs(t - m) / h, 0, 1) ** .7)
    return [{n: float(W[n][f] * (1 if env is None else .55 + .45 * min(1, env[f] * 1.4))) for n in names if W[n][f] > .01} for f in range(frames)]
