"""Plan anime shots or compile a completed plan. Local only. Times use integer ms."""
import argparse
import csv
import json
import math
from pathlib import Path

from direction import build, outline, rows, stamp
from cinema import enrich


def legacy_prompt(d):
    """Read saved 9.1 plans in seconds without guessing missing camera data."""
    def need(test,msg):
        if not test: raise ValueError(msg)
    duration=d['seconds']
    need(duration>0 and math.isfinite(duration) and d['ratio'] in ('9:16','16:9'),"Invalid format")
    need(d['style'].strip() and d['continuity'].strip(),"Write style and continuity")
    parts=[f"{duration:g}s, {d['ratio']}. "+d['style'],d['continuity']]
    pos=0
    for b in d['beats']:
        need(abs(b['start']-pos)<.0001 and b['end']>pos and b['shot'].strip(),"Missing shot, gap or overlap")
        parts.append(f"{pos:g}–{b['end']:g}s. "+b['shot'])
        pos=b['end']
    need(abs(pos-duration)<.0001,"Duration mismatch")
    for t in d['hits']:
        need(0<=t<duration,"Impact outside timeline")
        parts.append(f"Contact at {t:.3f}s.")
    pos=0
    for v in d['voices']:
        need(v['line'].strip() and v['role'].strip(),"Missing role or line")
        need(pos<=v['start']<v['end']<=duration,"Overlapping or out-of-range dialogue")
        length=v.get('length')
        if length is not None:
            need(isinstance(length,(int,float)) and not isinstance(length,bool) and 0<length<=v['end']-v['start']+.001,"Invalid or overlong recording")
        parts.append(f"{v['start']:.3f}–{v['end']:.3f}s. {v['role']} mouths words silently.")
        pos=v['end']
    return '\n\n'.join(parts+[d['exclusions']])


def save(path, value):
    with path.open("x", encoding="utf-8") as stream:
        if isinstance(value, str):
            stream.write(value)
        else:
            json.dump(value, stream, ensure_ascii=False, indent=2)
        stream.write("\n")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("topic", nargs="?")
    ap.add_argument("seconds", nargs="?")
    ap.add_argument("--fight", action="store_true", help="Draft a fight outline")
    ap.add_argument("--studio", action="store_true", help="Include spatial layers, acting and shot continuity")
    ap.add_argument("--strict-studio", action="store_true", help="Resolve studio notes before exporting")
    ap.add_argument("--ratio", choices=["9:16", "16:9"])
    ap.add_argument("--fps", help="Planning rate, e.g. 24 or 30000/1001")
    ap.add_argument("--compile", type=Path, metavar="PLAN")
    ap.add_argument("--out", type=Path, required=True, help="New outline JSON or compiled prompt TXT")
    ap.add_argument("--cues", type=Path, help="Edit markers JSON for a schema 2 plan")
    ap.add_argument("--frames-csv", type=Path, help="One row per planned frame")
    ap.add_argument("--ms-csv", type=Path, help="One row per millisecond, may be large")
    ap.add_argument("--strict-pace", action="store_true", help="Require active pace and resolve all pacing notes")
    args = ap.parse_args()
    extra = [p for p in (args.cues, args.frames_csv, args.ms_csv) if p]
    try:
        paths = [p.resolve() for p in [args.out, *extra]]
        if len(paths) != len(set(paths)) or any(p.exists() for p in paths):
            ap.error("Choose distinct, unused output paths")
        if args.compile:
            if args.topic or args.seconds or args.fight or args.fps or args.ratio or args.studio:
                ap.error("Set topic, duration, mode, fps and ratio in the input plan")
            data = json.loads(args.compile.read_text(encoding="utf-8-sig"))
            if "schema" not in data and "seconds" in data:
                if extra or args.strict_pace or args.strict_studio:
                    ap.error("Rebuild the 9.1 plan in schema 2 for detailed exports")
                result = legacy_prompt(data)
            else:
                result, cues = build(data)
                if args.strict_studio and "studio" not in cues:
                    ap.error("Draft with --studio and fill world, actors and shot data")
                notes = cues.get("studio", {}).get("issues", [])
                for note in notes:
                    print("Studio", note)
                if args.strict_studio and notes:
                    ap.error(f"Review {len(notes)} studio notes before export")
                if args.strict_pace and "pace" not in cues:
                    ap.error("Set pace to active and fill moves before using --strict-pace")
                if "pace" in cues:
                    issues = cues["pace"]["issues"]
                    for issue in issues:
                        print(f"Pace {issue['start_ms']}-{issue['end_ms']} ms "
                              f"{issue['actor'] or 'scene'}: {issue['issue']}")
                    if issues and args.strict_pace:
                        ap.error(f"Review {len(issues)} pacing notes before export")
                print(f"{stamp(cues['duration_ms'])}s | {cues['fps']} fps | frames={cues['frames']} "
                      f"| beats={len(cues['beats'])} | contacts={len(cues['hits'])} "
                      f"| prompt_characters={len(result)}")
        else:
            if not args.topic or not args.seconds or extra or args.strict_pace or args.strict_studio:
                ap.error("Use TOPIC SECONDS to draft a plan or --compile PLAN for exports")
            result = outline(args.topic, args.seconds, args.ratio or "9:16", args.fps or "24", args.fight)
            if args.studio:
                enrich(result)
        for path in paths:
            path.parent.mkdir(exist_ok=True, parents=True)
        save(args.out, result)
        if args.cues:
            save(args.cues, cues)
        for path, by_ms in ((args.frames_csv, False), (args.ms_csv, True)):
            if path:
                with path.open("x", encoding="utf-8-sig", newline="") as stream:
                    csv.writer(stream).writerows(rows(cues, by_ms))
    except (ValueError, TypeError, AttributeError, KeyError, OSError, ZeroDivisionError) as exc:
        ap.error(f"Check plan or paths: {exc}")


if __name__ == "__main__":
    main()
