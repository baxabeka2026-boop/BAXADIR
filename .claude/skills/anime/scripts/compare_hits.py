"""Compare planned contacts to visually marked frames of a constant-rate cut.
Exit 0 for a match, 1 for differences to review, 2 for invalid input or I/O.
"""
import argparse
from fractions import Fraction
import json
from pathlib import Path


def unique(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"Duplicate key or contact ID: {key}")
        result[key] = value
    return result


def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"), object_pairs_hook=unique)


def collisions(events):
    grouped = {}
    for key, frame in events.items():
        grouped.setdefault(frame, []).append(key)
    return [{"frame": n, "ids": ids} for n, ids in grouped.items() if len(ids) > 1]


def compare(cues, observed):
    duration, frames = cues["duration_ms"], observed["frames"]
    if any(type(v) is not int or v <= 0 for v in (duration, frames)):
        raise ValueError("duration_ms and frames must be positive integers")
    fps = Fraction(str(observed["fps"]))
    if fps <= 0 or Fraction(str(cues["fps"])) <= 0:
        raise ValueError("Expected positive frame rates")
    if not isinstance(cues["hits"], list) or not isinstance(observed["hits"], dict):
        raise ValueError("Use a planned hits list and an observed hits object")
    plan = unique((event["id"], event["at_ms"]) for event in cues["hits"])
    marked = observed["hits"]
    for key in plan.keys() | marked.keys():
        if not isinstance(key, str) or not key or key != key.strip():
            raise ValueError("Expected nonempty string IDs without surrounding spaces")
    for key, ms in plan.items():
        if type(ms) is not int or not 0 <= ms < duration:
            raise ValueError(f"{key}: at_ms must be an integer inside the plan")
    actual = {}
    for key, frame in marked.items():
        if frame is None and key in plan:
            continue
        if type(frame) is not int or not 0 <= frame < frames:
            raise ValueError(f"{key}: expected a frame from 0 to {frames-1}")
        actual[key] = frame

    frame_ms = 1000 / fps
    last = max(0, int(duration / frame_ms + Fraction(1, 2)) - 1)
    targets, rows, reversed_pairs, late_or_early = {}, [], [], []
    previous = None
    for key, ms in sorted(plan.items(), key=lambda pair: pair[1]):
        target = min(last, int(ms / frame_ms + Fraction(1, 2)))
        targets[key] = target
        if key not in actual:
            continue
        n = actual[key]
        delta = n * frame_ms - ms
        if abs(delta) > frame_ms:
            late_or_early.append(key)
        if previous is not None and actual[previous] > n:
            reversed_pairs.append([previous, key])
        previous = key
        rows.append(dict(id=key, at_ms=ms, target_frame=target, actual_frame=n,
                         actual_ms=round(float(n * frame_ms), 3), delta_frames=n-target,
                         delta_ms=round(float(delta), 3)))

    issues = dict(missing=[k for k in targets if k not in actual],
                  extra={k: n for k, n in actual.items() if k not in plan},
                  target_collisions=collisions(targets), actual_collisions=collisions(actual),
                  reversed_pairs=reversed_pairs, over_one_frame=late_or_early)
    indices = ",".join(map(str, sorted(set(actual.values()))))
    return dict(passed=not any(issues.values()), fps=str(fps), frames=frames,
                tolerance_ms=round(float(frame_ms), 6), contacts=rows, issues=issues,
                review_args=f"--clock {fps} --hits {indices}" if indices else None)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("cues", type=Path)
    cli.add_argument("observed", type=Path)
    cli.add_argument("--out", type=Path, required=True)
    args = cli.parse_args()
    try:
        result = compare(load(args.cues), load(args.observed))
        with args.out.open("x", encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False, indent=2)
            f.write("\n")
        if result["review_args"]:
            print(result["review_args"])
        return int(not result["passed"])
    except (OSError, ValueError, TypeError, KeyError, ArithmeticError) as exc:
        cli.error(str(exc))


if __name__ == "__main__":
    raise SystemExit(main())
