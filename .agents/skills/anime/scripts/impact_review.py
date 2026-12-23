"""Make a five-frame proof sheet and timing report for an exported anime cut."""
import argparse
from fractions import Fraction
import json
import os
from pathlib import Path
import subprocess as sp
from tempfile import TemporaryDirectory

import numpy as np
try:
    import cv2 as cv
except ImportError:
    cv = None
    from PIL import Image, ImageDraw, ImageFont


RATE = 48000
WINDOW = 3840


def rate(value):
    try:
        return Fraction(str(value))
    except (ValueError, ZeroDivisionError):
        return Fraction(0)


def decode(path, centers, width, streams, folder):
    """One demux/decode pass. Only selected frames reach the scaler and pipe."""
    video, audio = streams
    height = max(1, round(width * video["height"] / video["width"]))
    indices = sorted({k+d for k in centers for d in range(-2, 3) if k+d >= 0})
    spans = []
    for n in indices:
        if spans and n == spans[-1][1] + 1:
            spans[-1][1] = n
        else:
            spans.append([n, n])
    expr = "+".join(f"between(n,{a},{b})" for a, b in spans)
    cmd = [os.getenv("FFMPEG", "ffmpeg"), "-v", "error", "-nostdin", "-xerror",
           "-copyts", "-threads", "2", "-i", str(path),
           "-map", "0:v:0", "-vf", f"select='{expr}',scale={width}:{height}:flags=area",
           "-fps_mode", "passthrough", "-pix_fmt", "bgr24", "-threads", "1",
           "-f", "rawvideo", "pipe:1"]
    raw = Path(folder) / "peaks.f32"
    if audio:
        # Align sample zero to the first picture, including muxed track delays.
        start = float(rate(video.get("start_time", 0)))
        cmd += ["-map", "0:a:0", "-af",
                f"asetpts=PTS-({start})/TB,aresample={RATE}:async=1:first_pts=0",
                "-ar", str(RATE), "-f", "f32le", str(raw)]
    data = sp.run(cmd, stdout=sp.PIPE, check=True).stdout
    frames = np.frombuffer(data, np.uint8).reshape(-1, height, width, 3)
    if len(frames) > len(indices) or max(centers) not in indices[:len(frames)]:
        raise ValueError("A contact is outside the exported video or decoding ended early.")
    samples = None
    if audio:
        samples = np.fromfile(raw, dtype="<f4").reshape(-1, int(audio["channels"]))
    return dict(zip(indices, frames)), samples


def peak(samples, frame, fps):
    if samples is None:
        return None
    exact = frame * RATE / fps
    center = round(exact)
    lo = max(0, center-WINDOW)
    chunk = np.abs(samples[lo:center+WINDOW+1])
    if not chunk.size:
        return {"status": "no_samples"}
    index, channel = np.unravel_index(chunk.argmax(), chunk.shape)
    value = float(chunk[index, channel])
    if value <= 1e-7:
        return {"status": "silent"}
    sample = lo + int(index)
    return {"status": "ok", "sample": sample, "channel": int(channel),
            "dbfs": round(float(20*np.log10(value)), 2),
            "offset_ms": round(float(sample-exact)*1000/RATE, 3)}


def examine(frames, samples, marker, k, fps):
    def grayscale(image):
        if cv is not None:
            return cv.cvtColor(image, cv.COLOR_BGR2GRAY)
        return np.asarray(Image.fromarray(image[:, :, ::-1]).convert("L"))

    gray = {n: grayscale(frames[n]) for n in range(k-2, k+3) if n in frames}
    black = [n for n, im in gray.items() if np.mean(im <= 10) >= .98]
    motion = [round(float(np.abs(gray[n].astype(np.int16) - gray[n-1]).mean()), 3)
              if n in gray and n-1 in gray else None for n in range(k-1, k+3)]
    holds = [[k+i-2, k+i-1] for i, d in enumerate(motion) if d is not None and d <= 1.]
    flags = []
    if len(gray) < 5:
        flags.append("incomplete_window")
    if black:
        flags.append("near_black")
    if holds:
        flags.append("possible_hold")
    if all(m is not None and m <= 1 for m in motion[1:3]):
        flags.append("low_contact_motion")
    return {"marker": marker, "frame": k, "seconds": round(float(k/fps), 6),
            "frames": list(gray), "motion_mad": motion, "near_black": black,
            "hold_pairs": holds, "audio_peak": peak(samples, k, fps), "advisories": flags}


def sheet(rows, frames, fps):
    h, w = next(iter(frames.values())).shape[:2]
    dy, dx = max(80, h)+36, max(80, w)+10
    ink, amber = (46, 32, 23), (16, 149, 229)
    out = np.full((67+dy*len(rows), 122+dx*5, 3), 255, np.uint8)
    labels = []

    def label(text, x, y, scale=.44, color=ink, center=False):
        if cv is None:
            labels.append((text, x, y, scale, color, center))
            return
        font = cv.FONT_HERSHEY_SIMPLEX
        if center:
            x -= cv.getTextSize(text, font, scale, 1)[0][0] // 2
        cv.putText(out, text, (x, y), font, scale, color, 1, cv.LINE_AA)

    label(f"IMPACT REVIEW    /    {float(fps):g} fps", 12, 24, .56)
    label("Peak in ms", 12, 52, .39)
    for col, title in enumerate(("K - 2", "K - 1", "CONTACT", "K + 1", "K + 2")):
        label(title, 115+col*dx+w//2, 52, .43, ink, True)
    for j, row in enumerate(rows):
        y = 64 + j*dy
        label(f"Hit {row['marker']}", 12, y+18, .48)
        label(f"{row['seconds']:.3f} s", 12, y+40, .42)
        pk = row["audio_peak"]
        val = f"{pk['offset_ms']:+.1f} ms" if pk and "offset_ms" in pk else "--"
        label(val, 12, y+62)
        for col, n in enumerate(range(row["frame"]-2, row["frame"]+3)):
            x = 115+col*dx
            if n in frames:
                out[y:y+h, x:x+w] = frames[n]
            else:
                out[y:y+h, x:x+w] = 233
            if col == 2:
                out[y-3:y, x-3:x+w+3] = out[y+h:y+h+3, x-3:x+w+3] = amber
                out[y:y+h, x-3:x] = out[y:y+h, x+w:x+w+3] = amber
            label(str(n) if n in frames else "--", x+w//2, y+h+20, .43, ink, True)
    if cv is not None:
        return cv.imencode(".jpg", out, [cv.IMWRITE_JPEG_QUALITY, 96])[1].tobytes()
    image = Image.fromarray(out[:, :, ::-1])
    draw = ImageDraw.Draw(image)
    for text, x, y, scale, color, center in labels:
        try:
            font = ImageFont.load_default(size=round(30 * scale))
        except TypeError:
            font = ImageFont.load_default()
        left, top, right, bottom = draw.textbbox((0, 0), text, font=font)
        if center:
            x -= (right-left) // 2
        draw.text((x, y-bottom), text, fill=color[::-1], font=font)
    from io import BytesIO
    buffer = BytesIO()
    image.save(buffer, format="JPEG", quality=96)
    return buffer.getvalue()


def main():
    cli = argparse.ArgumentParser(
        description="Review impact frames in a constant-frame-rate export. Writes "
                    "impact_review.jpg and impact_review.json. Requires ffmpeg and "
                    "ffprobe on PATH or in FFMPEG and FFPROBE.",
        epilog="Example: python impact_review.py cut.mp4 proof --hits 19,191,239,284,457,746 "
               "--clock 30 --width 140. At 60 fps, marker 19 becomes frame 38. "
               "The five columns are consecutive exported frames. A positive audio offset "
               "means the loudest sample in the +/-80 ms search window follows contact.")
    cli.add_argument("video", type=Path)
    cli.add_argument("output_directory", type=Path)
    cli.add_argument("--hits", required=True, help="Comma-separated zero-based timeline frames")
    cli.add_argument("--clock", default="30", help="Timeline frames per second, default 30")
    cli.add_argument("--width", type=int, default=140, help="Proof width per frame in pixels, default 140")
    args = cli.parse_args()
    try:
        markers = [Fraction(x.strip()) for x in args.hits.split(",")]
        clock = rate(args.clock)
        if min(markers) < 0 or clock <= 0 or args.width <= 0:
            raise ValueError("Use nonnegative hits and a positive clock and width.")
        src = args.video.resolve(strict=True)
        probe = [os.getenv("FFPROBE", "ffprobe"), "-v", "error", "-show_streams",
                 "-of", "json", str(src)]
        streams = json.loads(sp.check_output(probe))["streams"]
        video = next((s for s in streams if s["codec_type"] == "video"), None)
        audio = next((s for s in streams if s["codec_type"] == "audio"), None)
        if not video:
            raise ValueError("No video stream.")
        fps = rate(video.get("avg_frame_rate")) or rate(video.get("r_frame_rate"))
        if fps <= 0:
            raise ValueError("No usable video frame rate.")
        centers = [int(hit*fps/clock + Fraction(1, 2)) for hit in markers]
        out = args.output_directory
        out.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=out) as tmp:
            frames, samples = decode(src, centers, args.width, (video, audio), tmp)
        rows = [examine(frames, samples, int(m) if m.denominator == 1 else float(m), k, fps)
                for m, k in zip(markers, centers)]
        report = {"video": src.name, "fps": float(fps), "clock": float(clock),
                  "width": args.width, "audio_hz": RATE if audio else None,
                  "audio_window_ms": [-80, 80], "contacts": rows,
                  "notes": ["Motion is the mean absolute 8-bit grayscale difference for each "
                            "adjacent pair, ordered from K-2 to K+2.",
                            "A possible hold is a pair with motion <= 1. Near black means "
                            "at least 98% of pixels are <= 10. Intentional holds are valid.",
                            "Positive peak offsets are late. Music may be louder than an impact."]}
        proof = sheet(rows, frames, fps)
        (out / "impact_review.jpg").write_bytes(proof)
        (out / "impact_review.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        print(f"Reviewed {len(rows)} contacts at {float(fps):g} fps in {out}")
    except (OSError, ValueError, ZeroDivisionError, sp.CalledProcessError,
            cv.error if cv is not None else RuntimeError) as exc:
        cli.error(str(exc))


if __name__ == "__main__":
    main()
