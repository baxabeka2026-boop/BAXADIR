"""Prove every production tool BEFORE the work starts: real small runs, not version numbers.
python preflight.py --blender PATH [--sim-python PATH] [--need-gb 30] [--declare image_generation=PASS --declare parallel_agents=PASS]
                    [--fallback gpu_simulation="built-in cloth on CPU"] [--report out.json]
Image generation and sub-agents live in the agent's own tools: test them for real, from a sub-agent too, then declare the result.
PASS = exercised, FAIL = tried and broken, NOT_TESTED = nobody proved it, FALLBACK = missing, with a written replacement.
Exit 1 on any FAIL, 2 if something was not tested. A machine without a GPU passes with written fallbacks. Set --need-gb from the film: volumes and caches weigh more than frames."""
import argparse, json, os, shutil, subprocess, sys, tempfile, time

BLENDER = """
import bpy, sys, time
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; me = bpy.data.meshes.new('m'); me.from_pydata([(-1,-1,0),(1,-1,0),(0,1,0)], [], [(0,1,2)]); sc.collection.objects.link(bpy.data.objects.new('m', me))
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); c.location = (0, 0, 4); sc.collection.objects.link(c); sc.camera = c; p = bpy.context.preferences.addons['cycles'].preferences; kind = 'CPU'
for k in ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
    try: p.compute_device_type = k
    except TypeError: continue
    p.get_devices(); hit = [d for d in p.devices if d.type == k]
    if hit:
        for d in p.devices: d.use = d.type == k
        kind = k + ' ' + hit[0].name; sc.cycles.device = 'GPU'; break
sc.cycles.samples = 4; sc.render.resolution_x = sc.render.resolution_y = 64; sc.render.filepath = sys.argv[-1]; t = time.time(); bpy.ops.render.render(write_still=True); print('RESULT', bpy.app.version_string, '|', kind, '|', round(time.time() - t, 1), 's')
"""
WARP = """
import warp as wp, numpy as np
wp.init(); d = wp.get_preferred_device()
@wp.kernel
def fall(x: wp.array(dtype=wp.vec3), v: wp.array(dtype=wp.vec3), dt: float):
    i = wp.tid(); v[i] = v[i] + wp.vec3(0.0, 0.0, -9.81) * dt; x[i] = x[i] + v[i] * dt
x = wp.zeros(10000, dtype=wp.vec3, device=d); v = wp.zeros_like(x)
for _ in range(100): wp.launch(fall, dim=10000, inputs=[x, v, 0.01], device=d)
z = float(x.numpy()[:, 2].mean()); assert abs(z + 4.954) < 0.01, z
print('RESULT warp', wp.config.version, '|', d.name, '|', 'CUDA' if d.is_cuda else 'CPU ONLY')
"""


def call(cmd, limit=300):
    try: q = subprocess.run([str(c) for c in cmd], capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=limit)
    except (OSError, subprocess.TimeoutExpired) as e: return False, str(e)
    r = [l for l in q.stdout.splitlines() if l.startswith('RESULT')]; return q.returncode == 0, (r[-1][7:] if r else (q.stderr or q.stdout).strip()[-300:])


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument('--blender', default='blender'); p.add_argument('--sim-python'); p.add_argument('--need-gb', type=float, default=30); p.add_argument('--fallback', action='append', default=[], metavar='CHECK=REPLACEMENT'); p.add_argument('--declare', action='append', default=[]); p.add_argument('--report'); a = p.parse_args(); R = {}
    def put(n, ok, note): R[n] = {'status': ok if isinstance(ok, str) else 'PASS' if ok else 'FAIL', 'note': note}
    with tempfile.TemporaryDirectory() as W:
        f = os.path.join(W, 'b.py'); open(f, 'w', encoding='utf-8').write(BLENDER); img = os.path.join(W, 'r.png'); ok, n = call([a.blender, '-b', '--factory-startup', '--python-exit-code', 3, '--python', f, '--', img]); ok = ok and os.path.isfile(img)
        put('render', ok, n); put('render_on_gpu', 'FAIL' if not ok or '| CPU |' in n else 'PASS', n)
        v = os.path.join(W, 'v.mp4'); ok, n = call(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=d=1:r=24:s=320x180', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', v]); put('encode_h264', ok and os.path.isfile(v), n or 'libx264'); put('ffprobe', bool(shutil.which('ffprobe')), shutil.which('ffprobe') or 'not found')
        if a.sim_python:
            f = os.path.join(W, 'w.py'); open(f, 'w', encoding='utf-8').write(WARP); ok, n = call([a.sim_python, f]); put('gpu_simulation', ok and 'CPU ONLY' not in n, n)
        else: put('gpu_simulation', 'NOT_TESTED', 'pass --sim-python with a Python that has warp-lang; without it, organic and process-driven shapes fall back to slower methods')
    g = shutil.disk_usage(os.getcwd()).free / 2 ** 30; put('disk', g >= a.need_gb, f'{g:.0f} GB free, {a.need_gb:.0f} wanted'); said = dict(d.split('=', 1) for d in a.declare)
    for n in ('image_generation', 'parallel_agents'): put(n, said.pop(n, 'NOT_TESTED'), 'declared by the agent after a real test' if n in dict(d.split('=', 1) for d in a.declare) else 'test it with the real tool, then --declare')
    for n, s in said.items(): put(n, s, 'declared by the agent')
    for f in a.fallback:
        n, _, why = f.partition('=')
        if n not in R or not why: p.error(f'--fallback needs CHECK=REPLACEMENT, known checks: {list(R)}')
        if R[n]['status'] != 'PASS': R[n] = {'status': 'FALLBACK', 'note': f"{why} (was {R[n]['status']})"}
    for n, r in R.items(): print(f"{r['status']:10s} {n:18s} {r['note']}")
    if a.report:
        with open(a.report, 'w', encoding='utf-8') as f: json.dump({'date': time.strftime('%Y-%m-%d %H:%M'), 'checks': R}, f, indent=2, ensure_ascii=False)
    s = {r['status'] for r in R.values()}; return 1 if 'FAIL' in s else 2 if 'NOT_TESTED' in s else 0


if __name__ == '__main__': raise SystemExit(main())
