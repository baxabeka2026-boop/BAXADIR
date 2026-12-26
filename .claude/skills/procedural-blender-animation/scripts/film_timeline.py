"""Film timeline: shots, continuous speed curves, frame -> (shot, local time). Pure Python, usable inside and outside Blender.

film.json:
{"fps": 24, "resolution": [1920, 1080], "shutter": 0.5, "samples": 96,
 "format": "PNG16",                                         PNG, PNG16 or EXR (EXR = linear, needs a finishing step before encoding)
 "modules": ["roles/shapes.py", "roles/look.py"],            applied in this order, each exposes apply(scene, shot_id)
 "depends": ["textures/*.png"],                              files the scenes read; a change makes the scenes stale. Also allowed per shot
 "shots": [{"id": "s1", "start": 1, "end": 24, "local_start": 1, "speed": [[1, 2.0], [12, 1.0]], "camera": "CAM_s1"}]}
Frames are FILM frames, inclusive. speed = local frames per film frame; omit it for real time. 0 is allowed only with "freeze": true.
Instead of speed, "local": [..] gives the local time of each film frame.
Optional per shot, "shutter_frames": {"40-43": 0.25} overrides the shutter on a few film frames (inclusive), when blur erases the start of a fast action.
usage: python film_timeline.py film.json      validates and prints the shot table"""
import glob, hashlib, json, math, os, sys


def _ss(u): return u * u * (3 - 2 * u)


def digest(path):
    """content hash; size and date for heavy caches"""
    st = os.stat(path)
    if st.st_size > 5e7: return f'{st.st_size}-{st.st_mtime_ns}'
    with open(path, 'rb') as f: return hashlib.sha256(f.read()).hexdigest()[:16]


class Timeline:
    def __init__(self, path):
        self.path = os.path.abspath(path); self.root = os.path.dirname(self.path)
        with open(path, encoding='utf-8') as f: self.data = json.load(f)
        d = self.data; self.fps = d.get('fps', 24); self.shutter = d.get('shutter', .5); self.shots = d['shots']; self.by_id = {s['id']: s for s in self.shots}
        self.validate(); self.start, self.end = self.shots[0]['start'], self.shots[-1]['end']; self.count = self.end - self.start + 1

    def validate(self):
        bad = []
        if len(self.by_id) != len(self.shots): bad.append('duplicate shot id')
        if self.data.get('format', 'PNG16') not in ('PNG', 'PNG16', 'EXR'): bad.append('format must be PNG, PNG16 or EXR')
        for a, b in zip(self.shots[:-1], self.shots[1:]):
            if b['start'] != a['end'] + 1: bad.append(f"gap or overlap between {a['id']} and {b['id']}")
        for s in self.shots:
            if s['end'] < s['start']: bad.append(f"{s['id']}: end before start")
            k = s.get('speed') or []
            if any(q[0] <= p[0] for p, q in zip(k[:-1], k[1:])): bad.append(f"{s['id']}: speed frames must increase")
            if any(v < 0 or (v == 0 and not s.get('freeze')) for _, v in k): bad.append(f"{s['id']}: speed must stay above 0 (or declare freeze)")
            for span in s.get('shutter_frames') or {}:
                q = span.split('-')
                if not all(x.isdigit() for x in q) or len(q) > 2 or not s['start'] <= int(q[0]) <= int(q[-1]) <= s['end']: bad.append(f"{s['id']}: shutter_frames {span!r} is not a frame range of this shot")
            if 'local' in s and len(s['local']) != s['end'] - s['start'] + 1: bad.append(f"{s['id']}: local needs one value per frame")
        if bad: raise ValueError('film.json: ' + '; '.join(bad))

    def shot_at(self, frame):
        for s in self.shots:
            if s['start'] - .5 <= frame < s['end'] + .5: return s
        raise ValueError(f'frame {frame} outside the film ({self.start}-{self.end})')

    def _keys(self, s): return s.get('speed') or [[s['start'], 1.]]

    def _listed(self, s, frame):
        v = s['local']; x = frame - s['start']; i = min(max(int(math.floor(x)), 0), max(len(v) - 2, 0)); d = v[i + 1] - v[i] if len(v) > 1 else 1.
        return v[i] + d * (x - i), d

    def speed(self, frame, shot=None):
        s = self.by_id[shot] if shot else self.shot_at(frame)
        if 'local' in s: return max(self._listed(s, frame)[1], 0.)
        k = self._keys(s)
        if frame <= k[0][0]: return float(k[0][1])
        for (a, v), (b, w) in zip(k[:-1], k[1:]):
            if frame <= b: return v + (w - v) * _ss((frame - a) / (b - a))
        return float(k[-1][1])

    def _area(self, k, x):
        """integral of the speed from the first key to film frame x"""
        t = 0.
        if x <= k[0][0]: return (x - k[0][0]) * k[0][1]
        for (a, v), (b, w) in zip(k[:-1], k[1:]):
            L = b - a; u = (min(x, b) - a) / L; t += L * (v * u + (w - v) * (u ** 3 - u ** 4 / 2))
            if x <= b: return t
        return t + (x - k[-1][0]) * k[-1][1]

    def local(self, frame, shot=None):
        """exact integral: local time of a film frame (fractional frames allowed)"""
        s = self.by_id[shot] if shot else self.shot_at(frame)
        if 'local' in s: return self._listed(s, frame)[0]
        k = self._keys(s); return s.get('local_start', 1) + self._area(k, frame) - self._area(k, s['start'])

    def split(self, frame, shot=None):
        """(integer frame, subframe) for scene.frame_set"""
        f = self.local(frame, shot); i = math.floor(f + 1e-6); return int(i), min(max(f - i, 0.), .9999)

    def shutter_at(self, frame, shot=None):
        """the scene lives in local time: the shutter must follow the speed, or fast passages strobe"""
        k = self.shutter; s = self.by_id[shot] if shot else self.shot_at(frame)
        for span, v in (s.get('shutter_frames') or {}).items():
            q = span.split('-')
            if int(q[0]) <= frame <= int(q[-1]): k = v
        return k * self.speed(frame, shot)

    def modules(self): return [os.path.join(self.root, m) for m in self.data.get('modules', [])]

    def depends(self, shot):
        """declared dependencies. A pattern that matches nothing is an error: a silent typo would hide a stale scene."""
        out = []
        for p in self.data.get('depends', []) + self.by_id[shot].get('depends', []):
            hit = sorted(f for f in glob.glob(os.path.join(self.root, p), recursive=True) if os.path.isfile(f))
            if not hit: raise ValueError(f'film.json: depends matches no file: {p}')
            out += hit
        return out

    def settings(self, shot):
        """what this shot takes from film.json; editing another shot does not make this one stale"""
        d = {k: v for k, v in self.data.items() if k not in ('shots', 'modules', 'depends')}; d['shot'] = {k: v for k, v in self.by_id[shot].items() if k != 'depends'}
        d['modules'] = self.data.get('modules', []); return hashlib.sha256(json.dumps(d, sort_keys=True).encode()).hexdigest()[:16]


if __name__ == '__main__':
    if len(sys.argv) != 2 or sys.argv[1] in ('-h', '--help'): raise SystemExit(__doc__)
    t = Timeline(sys.argv[1])
    for s in t.shots:
        a, b = s['start'], s['end']; frac = [F for F in range(a, b + 1) if abs(t.local(F) - round(t.local(F))) > 1e-3]
        print(f"{s['id']:12s} {a:4d}-{b:4d} {(b - a + 1) / t.fps:5.2f} s  local {t.local(a):7.2f} -> {t.local(b):7.2f}  speed {t.speed(a):.2f} -> {t.speed(b):.2f}  fractional frames {len(frac)}")
    print(f'{t.count} frames, {t.count / t.fps:.2f} s')
