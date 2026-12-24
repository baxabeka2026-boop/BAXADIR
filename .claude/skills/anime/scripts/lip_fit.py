"""Fit NeuronAI dialogue to observed mouth cues. See references/lab.md.

Exit 0 for measured matches, 1 for review or a blocked edit, 2 for input/I/O errors.
"""
import argparse
from copy import deepcopy
from fractions import Fraction
import json
import math
from pathlib import Path
import subprocess
import tempfile

import numpy as np
import soundfile as sf
from scipy.optimize import minimize_scalar

import dub


def read(path):
    def unique(pairs):
        obj = dict(pairs)
        if len(pairs) != len(obj):
            raise ValueError("Duplicate JSON key")
        return obj
    return json.loads(path.read_text(encoding="utf-8-sig"), object_pairs_hook=unique)


def save(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False, allow_nan=False) + "\n",
                    encoding="utf-8")


def number(value):
    if type(value) not in (int, float) or not math.isfinite(value):
        raise ValueError(f"Expected a finite number, got {value!r}")
    return value


def bounds(line):
    return (line["start_s"] + line.get("trim_in", 0),
            line["end_s"] - line.get("trim_out", 0))


def validate(line, duration, source_seconds):
    if not isinstance(line, dict) or not all(isinstance(line[k], str) and line[k].strip()
                                             for k in ("role", "text")):
        raise ValueError("Expected role and text")
    for k in ("start_s", "end_s", "at", "tempo", "trim_in", "trim_out", "hold"):
        if number(line.get(k, 0)) < 0:
            raise ValueError(f"Negative {k}")
    for k in ("semitones", "db", "wet", "delay"):
        number(line.get(k, 0))
    if not 0 <= line["at"] < duration:
        raise ValueError("at is outside the video")
    a, b = bounds(line)
    if not a < b or line["end_s"] > source_seconds + 1e-8:
        raise ValueError("Check source duration and trims")
    if not .75 <= line.get("tempo", 1) <= 1.3 or abs(line.get("semitones", 0)) > 5:
        raise ValueError("Unsupported tempo or pitch")
    if line.get("profile", "clean") not in ("clean", "spark", "mask"):
        raise ValueError("Unknown profile")
    off, marks = line.get("offscreen", False), line.get("anchors", [])
    if type(off) is not bool or not isinstance(marks, list) or off == bool(marks):
        raise ValueError("Supply anchors for visible speech only, otherwise set offscreen=true")
    previous_x = previous_y = -1
    for point in marks:
        x, y = number(point["audio_ms"]), number(point["video_ms"])
        if not a*1000 - 1e-6 <= x <= b*1000 + 1e-6 or not 0 <= y < duration*1000:
            raise ValueError("Anchor outside trimmed source or video")
        if x <= previous_x or y <= previous_y:
            raise ValueError("Both clocks must increase strictly within each line")
        previous_x, previous_y = x, y


def fit(line, index, frame):
    """Use one affine time map per breath. Minimize the worst cue error."""
    tempo = line.get("tempo", 1.)
    row = dict(index=index, role=line["role"], original_at=line["at"], original_tempo=tempo,
               status="offscreen", warnings=[], anchors=[])
    if line.get("offscreen"):
        return row
    start = bounds(line)[0] * 1000
    x = np.array([p["audio_ms"] - start for p in line["anchors"]])
    y = np.array([p["video_ms"] for p in line["anchors"]], dtype=float)

    def position(speed):
        offsets = y - x / speed
        at = max(0., (offsets.min() + offsets.max()) / 2)
        return float(at), float(np.max(abs(at - offsets)))

    if len(x) == 1:
        row["warnings"].append("offset_only")
    if not .96 <= tempo <= 1.04:
        row.update(status="blocked", warnings=["check_input_tempo"])
        return row
    if len(x) > 1 and position(tempo)[1] > frame / 2:
        best = minimize_scalar(lambda s: position(s)[1], bounds=(.96, 1.04), method="bounded",
                               options={"xatol": 1e-9})
        tempo = round(float(best.x), 7)
    at_ms, worst = position(tempo)
    line.update(at=round(at_ms / 1000, 7), tempo=tempo)
    row.update(status="pending", at=line["at"], tempo=tempo)
    for point, t, target in zip(line["anchors"], x, y):
        prediction = line["at"]*1000 + float(t)/tempo
        before = row["original_at"]*1000 + float(t)/row["original_tempo"]
        row["anchors"].append(dict(audio_ms=point["audio_ms"], video_ms=point["video_ms"],
                                   before_ms=round(float(before-target), 3),
                                   predicted_ms=round(prediction, 3),
                                   predicted_delta_ms=round(float(prediction-target), 3)))
    if worst > frame + 1e-6:
        row.update(status="blocked")
        row["warnings"].append("check_trim_pause_or_drift")
    return row


def envelope(audio, sr, times):
    """RMS in 6 ms windows. Pad beyond either edge with silence."""
    left = np.rint((times - 3) * sr / 1000).astype(int)
    length = round(.006 * sr)
    energy = np.r_[0., np.cumsum(audio**2, dtype=float)]
    return np.sqrt((energy[(left+length).clip(0, len(audio))] -
                    energy[left.clip(0, len(audio))]) / length)


def measure(original, sr, rendered, origin_ms, point, line):
    """Match short energy contours in the real dub, dropping ambiguous peaks."""
    x = point["audio_ms"] - 1000*bounds(line)[0]
    template = envelope(original, sr, x + np.arange(-75, 76)*line["tempo"])
    if template[65:86].max() < .0001 or template.std() < .07*template.max():
        return None
    radius = 32
    times = point["predicted_ms"] - origin_ms + np.arange(-75-radius, 76+radius)
    actual = envelope(rendered, dub.SR, times)
    windows = np.lib.stride_tricks.sliding_window_view(actual, len(template))
    windows = windows - windows.mean(axis=1, keepdims=True)
    template -= template.mean()
    scores = windows @ template / np.maximum(np.linalg.norm(windows, axis=1) *
                                              np.linalg.norm(template), 1e-12)
    best = int(scores.argmax())
    point["correlation"] = round(float(scores[best]), 3)
    other = scores[abs(np.arange(len(scores)) - best) > 12]
    if (scores[best] < .7 or scores[best] - other.max() < .025 or
            abs(best-radius) == radius):
        return None
    return point["predicted_ms"] + best - radius


def verify(src, folder, lines, report, frame):
    log = read(folder / "timing.json")
    with sf.SoundFile(src) as raw, sf.SoundFile(folder / "dub.wav") as mix:
        for line, row, timing in zip(lines, report["lines"], log, strict=True):
            if row["status"] == "offscreen":
                continue
            a, b = (round(t * raw.samplerate) for t in bounds(line))
            raw.seek(a)
            original = raw.read(b-a, always_2d=True).mean(axis=1)
            start = round(timing["start"] * mix.samplerate)
            mix.seek(start)
            rendered = mix.read(round(timing["end"]*mix.samplerate)-start,
                                always_2d=True).mean(axis=1)
            row.update(status="ok", active_start_s=timing["start"], active_end_s=timing["end"])
            row["warnings"] = [w for w in row["warnings"] if w == "offset_only"]
            for point in row["anchors"]:
                landed = measure(original, raw.samplerate, rendered, timing["start"]*1000,
                                 point, line)
                point.update(measured_ms=landed, delta_ms=None, within_one_frame=None)
                if landed is None:
                    issue = "uncertain_audio_match"
                else:
                    delta = landed - point["video_ms"]
                    point.update(delta_ms=round(delta, 3), within_one_frame=abs(delta) <= frame)
                    issue = "over_one_frame" if not point["within_one_frame"] else None
                if issue:
                    row["status"] = "review"
                    if issue not in row["warnings"]:
                        row["warnings"].append(issue)


def refine(src, bundle, data, report, frame):
    """Compensate a common filter delay once. Keep the first mix if the retry is unsafe."""
    retry, audit = deepcopy(data), deepcopy(report)
    changed = False
    for line, row in zip(retry["lines"], audit["lines"]):
        if row["status"] == "offscreen" or "uncertain_audio_match" in row["warnings"]:
            continue
        errors = [p["delta_ms"] for p in row["anchors"]]
        shift = max(-line["at"] * 1000, -(min(errors) + max(errors))/2)
        if abs(shift) < 1:
            continue
        changed = True
        row["at"] = line["at"] = round(line["at"] + shift/1000, 7)
        row["adjustment_ms"] = round(shift, 3)
        for p in row["anchors"]:
            p["initial_delta_ms"] = p["delta_ms"]
            p["predicted_ms"] = round(p["predicted_ms"] + shift, 3)
            p["predicted_delta_ms"] = round(p["predicted_ms"] - p["video_ms"], 3)
    if not changed:
        return bundle, report
    candidate = bundle.parent / "refined"
    candidate.mkdir()
    save(candidate / "fitted.json", retry)
    try:
        dub.run(src, candidate / "fitted.json", candidate)
    except ValueError as exc:
        if "overlap or overrun" not in str(exc):
            raise
        report["refinement_skipped"] = str(exc)
        return bundle, report
    verify(src, candidate, retry["lines"], audit, frame)
    for old, new in zip(report["lines"], audit["lines"]):
        for a, b in zip(old["anchors"], new["anchors"]):
            if a["delta_ms"] is not None and (b["delta_ms"] is None or
                    (a["within_one_frame"] and not b["within_one_frame"])):
                report["refinement_skipped"] = "Lost a reliable match"
                return bundle, report
    return candidate, audit


def run(src, plan, out):
    if out.exists():
        raise FileExistsError(f"Choose a fresh directory: {out}")
    data = read(plan)
    if data["provider"] != "NeuronAI":
        raise ValueError("Expected the original NeuronAI WAV and provider=NeuronAI")
    info = sf.info(src)
    if info.format not in ("WAV", "WAVEX", "RF64") or not info.frames:
        raise ValueError("Expected a nonempty WAV")
    fps = Fraction(str(data["fps"]))
    lines = data["lines"]
    if fps <= 0 or number(data["duration"]) <= 0 or not isinstance(lines, list) or not lines:
        raise ValueError("Check fps, duration and nonempty lines")
    frame = float(1000/fps)
    report = dict(fps=str(fps), tolerance_ms=round(frame, 6), lines=[])
    for i, line in enumerate(lines):
        try:
            validate(line, data["duration"], info.duration)
            report["lines"].append(fit(line, i, frame))
        except (KeyError, ValueError, TypeError) as exc:
            raise ValueError(f"lines[{i}]: {exc}") from exc
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        bundle = Path(tmp) / "result"
        bundle.mkdir()
        if any(r["status"] == "blocked" for r in report["lines"]):
            report["blocked"] = "No safe fit. Check the marked lines."
        else:
            save(bundle / "fitted.json", data)
            try:
                dub.run(src, bundle / "fitted.json", bundle)
            except ValueError as exc:
                if "overlap or overrun" not in str(exc):
                    raise
                report["blocked"] = str(exc)
        if "blocked" in report:
            report["status"] = "blocked"
            for row in report["lines"]:
                if row["status"] == "pending":
                    row["status"] = "not_rendered"
            bundle = Path(tmp) / "diagnostics"
            bundle.mkdir()
        else:
            verify(src, bundle, lines, report, frame)
            bundle, report = refine(src, bundle, data, report, frame)
            statuses = {r["status"] for r in report["lines"]}
            report["status"] = "ok" if "ok" in statuses and "review" not in statuses else "review"
        save(bundle / "lip_report.json", report)
        bundle.rename(out)
    return report["status"]


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    for name in ("wav", "plan", "out"):
        cli.add_argument(name, type=Path)
    args = cli.parse_args()
    try:
        status = run(args.wav, args.plan, args.out)
        print(status, args.out / "lip_report.json")
        raise SystemExit(int(status != "ok"))
    except (OSError, ValueError, KeyError, TypeError, RuntimeError, ArithmeticError,
            subprocess.CalledProcessError) as error:
        cli.error(str(error))
