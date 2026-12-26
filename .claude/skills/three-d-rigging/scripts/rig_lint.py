"""Rig linter: check a Blender armature against strict, testable construction rules.

    blender -b rig.blend --python-exit-code 2 --python rig_lint.py -- --armature NAME [--report report.json]

Each rule returns PASS or FAIL with the offending items. The rules are generic: bone roles are read from name
prefixes, sides from an _L/_R or .L/.R suffix. This checks construction hygiene, not what the rig can do.
Exit 0 when every rule passes, 1 on any FAIL. The scene is only read, never modified or saved.
Requirements: Blender's bundled Python only (4.0 or later, for bone collections).
"""
import argparse
import json
import math
import re
import sys

import bpy

PREFIXES = ('CTRL_', 'MCH_', 'DEF_', 'UI_', 'OUT_', 'ORG_')
BONE_PATH = re.compile(r'pose\.bones\["([^"]+)"\]')


def parse(argv):
    ap = argparse.ArgumentParser(prog='rig_lint.py', description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--armature', required=True, help='name of the armature object')
    ap.add_argument('--report', help='optional JSON report path')
    ap.add_argument('--prefixes', default=','.join(PREFIXES), help='accepted role prefixes, comma separated')
    ap.add_argument('--symmetry-tolerance', type=float, default=1e-4, help='rest mirror tolerance, in armature units')
    ap.add_argument('--min-prebend', type=float, default=1.0, help='minimum rest bend of an IK chain, in degrees')
    ap.add_argument('--ground-pattern', default=r'foot|toe|heel', help='regex naming controls that touch the ground')
    return ap.parse_args(argv)


def dist(a, b):
    return math.sqrt(sum((p - q) ** 2 for p, q in zip(a, b)))


def bone_angle(a, b):
    """rest angle between two bones, in degrees"""
    u, v = ([t - h for h, t in zip(x.head_local, x.tail_local)] for x in (a, b))
    n = math.sqrt(sum(p * p for p in u) * sum(p * p for p in v))
    return math.degrees(math.acos(max(-1.0, min(1.0, sum(p * q for p, q in zip(u, v)) / n)))) if n else 0.0


def drivers(block):
    data = getattr(block, 'animation_data', None)
    return list(data.drivers) if data else []


def constraint_bones(con, arm):
    """bones of the armature read by a constraint (Armature constraints hold a list of targets)"""
    names = [getattr(con, a, '') for a, t in (('subtarget', 'target'), ('pole_subtarget', 'pole_target'))
             if getattr(con, t, None) == arm]
    names += [t.subtarget for t in getattr(con, 'targets', []) if getattr(t, 'target', None) == arm]
    return {n for n in names if n}


def ik_chain(pose_bone, count):
    """bones solved by an IK constraint, tip first; a chain count of 0 means up to the root"""
    chain = [pose_bone]
    while chain[-1].parent and (count == 0 or len(chain) < count):
        chain.append(chain[-1].parent)
    return chain


def lint(arm, opts):
    bones, pose = arm.data.bones, arm.pose.bones
    prefixes = tuple(p.strip() for p in opts.prefixes.split(',') if p.strip())
    node_trees = [(f'mat:{m.name}', m.node_tree) for m in bpy.data.materials if m.node_tree]
    result = {}

    def rule(name, bad, note=''):
        result[name] = {'status': 'FAIL' if bad else 'PASS', 'n': len(bad), 'items': sorted(bad)[:25], 'note': note}

    rule('R1_role_prefix', [b.name for b in bones if not b.name.startswith(prefixes)],
         'name = ROLE_function[_index]_side')
    rule('R2_only_DEF_deforms', [b.name for b in bones if b.use_deform != b.name.startswith('DEF_')],
         'controls and mechanisms never deform; a DEF bone follows them')
    rule('R3_skin_only_DEF',
         [f'{o.name}:{g.name}' for o in bpy.data.objects
          if o.type == 'MESH' and any(m.type == 'ARMATURE' and m.object == arm for m in o.modifiers)
          for g in o.vertex_groups if g.name in bones and not g.name.startswith('DEF_')],
         'vertex groups name DEF bones only')

    asym = []
    for b in bones:
        if b.name.endswith(('_L', '.L')) and not b.name.startswith('UI_'):
            other = bones.get(b.name[:-1] + 'R')
            if other is None:
                asym.append(f'{b.name} (no right side)')
                continue
            gap = max(dist((-p[0], p[1], p[2]), q) for p, q in ((b.head_local, other.head_local),
                                                               (b.tail_local, other.tail_local)))
            if gap > opts.symmetry_tolerance:
                asym.append(f'{b.name} off by {gap:.5f}')
    rule('R4_mirror_symmetry', asym, f'mirror across X, tolerance {opts.symmetry_tolerance:g} armature units')

    dead = []
    for tag, block in [('rig', arm), ('armature data', arm.data)] + node_trees:
        for curve in drivers(block):
            drv = curve.driver
            if drv.type != 'SCRIPTED':
                continue
            names = {v.name for v in drv.variables}
            used = {n for n in names if re.search(r'\b' + re.escape(n) + r'\b', drv.expression)}
            live = used or re.search(r'\b(?:frame|self|depsgraph)\b', drv.expression)
            if names - used or not live:
                dead.append(f'{tag}:{curve.data_path}[{curve.array_index}] = {drv.expression!r}')
    rule('R5_no_dead_or_constant_driver', dead, 'a constant belongs in the value, not in a driver')

    used = {b.name for b in bones if b.use_deform or b.name.startswith(('CTRL_', 'UI_'))}
    for pb in pose:
        for con in pb.constraints:
            used |= constraint_bones(con, arm)
            if con.type == 'IK':       # bones solved by the chain are not orphans
                used |= {c.name for c in ik_chain(pb, con.chain_count)}
        if pb.custom_shape_transform:
            used.add(pb.custom_shape_transform.name)
    for block in [arm, arm.data] + [tree for _, tree in node_trees]:
        for curve in drivers(block):
            for var in curve.driver.variables:
                for target in var.targets:
                    if target.bone_target:
                        used.add(target.bone_target)
                    used |= set(BONE_PATH.findall(target.data_path or ''))
    for b in bones:
        used |= {h.name for h in (b.bbone_custom_handle_start, b.bbone_custom_handle_end) if h}
    for o in bpy.data.objects:
        for con in o.constraints:
            used |= constraint_bones(con, arm)
        used |= {m.subtarget for m in o.modifiers if m.type == 'HOOK' and m.object == arm and m.subtarget}
        if o.parent == arm and o.parent_type == 'BONE':
            used.add(o.parent_bone)
    for name in list(used):            # an ancestor of a useful bone is useful
        parent = bones[name].parent if name in bones else None
        while parent:
            used.add(parent.name)
            parent = parent.parent
    rule('R6_no_orphan_mechanism', [b.name for b in bones if b.name not in used],
         'a bone nobody reads is dead weight and a future bug')

    rule('R7a_control_has_shape', [b.name for b in bones if b.name.startswith('CTRL_') and not pose[b.name].custom_shape],
         'every control is drawn')
    rule('R7b_mechanism_hidden',
         [b.name for b in bones if b.name.startswith(('MCH_', 'DEF_', 'OUT_', 'ORG_'))
          and not b.hide and (any(c.is_visible for c in b.collections) or not b.collections)],
         'mechanism and deform bones sit in hidden bone collections')
    rule('R8_channels_locked_to_purpose',
         [f'{b.name} (9 free channels)' for b in bones if b.name.startswith('CTRL_') and b.parent
          and not any(list(pose[b.name].lock_location) + list(pose[b.name].lock_rotation) + list(pose[b.name].lock_scale))],
         'unlock only the channels the guide documents; approximation: a child control locks at least one')

    ik = []
    for pb in pose:
        for con in pb.constraints:
            if con.type != 'IK':
                continue
            chain = ik_chain(pb, con.chain_count)
            if len(chain) < 2:
                continue
            bend = max(bone_angle(bones[p.name], bones[q.name]) for p, q in zip(chain, chain[1:]))
            if bend < opts.min_prebend:
                ik.append(f'{pb.name} straight at rest ({bend:.2f} deg)')
            if not con.pole_target:
                ik.append(f'{pb.name} no pole')
    rule('R9_ik_prebend_and_pole', ik, f'pre-bend of at least {opts.min_prebend:g} deg toward the pole')

    scaled = []
    for b in bones:
        if b.name.startswith('CTRL_') and re.search(opts.ground_pattern, b.name, re.IGNORECASE):
            parent = b.parent
            while parent:
                if any(c.type in ('MAINTAIN_VOLUME', 'COPY_SCALE') for c in pose[parent.name].constraints):
                    scaled.append(f'{b.name} under {parent.name}')
                    break
                parent = parent.parent
    rule('R10_contacts_not_scaled', scaled, 'a squash must not resize what touches the ground')
    return result


def main():
    opts = parse(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
    arm = bpy.data.objects.get(opts.armature)
    if arm is None or arm.type != 'ARMATURE':
        found = [o.name for o in bpy.data.objects if o.type == 'ARMATURE']
        print(f'ERROR: no armature named {opts.armature!r}; armatures in this file: {found}', file=sys.stderr)
        sys.exit(2)
    result = lint(arm, opts)
    print('LINT', arm.name, json.dumps({k: v['status'] for k, v in result.items()}))
    for name, r in result.items():
        if r['status'] == 'FAIL':
            print(' ', name, r['n'], r['items'][:8], '|', r['note'])
    if opts.report:
        with open(opts.report, 'w', encoding='utf-8') as stream:
            json.dump({'armature': arm.name, 'rules': result}, stream, indent=1)
    sys.exit(1 if any(r['status'] == 'FAIL' for r in result.values()) else 0)


if __name__ == '__main__':
    main()
