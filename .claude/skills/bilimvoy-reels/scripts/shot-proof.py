"""Build a shot contact sheet from an export, optionally with a comparison row."""

import argparse
import math
from pathlib import Path
import subprocess
import tempfile


def run_ffmpeg(executable, *args):
    result = subprocess.run(
        [executable, "-nostdin", "-hide_banner", "-loglevel", "error", "-y", *args],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        check=False,
    )
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or f"FFmpeg exited {result.returncode}")


def build_sheet(args):
    videos = [args.video, args.compare] if args.compare else [args.video]
    columns = len(args.times) if args.compare else min(len(args.times), 4)
    frame_count = len(args.times) * len(videos)
    rows = math.ceil(frame_count / columns)
    thumbnail = (
        "scale=216:384:force_original_aspect_ratio=decrease:flags=lanczos,"
        "pad=216:384:(ow-iw)/2:(oh-ih)/2:color=0x121417,setsar=1"
    )

    with tempfile.TemporaryDirectory(prefix="shot-proof-", dir=args.output.parent) as temp:
        folder = Path(temp)
        for video_index, video in enumerate(videos):
            for time_index, timestamp in enumerate(args.times):
                index = video_index * len(args.times) + time_index
                still = folder / f"frame-{index:03d}.png"
                run_ffmpeg(
                    args.ffmpeg, "-ss", f"{timestamp:.6f}", "-i", str(video),
                    "-map", "0:v:0", "-vf", thumbnail, "-frames:v", "1",
                    "-threads", "1", "-update", "1", str(still),
                )
                if not still.is_file():
                    raise RuntimeError(f"No video frame at {timestamp:g}s in {video.name}")

        sheet = folder / "sheet.png"
        run_ffmpeg(
            args.ffmpeg, "-start_number", "0", "-i", str(folder / "frame-%03d.png"),
            "-vf", f"tile={columns}x{rows}:nb_frames={frame_count}:padding=8:margin=8:color=0x272B30",
            "-frames:v", "1", "-threads", "1", "-update", "1", str(sheet),
        )
        sheet.replace(args.output)

    print(args.output)
    print("Times in reading order:", ", ".join(f"{value:g}s" for value in args.times))
    if args.compare:
        print(f"Top row: {args.video.name} | Bottom row: {args.compare.name}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path)
    parser.add_argument("output", type=Path, help="Destination PNG")
    parser.add_argument("--times", type=float, nargs="+", required=True, metavar="SECONDS")
    parser.add_argument("--compare", type=Path, help="Second video on the same timeline")
    parser.add_argument("--ffmpeg", default="ffmpeg", help="FFmpeg executable or path")
    args = parser.parse_args()
    if len(args.times) > 8 or any(not math.isfinite(t) or t < 0 for t in args.times):
        parser.error("--times accepts up to eight finite, nonnegative timestamps")
    if args.output.suffix.lower() != ".png" or not args.output.parent.is_dir():
        parser.error("Output must be a PNG in an existing directory")
    for video in (args.video, args.compare):
        if video is not None:
            if not video.is_file():
                parser.error(f"Missing video: {video}")
            if video.resolve() == args.output.resolve():
                parser.error("The output path must be different from the input")
    try:
        build_sheet(args)
    except (OSError, RuntimeError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
