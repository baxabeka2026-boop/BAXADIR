"""Probe limbs on EVALUATED bones, half frames included: length, elbow, hold, extremity speed, key density. IK or FK, any chain of two segments.
blender -b shot.blend --python-exit-code 3 --python limb_probe.py -- RIG 10-60 --chain UPPER,LOWER[,HAND] [--chain ...]
    [--body BONE] [--hold 30-42] [--keys REGEX] [--tol 1.0] [--report out.json]
RIG: armature object. Joints read: head of UPPER, head of LOWER, head of HAND (or tail of LOWER). Speed on screen is read at the tail of the last bone named. Name the bones that really carry the geometry, not an IK target.
--body: bone whose space is used for the hold and for the speed on screen, so that travel and camera moves are not counted.
--hold: range where the pose is meant to stand still (repeatable). --keys: controls whose keys are counted. --tol: accepted length change, percent of rest.
Exit code 1 when a segment changes length beyond --tol or when the extremity never moves (wrong bone, or a control that drives nothing)."""
import bpy, json, math, re, sys


def options():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if len(a) < 2: sys.exit(__doc__)
    o = {'rig': a[0], 'range': span(a[1]), 'chain': [], 'hold': [], 'body': None, 'keys': None, 'tol': 1.0, 'report': None}; i = 2
    while i < len(a):
        k = a[i].lstrip('-')
        if k not in o or k in ('rig', 'range') or i + 1 >= len(a): sys.exit(f'unknown or incomplete option {a[i]}')
        v = a[i + 1]; i += 2
        if k == 'chain': o[k].append(v.split(','))
        elif k == 'hold': o[k].append(span(v))
        else: o[k] = float(v) if k == 'tol' else v
    if not o['chain'] or any(len(c) not in (2, 3) for c in o['chain']): sys.exit('--chain UPPER,LOWER[,HAND] is required')
    return o


def span(s): p = s.split('-'); return int(p[0]), int(p[-1])


def curves(rig):
    ad = rig.animation_data; act = ad.action if ad else None
    if not act: return []
    if hasattr(act, 'layers') and act.layers: return [f for l in act.layers for s in l.strips for b in s.channelbags for f in b.fcurves]
    return list(getattr(act, 'fcurves', []))


def reversals(v, step):
    n = d = 0; e = v[0]                                      # e: last extreme; a change of direction counts beyond `step`
    for q in v[1:]:
        if (q - e)*d > 0 or (d == 0 and abs(q - e) > step): d = 1 if q > e else -1; e = q
        elif d and abs(q - e) > step: n += 1; d = -d; e = q
    return n


def main():
    o = options(); sc = bpy.context.scene; rig = bpy.data.objects.get(o['rig'])
    if not rig or rig.type != 'ARMATURE': sys.exit(f"no armature {o['rig']!r}")
    names = [n for c in o['chain'] for n in c] + ([o['body']] if o['body'] else []); lost = [n for n in names if n not in rig.pose.bones]
    if lost: sys.exit(f'bones not found: {lost}')
    from bpy_extras.object_utils import world_to_camera_view as project
    B = rig.pose.bones; R = rig.data.bones; a, b = o['range']; times = [a + k/2 for k in range(2*(b - a) + 1)]; px = (sc.render.resolution_x, sc.render.resolution_y); data = {i: [] for i in range(len(o['chain']))}
    for t in times:
        sc.frame_set(int(t), subframe=t % 1); dg = bpy.context.evaluated_depsgraph_get(); ev = rig.evaluated_get(dg); W = ev.matrix_world; P = ev.pose.bones
        M = W @ P[o['body']].matrix if o['body'] else None; cam = sc.camera
        view = lambda p: project(sc, cam, p) if cam else None
        for i, c in enumerate(o['chain']):
            s, e = W @ P[c[0]].head, W @ P[c[1]].head; w = W @ (P[c[2]].head if len(c) == 3 else P[c[1]].tail); u, v = e - s, w - e; q = view(W @ P[c[-1]].tail); r = view(M.translation) if M else None
            data[i].append(dict(t=t, up=u.length, low=v.length, elbow=math.degrees(u.angle(v)) if u.length*v.length else 0., local=(M.inverted() @ w) if M else w.copy(), scr=((q.x - (r.x if r else 0))*px[0], (q.y - (r.y if r else 0))*px[1]) if q else None))
    out = {'rig': o['rig'], 'range': [a, b], 'half_frames': len(times), 'chains': {}}; bad = []
    scale = rig.matrix_world.to_scale(); S = sum(scale)/3
    for i, c in enumerate(o['chain']):
        D = data[i]; whole = D[::2]; end = R[c[2]].head_local if len(c) == 3 else R[c[1]].tail_local
        rest = ((R[c[1]].head_local - R[c[0]].head_local).length*S, (end - R[c[1]].head_local).length*S); ch = {}
        for n, k, r in (('upper', 'up', rest[0]), ('lower', 'low', rest[1])):
            x = max(D, key=lambda q: abs(q[k] - r)); pct = 100*(x[k] - r)/r if r else 0.; ch[n] = {'rest': round(r, 5), 'min': round(min(q[k] for q in D), 5), 'max': round(max(q[k] for q in D), 5), 'worst_percent': round(pct, 2), 'at': x['t']}
            if abs(pct) > o['tol']: bad.append(f"{c[0]}: {n} segment {pct:+.1f} % at {x['t']}")
        E = [q['elbow'] for q in whole]; J = [(abs(y - x), whole[k + 1]['t']) for k, (x, y) in enumerate(zip(E, E[1:]))] or [(0., a)]
        ch['elbow_deg'] = {'min': round(min(E), 1), 'max': round(max(E), 1), 'largest_step': round(max(J)[0], 1), 'arriving_at': max(J)[1], 'reversals_over_2deg': reversals(E, 2)}
        travel = max((q['local'] - D[0]['local']).length for q in D); ch['extremity_travel'] = round(travel, 5)
        if travel < 1e-6 and max(E) - min(E) < 1e-3 and not o['hold']: bad.append(f'{c[-1]}: never moves; wrong bone, or a control that drives nothing')
        if whole[0]['scr']:
            V = [(math.dist(x['scr'], y['scr']), y['t']) for x, y in zip(whole, whole[1:])] or [(0., a)]; k = max(range(len(V)), key=lambda n: V[n][0])
            ch['screen_px_per_frame'] = {'fastest': round(V[k][0], 1), 'arriving_at': V[k][1], 'around': [[int(t), round(v, 1)] for v, t in V[max(0, k - 4):k + 3]]}
        ch['holds'] = [{'range': h, 'drift': round(max(((q['local'] - p['local']).length for q in H for p in H), default=0.), 6)} for h in o['hold'] for H in [[q for q in D if h[0] <= q['t'] <= h[1]]]]
        out['chains'][','.join(c)] = ch
    if o['keys']:
        n = {}
        for f in curves(rig):
            m = re.search(r'pose\.bones\["(.+?)"\]', f.data_path)
            if m and re.search(o['keys'], m[1]): n[m[1]] = max(n.get(m[1], 0), sum(a <= k.co[0] <= b for k in f.keyframe_points))
        out['keys_per_control'] = n; out['keyed_almost_every_frame'] = sorted(k for k, v in n.items() if b - a >= 10 and v > .8*(b - a + 1))
    out['status'] = 'FAIL' if bad else 'PASS'; out['faults'] = bad; txt = json.dumps(out, indent=1); print(txt)
    if o['report']:
        with open(o['report'], 'w', encoding='utf-8') as f: f.write(txt)
    print('LIMB PROBE', out['status'], '; '.join(bad), flush=True)
    if bad: sys.exit(1)


main()
