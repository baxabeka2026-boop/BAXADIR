"""Build one shot scene from ordered role modules. Refuses to save an incomplete scene.
blender -b BASE.blend --python-exit-code 3 --python assemble_shot.py -- film.json SHOT OUT.blend [--draft]
Each module listed in film.json exposes apply(scene, shot_id), replayable without duplicates. Optional: check(scene, shot_id) -> list of problems.
--draft tolerates missing or failing modules; the scene is marked and render_frames.py refuses it for the final."""
import bpy, sys, os, json, time, importlib.util, traceback
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from film_timeline import Timeline, digest


def main():
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if len(a) < 3: raise SystemExit(__doc__)
    draft = '--draft' in a; film, shot, out = a[:3]; t = Timeline(film); sc = bpy.context.scene; t0 = time.time(); faults = []; done = []; base = bpy.data.filepath
    if shot not in t.by_id: raise RuntimeError(f'unknown shot {shot}: {list(t.by_id)}')
    missing = [m for m in t.modules() if not os.path.isfile(m)]; depends = t.depends(shot)
    if missing and not draft: raise RuntimeError(f'ASSEMBLY REFUSED, missing modules: {missing}')
    faults += [f'missing {os.path.basename(m)}' for m in missing]
    for i, m in enumerate(t.modules()):
        if m in missing: continue
        sys.path.insert(0, os.path.dirname(m)); spec = importlib.util.spec_from_file_location(f'role_{i}_{os.path.splitext(os.path.basename(m))[0]}', m); mod = importlib.util.module_from_spec(spec)
        try:
            spec.loader.exec_module(mod); mod.apply(sc, shot); problems = list(mod.check(sc, shot) or []) if hasattr(mod, 'check') else []
        except Exception as e:
            if not draft: raise
            traceback.print_exc(); problems = [f'{type(e).__name__}: {e}']
        faults += [f'{os.path.basename(m)}: {p}' for p in problems]; done.append(m); print(f'STEP {shot} {os.path.basename(m)} {time.time() - t0:.1f}s', flush=True)
    s = t.by_id[shot]; d = t.data; r = sc.render
    if s.get('camera'):
        cam = bpy.data.objects.get(s['camera'])
        if cam is None or cam.type != 'CAMERA': faults.append(f"camera {s['camera']} not found")
        else:
            for m in list(sc.timeline_markers):
                if m.camera: sc.timeline_markers.remove(m)          # a camera marker would override the shot camera
            sc.camera = cam
    if sc.camera is None: faults.append('no active camera')
    if faults and not draft: raise RuntimeError('ASSEMBLY REFUSED: ' + '; '.join(faults))
    r.resolution_x, r.resolution_y = d.get('resolution', [1920, 1080]); r.resolution_percentage = 100; r.fps, r.fps_base = int(t.fps), 1
    sc.frame_start, sc.frame_end = t.split(s['start'], shot)[0], t.split(s['end'], shot)[0] + 1
    sources = ([base] if base else []) + done + depends
    sc['film_shot'] = shot; sc['film_draft'] = '; '.join(faults) or ('draft' if draft else ''); sc['film_settings'] = t.settings(shot); sc['film_sources'] = json.dumps({p: digest(p) for p in sources}, sort_keys=True)
    i, u = t.split(s['start'], shot); sc.frame_set(i, subframe=u); out = os.path.abspath(out); os.makedirs(os.path.dirname(out), exist_ok=True)
    if base and os.path.normcase(base) == os.path.normcase(out): raise RuntimeError('the shot scene must not overwrite its base file')
    bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=out)
    print(f"ASSEMBLED {shot} {out} {time.time() - t0:.1f}s {'DRAFT: ' + sc['film_draft'] if sc['film_draft'] else 'FINAL'}", flush=True)


main()
