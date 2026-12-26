"""Check frames, encode master + light versions, verify the encoded files, make review sheets.
python encode_film.py film.json FRAMES_DIR OUT_PREFIX [--renders DIR] [--audio mix.wav] [--sheets-only] [--draft]
FRAMES_DIR holds f_0001.png...: the renders themselves, or the output of a finishing step (grading, titles) with the same names; then give the renders with --renders.
Refuses missing frames, frames without a render record, drafts, mixed settings, reduced size, and finished frames older than their render. --draft accepts them for a preview.
Writes PREFIX_master.mp4, PREFIX_light.mp4, PREFIX_sheet.png (24 images) and PREFIX_cuts.png (last | first frame of each cut)."""
import json, os, subprocess, sys
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from film_timeline import Timeline


def run(*c):
    q = subprocess.run([str(x) for x in c], capture_output=True, text=True, encoding='utf-8', errors='replace')
    if q.returncode or (c[0] == 'ffmpeg' and q.stderr.strip()): raise SystemExit(f'FAILED {c[0]} {c[-1]}: {q.stderr[-800:]}')
    return q.stdout


def sheet(src, frames, cols, width, dst):
    n = len(frames); rows = -(-n // cols); pick = '+'.join(f'eq(n\\,{F - src[1]})' for F in frames)
    run('ffmpeg', '-v', 'error', '-y', '-start_number', src[1], '-i', src[0], '-vf', f"select='{pick}',scale={width}:-2,tile={cols}x{rows}:padding=4", '-frames:v', 1, dst)


def provenance(t, D, R):
    bad = []; kinds = set(); finished = os.path.abspath(R) != os.path.abspath(D)
    for s in t.shots:
        p = os.path.join(R, f"render_{s['id']}.json"); rec = {}; F = range(s['start'], s['end'] + 1)
        if os.path.isfile(p):
            with open(p, encoding='utf-8') as f: rec = json.load(f)
        lost = [f for f in F if str(f) not in rec]
        if lost: bad.append(f"{s['id']}: {len(lost)} frames without a render record (first {lost[0]})"); continue
        q = [rec[str(f)] for f in F]; kinds |= {(x['samples'], x['percent']) for x in q}
        if len({x['build'] for x in q}) > 1: bad.append(f"{s['id']}: frames from several scene builds")
        if any(x['draft'] for x in q): bad.append(f"{s['id']}: draft frames")
        if finished:
            src = lambda f: next((c for c in (os.path.join(R, f'f_{f:04d}.{e}') for e in ('exr', 'png')) if os.path.isfile(c)), None)
            old = [f for f in F if src(f) and os.path.getmtime(src(f)) > os.path.getmtime(os.path.join(D, f'f_{f:04d}.png'))]
            if old: bad.append(f"{s['id']}: finished frames older than their render {old[:8]}")
    if len(kinds) > 1: bad.append(f'mixed settings (samples, percent): {sorted(kinds)}')
    if any(k[1] != 100 for k in kinds): bad.append('frames rendered at reduced size')
    return bad


def main():
    a = sys.argv[1:]
    if len(a) < 3 or a[0] in ('-h', '--help'): raise SystemExit(__doc__)
    t = Timeline(a[0]); D, out = a[1:3]; opt = lambda n: a[a.index(n) + 1] if n in a else None; audio = opt('--audio'); R = opt('--renders') or D; os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    name = lambda F: os.path.join(D, f'f_{F:04d}.png'); bad = [F for F in range(t.start, t.end + 1) if not os.path.isfile(name(F)) or os.path.getsize(name(F)) < 100]
    if bad: raise SystemExit('MISSING FRAMES: ' + ', '.join(f"{F} (shot {t.shot_at(F)['id']})" for F in bad[:20]) + (f' and {len(bad) - 20} more' if len(bad) > 20 else ''))
    bad = provenance(t, D, R)
    if bad and '--draft' not in a: raise SystemExit('FILM REFUSED:\n  ' + '\n  '.join(bad))
    if bad: print('DRAFT FILM:', '; '.join(bad), flush=True)
    src = (os.path.join(D, 'f_%04d.png'), t.start); k = min(24, t.count); sheet(src, sorted({t.start + round(i * (t.count - 1) / max(k - 1, 1)) for i in range(k)}), 4, 480, out + '_sheet.png')
    cuts = [F for s in t.shots[:-1] for F in (s['end'], s['end'] + 1)]
    if cuts: sheet(src, cuts, 2, 640, out + '_cuts.png')
    if '--sheets-only' in a: print('SHEETS OK'); return
    color = ['-pix_fmt', 'yuv420p', '-color_range', 'tv', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart']; vf = 'scale=trunc(iw/2)*2:trunc(ih/2)*2:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p'
    for tag, rate in (('master', ['-crf', 14]), ('light', ['-crf', 23, '-maxrate', '6M', '-bufsize', '12M'])):
        v = f'{out}_{tag}.mp4'; run('ffmpeg', '-v', 'error', '-y', '-framerate', t.fps, '-start_number', t.start, '-i', src[0], *(['-i', audio] if audio else []), '-vf', vf, '-c:v', 'libx264', '-preset', 'slow', *rate, *color, *(['-c:a', 'aac', '-b:a', '256k'] if audio else []), v)
        run('ffmpeg', '-v', 'error', '-xerror', '-i', v, '-f', 'null', '-'); q = json.loads(run('ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v', '-show_entries', 'stream=width,height,nb_read_frames,color_space', '-of', 'json', v))['streams'][0]
        if int(q['nb_read_frames']) != t.count: raise SystemExit(f"FAILED {v}: {q['nb_read_frames']} frames decoded, {t.count} expected")
        print(f"OK {tag}: {t.count} frames, {t.count / t.fps:.2f} s, {q['width']}x{q['height']}, {q.get('color_space')}, {os.path.getsize(v) // 1024} KB, {v}")


main()
