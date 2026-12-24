"""Check a Reel's decoded picture duration and optional timeline speech cues."""

import argparse
import math
from pathlib import Path
import subprocess
import sys


def seconds(value):
    number = float(value)
    if not math.isfinite(number) or number < 0:
        raise argparse.ArgumentTypeError("Use finite, nonnegative seconds")
    return number


def measure(video, ffmpeg):
    # Measure pictures alone so music or AAC padding cannot extend a short edit.
    result = subprocess.run(
        [ffmpeg, "-v", "error", "-nostdin", "-xerror", "-i", str(video.resolve()),
         "-map", "0:v:0", "-nostats", "-progress", "pipe:1",
         "-fps_mode", "passthrough", "-f", "null", "-"],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
    )
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or f"FFmpeg exited {result.returncode}")
    progress = dict(line.split("=", 1) for line in result.stdout.splitlines() if "=" in line)
    if progress.get("progress") != "end":
        raise RuntimeError("Incomplete video decode")
    frames = int(progress.get("frame", "0"))
    duration = int(progress.get("out_time_us", "0")) / 1_000_000
    if frames <= 0 or duration <= 0:
        raise RuntimeError("No usable picture duration")
    return frames, duration


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path)
    parser.add_argument("--ffmpeg", default="ffmpeg")
    parser.add_argument("--range", type=seconds, nargs=2,
                        metavar=("MIN", "MAX"), help="Only enforce an explicit brief in seconds")
    parser.add_argument("--first", type=seconds, help="First word onset on the final timeline")
    parser.add_argument("--last", type=seconds, help="Last syllable end on the final CFR timeline")
    args = parser.parse_args()
    low, high = args.range or (0, math.inf)
    if low > high or high == 0 or not args.video.is_file():
        parser.error("Provide a video file and a valid duration range")
    if args.first is not None and args.last is not None and args.last <= args.first:
        parser.error("--last must follow --first")
    try:
        frames, duration = measure(args.video, args.ffmpeg)
    except (OSError, ValueError, RuntimeError) as error:
        parser.error(str(error))

    problems = []
    print(f"Video: {duration:.6f} s, {frames} frames.")
    if args.range:
        print(f"Target: {low:g}-{high:g} s.")
    if duration < low:
        problems.append(f"Short by {low-duration:.6f} s. Check missing scenes or develop the middle.")
    if duration > high:
        problems.append(f"Over by {duration-high:.6f} s. Trim repeated beats.")
    if args.first is not None and (args.first > 0.5 or args.first >= duration):
        problems.append("Check the opening. First word should start within 0.5 s.")
    if args.last is not None:
        # Allow the frame covering the final syllable plus two more on CFR exports.
        end_frame = math.ceil((args.last - 0.000001) * frames / duration)
        if args.last > duration + 0.000001:
            problems.append("Picture ends before the last syllable.")
        elif frames - end_frame > 2:
            problems.append(f"Extra frames after the last syllable: {frames - end_frame}.")
    for problem in problems:
        print(problem, file=sys.stderr)
    return int(bool(problems))


if __name__ == "__main__":
    sys.exit(main())
