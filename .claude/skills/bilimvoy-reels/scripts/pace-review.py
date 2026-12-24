"""Find possible hard cuts and low-motion intervals in a vertical edit for human review."""
import argparse
import math
from pathlib import Path
import statistics
import subprocess


def scan(video, ffmpeg):
    filters = ("setpts=PTS-STARTPTS,scale=180:320,format=yuv420p,"
               "scdet=threshold=8,freezedetect=n=-48dB:d=0.6,metadata=mode=print:file=-")
    run = subprocess.run(
        [ffmpeg, "-nostdin", "-v", "error", "-xerror", "-i", str(video.resolve()),
         "-map", "0:v:0", "-vf", filters, "-fps_mode", "passthrough",
         "-progress", "pipe:2", "-nostats", "-f", "null", "-"],
        capture_output=True, text=True, encoding="utf-8", errors="replace")
    if run.returncode or "progress=end" not in run.stderr:
        raise ValueError(run.stderr[-1200:] or "Video decode failed")
    duration = int(run.stderr.rsplit("out_time_us=", 1)[-1].splitlines()[0]) / 1e6
    if duration <= 0:
        raise ValueError("Empty video")
    cuts, quiet, start = [], [], None
    for line in run.stdout.splitlines():
        key, _, value = line.partition("=")
        if key == "lavfi.scd.time" and 0 < float(value) < duration:
            cuts.append(float(value))
        elif key == "lavfi.freezedetect.freeze_start":
            start = float(value)
        elif key == "lavfi.freezedetect.freeze_end" and start is not None:
            quiet.append((start, float(value)))
            start = None
    if start is not None:
        quiet.append((start, duration))
    return duration, cuts, quiet


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path)
    parser.add_argument("--ffmpeg", default="ffmpeg")
    parser.add_argument("--hold", type=float, default=2.5, help="Review shots longer than this many seconds")
    args = parser.parse_args()
    if not args.video.is_file() or not math.isfinite(args.hold) or args.hold <= 0:
        parser.error("Provide a video and positive finite hold time")
    try:
        duration, cuts, quiet = scan(args.video, args.ffmpeg)
    except (ValueError, OSError, IndexError) as err:
        parser.error(str(err))
    shots = list(zip([0.0] + cuts, cuts + [duration]))
    median = statistics.median(b-a for a, b in shots)
    print(f"{duration:.3f}s | {len(cuts)} possible cuts | median interval {median:.2f}s")
    print("Review cues only. Check against the edit and the intended emotion.")
    for a, b in shots:
        low = sum(max(0, min(b,y)-max(a,x)) for x,y in quiet)
        tags = []
        if a < 3:
            tags.append("opener")
        if b-a > args.hold:
            tags.append("long")
        if b-a < 0.25:
            tags.append("flash?")
        if low >= 0.6:
            tags.append(f"low motion {low:.2f}s")
        if tags:
            print(f"{a:7.3f} - {b:7.3f} | {', '.join(tags)}")
    for a,b in quiet:
        if b-a >= 1.2:
            print(f"{a:7.3f} - {b:7.3f} | sustained low motion")


if __name__ == "__main__":
    main()
