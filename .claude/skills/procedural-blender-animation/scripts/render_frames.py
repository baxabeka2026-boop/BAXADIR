"""Resumable render, files named by FILM frame.
blender -b SHOT.blend --python-exit-code 3 --python render_frames.py -- film.json OUTDIR [all | 7,33 | 10-40] [--samples N] [--percent N] [--draft] [--cpu]
A frame is skipped only if it was rendered from the same scene build with the same settings (record in OUTDIR/render_SHOT.json); otherwise it is replaced.
Each frame is written to a temporary name then renamed, so an interruption never leaves a truncated file.
Refuses a draft scene, and a scene whose modules, dependencies, base file or own settings changed since assembly."""
import bpy, sys, os, json, time, hashlib
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from film_timeline import Timeline, digest


def gpu():
    addon = bpy.context.preferences.addons.get('cycles')
    if not addon: return ''
    p = addon.preferences
    for kind in ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
        try: p.compute_device_type = kind
        except TypeError: continue
        p.get_devices(); hit = [d for d in p.devices if d.type == kind]
        if hit:
            for d in p.devices: d.use = d.type == kind
            return kind
    return ''


def save(path, data):
    with open(path + '.tmp', 'w', encoding='utf-8') as f: json.dump(data, f)
    os.replace(path + '.tmp', path)


def main():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if len(a) < 2: raise SystemExit(__doc__)
    draft, cpu = '--draft' in a, '--cpu' in a; opt = lambda n: int(a[a.index(n) + 1]) if n in a else None
    t = Timeline(a[0]); out = os.path.abspath(a[1]); sc = bpy.context.scene; r = sc.render; shot = sc.get('film_shot')
    if not shot: raise RuntimeError('this scene was not built by assemble_shot.py')
    if not draft:
        if sc.get('film_draft'): raise RuntimeError(f"DRAFT SCENE REFUSED: {sc['film_draft']}")
        old = [p + ('' if os.path.isfile(p) else ' (gone)') for p, h in json.loads(sc['film_sources']).items() if not os.path.isfile(p) or digest(p) != h]
        if sc.get('film_settings') != t.settings(shot): old.append('film.json (this shot or the common settings)')
        if old: raise RuntimeError(f'STALE SCENE REFUSED, reassemble: changed since assembly {old}')
    s = t.by_id[shot]; which = a[2] if len(a) > 2 and not a[2].startswith('--') else 'all'; frames = []
    for p in (f"{s['start']}-{s['end']}" if which == 'all' else which).split(','): q = p.split('-'); frames += range(int(q[0]), int(q[-1]) + 1)
    out_of_shot = [F for F in frames if not s['start'] <= F <= s['end']]
    if out_of_shot: raise RuntimeError(f"frames outside shot {shot} ({s['start']}-{s['end']}): {out_of_shot}")
    cycles = r.engine == 'CYCLES'
    if cycles:
        kind = '' if cpu else gpu()
        if not kind and not cpu: raise RuntimeError('no GPU device found; pass --cpu to accept a slow render')
        sc.cycles.device = 'GPU' if kind else 'CPU'; sc.cycles.samples = opt('--samples') or t.data.get('samples', sc.cycles.samples); sc.cycles.use_animated_seed = False; print('DEVICE', kind or 'CPU', flush=True)
    form = t.data.get('format', 'PNG16'); exr = form == 'EXR'; ext = 'exr' if exr else 'png'
    r.use_persistent_data = True; r.use_motion_blur = t.shutter > 0; r.motion_blur_position = 'CENTER'; r.use_file_extension = True; r.image_settings.file_format = 'OPEN_EXR' if exr else 'PNG'; r.image_settings.color_depth = '8' if form == 'PNG' else '16'
    if opt('--percent'): r.resolution_percentage = opt('--percent')
    os.makedirs(out, exist_ok=True); record = os.path.join(out, f'render_{shot}.json'); done = {}
    if os.path.isfile(record):
        with open(record, encoding='utf-8') as f: done = json.load(f)
    build = hashlib.sha256((sc.get('film_settings', '') + sc.get('film_sources', '')).encode()).hexdigest()[:16]
    sign = {'build': build, 'samples': sc.cycles.samples if cycles else 0, 'percent': r.resolution_percentage, 'draft': bool(sc.get('film_draft'))}; kept = 0
    for F in frames:
        dst = os.path.join(out, f'f_{F:04d}.{ext}'); seen = os.path.isfile(dst)
        if seen and done.get(str(F)) == sign: kept += 1; continue
        if seen: print(f'REPLACING {F}: ' + ('other build or settings' if str(F) in done else 'no record of its origin'), flush=True)
        t0 = time.time(); i, u = t.split(F, shot); r.motion_blur_shutter = max(t.shutter_at(F, shot), .001)
        if cycles: sc.cycles.seed = F
        sc.frame_set(i, subframe=u); tmp = os.path.join(out, f'_tmp_{F:04d}.{ext}'); r.filepath = tmp; bpy.ops.render.render(write_still=True)
        if done.pop(str(F), None): save(record, done)               # never leave a record describing another image
        os.replace(tmp, dst); done[str(F)] = sign; save(record, done)
        print(f'FRAME {F} shot {shot} local {i}+{u:.3f} shutter {r.motion_blur_shutter:.3f} {time.time() - t0:.1f}s', flush=True)
    print(f'DONE {shot}: {len(frames) - kept} rendered, {kept} already valid', flush=True)


main()
