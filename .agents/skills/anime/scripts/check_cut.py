"""Check a cut using FFPROBE and FFMPEG (environment variables or PATH).

Frame indices are zero-based. Duplicate means exact equality to the preceding
frame at the analysis resolution. Low motion is advisory, since a held cel
may be intentional. Exit codes: 0 passed, 1 failed checks, 2 execution error.
"""
import argparse
from fractions import Fraction
import json
import os
from pathlib import Path
import subprocess as sp

import numpy as np


def number(value):
    try:
        return float(Fraction(str(value)))
    except (ValueError, ZeroDivisionError):
        return None


def analyze(video, expected=None, target_fps=None, motion=1.0, hold=0.5, *, ratio=None, seconds=None, allow_silent=False):
    path = str(Path(video).resolve(strict=True))
    result = sp.run([os.environ.get("FFPROBE", "ffprobe"), "-v", "error",
                     "-show_streams", "-of", "json", path], check=True, stdout=sp.PIPE)
    streams = json.loads(result.stdout)["streams"]
    v = next((s for s in streams if s["codec_type"] == "video"), None)
    a = next((s for s in streams if s["codec_type"] == "audio"), {})
    if not v:
        raise ValueError("Video stream missing")
    fps = number(v.get("avg_frame_rate")) or number(v.get("r_frame_rate"))
    if not fps or fps <= 0:
        raise ValueError("Unknown frame rate")
    width, height = (170, 96) if v["width"] > v["height"] else (96, 170)
    size = width * height
    cmd = [os.environ.get("FFMPEG", "ffmpeg"), "-v", "error", "-nostdin", "-xerror",
           "-i", path, "-map", "0:v:0", "-vf", f"scale={width}:{height}:flags=area,format=gray",
           "-fps_mode", "passthrough", "-f", "rawvideo", "pipe:1"]
    black, duplicates, runs = [], [], []
    count, previous, start = 0, None, None

    def finish_run(end):
        if start is not None and end - start + 1 >= hold * fps:
            runs.append({"start": start, "end": end,
                         "seconds": round((end - start + 1) / fps, 4)})

    with sp.Popen(cmd, stdout=sp.PIPE) as proc:
        while True:
            data = proc.stdout.read(size)
            if not data:
                break
            if len(data) != size:
                raise ValueError("Truncated raw frame")
            frame = np.frombuffer(data, np.uint8).astype(np.int16)
            if np.count_nonzero(frame <= 10) >= size * .98:
                black.append(count)
            if previous is not None:
                delta = np.abs(frame - previous).mean()
                if delta == 0:
                    duplicates.append(count)
                if delta <= motion:
                    if start is None:
                        start = count - 1
                else:
                    finish_run(count - 1)
                    start = None
            previous = frame
            count += 1
        if proc.wait():
            raise RuntimeError(f"Video decoding failed ({proc.returncode})")
    finish_run(count - 1)
    vd = number(v.get("duration")) or count / fps
    ad = number(a.get("duration"))
    diff = round(abs(vd - ad), 6) if ad is not None else None
    errors = []
    if not count or (expected is not None and count != expected):
        errors.append("frame_count")
    if target_fps is not None and abs(target_fps - fps) > .001:
        errors.append("fps")
    sar = number(v.get("sample_aspect_ratio", "").replace(":", "/")) or 1
    dar = v["width"] * sar / v["height"]
    rotation = next((item["rotation"] for item in v.get("side_data_list", [])
                     if "rotation" in item), 0)
    if abs(rotation) % 180 == 90:
        dar = 1 / dar
    if ratio:
        target = float(Fraction(ratio.replace(":", "/")))
        if abs(dar / target - 1) > 0.001:
            errors.append("display_aspect_ratio")
    if seconds is not None:
        if not np.isfinite(seconds) or seconds <= 0:
            raise ValueError("Expected seconds must be positive and finite")
        if abs(vd - seconds) > 0.5 / fps + 0.000001:
            errors.append("duration")
    peak = None
    if a:
        pcm = sp.run([os.environ.get("FFMPEG", "ffmpeg"), "-v", "error", "-xerror",
                      "-nostdin", "-i", path, "-map", "0:a:0", "-ar", "16000",
                      "-f", "s16le", "pipe:1"], check=True, stdout=sp.PIPE).stdout
        samples = np.frombuffer(pcm, dtype="<i2")
        peak = max(abs(int(samples.min())),abs(int(samples.max()))) if samples.size else 0
        if not allow_silent and peak == 0:
            errors.append("silent_audio")
    if not a and allow_silent:
        pass
    elif diff is None:
        errors.append("audio_duration_missing")
    elif diff > 1 / fps + .000001:
        errors.append("av_duration_difference")
    if black:
        errors.append("black_frames")
    if duplicates:
        errors.append("duplicate_frames")
    return {
        "video": Path(video).name, "passed": not errors, "errors": errors,
        "width": v["width"], "height": v["height"], "fps": round(fps, 6),
        "expected_fps": target_fps, "frames": count, "expected_frames": expected,
        "video_duration_s": vd, "audio_duration_s": ad, "av_difference_s": diff,
        "video_codec": v.get("codec_name"), "audio_codec": a.get("codec_name"),
        "display_ratio": round(dar, 6), "expected_ratio": ratio,
        "expected_seconds": seconds, "audio_peak_16k_s16": peak,
        "allow_silent": allow_silent,
        "analysis": {"size": [width, height], "format": "gray8", "index_base": 0,
                     "black": "at least 98% of pixels <= 10",
                     "duplicate": "matches previous grayscale thumbnail exactly",
                     "low_motion_max_mean_absolute_delta": motion,
                     "min_run_s": hold, "run_end_inclusive": True},
        "black_frames": black, "duplicate_frames": duplicates, "low_motion_runs": runs
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path)
    parser.add_argument("--frames", type=int, help="Expected decoded frame count")
    parser.add_argument("--fps", type=float, help="Expected average frame rate")
    parser.add_argument("--motion", type=float, default=1.0, help="Maximum gray level change")
    parser.add_argument("--hold", type=float, default=.5, help="Minimum run length in seconds")
    parser.add_argument("--report", type=Path, required=True)
    parser.add_argument("--ratio", choices=("9:16", "16:9"))
    parser.add_argument("--seconds", type=float)
    parser.add_argument("--allow-silent", action="store_true", help="Allow intentional mute or absent audio")
    args = parser.parse_args()
    if args.report.resolve() == args.video.resolve():
        parser.error("Report cannot overwrite video")
    try:
        report = analyze(args.video, args.frames, args.fps, args.motion, args.hold, ratio=args.ratio, seconds=args.seconds, allow_silent=args.allow_silent)
        args.report.parent.mkdir(parents=True, exist_ok=True)
        out = json.dumps(report, ensure_ascii=False, indent=2)
        args.report.write_text(out + "\n", encoding="utf-8")
        print(out)
        return int(not report["passed"])
    except (ValueError, OSError, RuntimeError, sp.CalledProcessError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    raise SystemExit(main())
