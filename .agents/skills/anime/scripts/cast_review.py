"""Local, manual visual comparison of original stills, video frames and named crops."""
import argparse
from decimal import Decimal
from fractions import Fraction
import json
import math
import os
from pathlib import Path
import re
import subprocess as sp
from tempfile import TemporaryDirectory

from PIL import Image, ImageDraw, ImageFont, ImageOps, UnidentifiedImageError


def review_points(cues):
    """Pick edit boundaries and action keys. These are targets, never observations."""
    count, fps = cues["frames"], Fraction(cues["fps"])
    if type(count) is not int or count < 1 or fps <= 0:
        raise ValueError("Invalid frame count or rate in cues.")
    points = {}

    def mark(n, label, neighbors=(0,)):
        if type(n) is not int or not 0 <= n < count:
            raise ValueError(f"Bad cue frame for {label}")
        for k in neighbors:
            if 0 <= n+k < count:
                points.setdefault(n+k, []).append(label if k == 0 else f"{label} {k:+d}")

    mark(count-1, "end")
    for sec in range((cues["duration_ms"]+999)//1000):
        at = int(sec * fps + Fraction(1, 2))
        if at < count:
            mark(at, f"{sec}s")
    previous = None
    for beat in cues["beats"]:
        if beat["shot"] != previous:
            mark(beat["start_frame"], f"shot {beat['shot']}", (-1, 0))
            previous = beat["shot"]
        if beat.get("camera_cue"):
            mark(beat["start_frame"], "reframe")
    for hit in cues["hits"]:
        mark(hit["frame"], f"hit {hit['id']}", (-2,-1,0,1,2))
    for key in cues.get("mouth_keys", []):
        mark(key["frame"], f"{key['role']} {key['shape']}", (-1,0,1))
    return points


def parse_boxes(specs):
    boxes = {}
    for spec in specs:
        key, _, coords = spec.partition("=")
        match = re.fullmatch(r"([A-Za-z][A-Za-z0-9_-]{0,23})(?:@([1-9]\d*))?", key)
        if not match:
            raise ValueError(f"Use name[@row]=left,top,right,bottom for {spec!r}.")
        name, row = match.groups()
        overrides = boxes.setdefault(name.lower(), {})
        row = int(row or 0)
        if row in overrides:
            raise ValueError(f"Duplicate box: {key}")
        x, y, right, bottom = map(float, coords.split(","))
        if not (0 <= x < right <= 1 and 0 <= y < bottom <= 1):
            raise ValueError(f"Invalid normalized edges for {key}.")
        overrides[row] = (x, y, right, bottom)
    return boxes


def video(path, frames, temp):
    """Decode the requested frame numbers once. Retain source PTS even for VFR."""
    src = ["-protocol_whitelist", "file", "-i", str(path)]
    probe = [os.getenv("FFPROBE", "ffprobe"), "-v", "error", "-select_streams", "V:0",
             "-show_entries", "stream=index,avg_frame_rate,r_frame_rate,nb_frames,time_base,start_time", "-of", "json"]
    streams = json.loads(sp.check_output(probe + src))["streams"]
    if not streams:
        raise ValueError(f"No video in {path.name}.")
    expr = "+".join(f"eq(n,{n})" for n in frames)
    cmd = [os.getenv("FFMPEG", "ffmpeg"), "-hide_banner", "-nostats", "-nostdin",
           "-xerror", "-copyts", *src, "-map", "0:V:0", "-vf", f"select='{expr}',showinfo",
           "-frames:v", str(len(frames)), "-fps_mode", "passthrough", "-start_number", "1",
           "decoded-%05d.png"]
    run = sp.run(cmd, cwd=temp, stderr=sp.PIPE)
    log = run.stderr.decode("utf-8", errors="replace")
    if run.returncode:
        raise ValueError(f"Cannot decode {path.name}: {log[-600:]}")
    info = re.findall(r"Parsed_showinfo_[^\n]*?\bn:\s*\d+\s+pts:\s*(\S+)\s+pts_time:(\S+).*?\bsar:(\d+)/(\d+)", log)
    decoded = {}
    for i, n in enumerate(sorted(frames), 1):
        file = temp / f"decoded-{i:05d}.png"
        if not file.is_file():
            raise ValueError(f"Frame {n} is outside {path.name}.")
        if i > len(info):
            raise ValueError(f"Missing FFmpeg frame metadata for {path.name}.")
        pts, seconds, a, b = info[i-1]
        decoded[n] = (file, {"frame": n, "pts": int(pts) if pts != "NOPTS" else None,
                             "pts_seconds": float(seconds) if seconds != "NOPTS" else None,
                             "pixel_aspect": [int(a), int(b)]})
    return streams[0], [decoded[n] for n in frames]


def extract(path, frames, temp):
    try:
        with Image.open(path) as im:
            if not getattr(im, "is_animated", False):
                return {"type": "still"}, [(path, {"frame": None, "pixel_aspect": [1, 1]})]
    except UnidentifiedImageError:
        pass
    stream, items = video(path, frames, temp)
    return {"type": "video", **stream}, items


def save_row(file, row, boxes, out):
    with Image.open(file) as source:
        im = ImageOps.exif_transpose(source).convert("RGBA")
    im.info.clear()
    n = row["number"]
    row.update(size=im.size, file=f"{n:03d}.png", crops={})
    im.save(out / row["file"])
    w, h = im.size
    for name, overrides in boxes.items():
        edges = overrides.get(n, overrides.get(0))
        if edges is None:
            continue
        # Avoid losing a pixel to floating-point noise, e.g. 0.29 * 100.
        x, y, right, bottom = (Decimal(str(v))*d for v, d in zip(edges, (w, h, w, h)))
        pixels = (math.floor(x), math.floor(y), math.ceil(right), math.ceil(bottom))
        filename = f"{n:03d}-{name}.png"
        im.crop(pixels).save(out / filename)
        row["crops"][name] = {"normalized": edges, "pixels": pixels, "file": filename}


def sheet(out, rows, names, page):
    """Fit without stretching. A blank cell is an unspecified crop."""
    cols = len(names)+1 if names else min(3, len(rows))
    lines = len(rows) if names else math.ceil(len(rows)/cols)
    width, height = 300, 310
    canvas = Image.new("RGB", (cols*width+12, lines*height+12), "#151921")
    draw = ImageDraw.Draw(canvas)
    try:
        font = ImageFont.truetype("arial.ttf", 16)
    except OSError:
        font = ImageFont.load_default()
    filename = "cast_review.jpg" if page == 1 else f"cast_review-{page}.jpg"
    for index, row in enumerate(rows):
        row["sheet"] = filename
        a, b = row["pixel_aspect"]
        sar = a / b if a and b else 1
        for col, name in enumerate([None, *names]):
            cell = row["crops"].get(name) if name else row
            if not cell:
                continue
            x = 12 + width * (col if names else index % cols)
            y = 12 + height * (index if names else index // cols)
            marker = "STILL" if row["frame"] is None else f"FRAME {row['frame']}"
            label = name.upper() if name else f"S{row['source']}   {marker}"
            draw.text((x, y+3), f"#{row['number']:02d}", font=font, fill="#ffc86b")
            draw.text((x+54, y+3), label, font=font, fill="white")
            with Image.open(out / cell["file"]) as im:
                scale = min((width-12)/(im.width*sar), (height-42)/im.height)
                w, h = max(1, round(im.width*sar*scale)), max(1, round(im.height*scale))
                thumb = im.resize((w, h), Image.Resampling.LANCZOS)
                canvas.paste(thumb, (x+(width-12-w)//2, y+30+(height-42-h)//2), thumb)
    canvas.save(out / filename, quality=95, subsampling=0)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("sources", type=Path, nargs="+", help="Local stills and/or videos, in review order")
    cli.add_argument("--out", type=Path, required=True, help="New output directory")
    selection = cli.add_mutually_exclusive_group()
    selection.add_argument("--frames", help="Zero-based frame numbers per video, e.g. 0,12,24")
    selection.add_argument("--cues", type=Path, help="Sample the planned cuts, seconds, hits and mouth poses")
    cli.add_argument("--box", action="append", default=[], metavar="NAME[@ROW]=L,T,R,B",
                     help="Normalized edges, e.g. face=.2,.1,.6,.5 or face@2=.3,.1,.7,.5")
    args = cli.parse_args()
    try:
        notes = {}
        if args.cues:
            cues = json.loads(args.cues.read_text(encoding="utf-8-sig"))
            notes = review_points(cues)
            frames = sorted(notes)
        else:
            frames = [int(n) for n in (args.frames or "0").split(",")]
        if min(frames) < 0 or len(set(frames)) != len(frames):
            raise ValueError("Use distinct, nonnegative frame numbers.")
        boxes = parse_boxes(args.box)
        dest = args.out.absolute()
        if dest.exists():
            raise ValueError(f"Choose a new output directory: {dest}")
        dest.parent.mkdir(parents=True, exist_ok=True)
        sources, rows = [], []
        with TemporaryDirectory(dir=dest.parent) as tmp:
            out = Path(tmp) / "review"
            out.mkdir()
            for i, arg in enumerate(args.sources, 1):
                path = arg.resolve(strict=True)
                if not path.is_file():
                    raise ValueError(f"Expected a local file: {arg}")
                with TemporaryDirectory(dir=tmp) as folder:
                    source, items = extract(path, frames, Path(folder))
                    if notes and source["type"] == "video":
                        fps = Fraction(cues["fps"])
                        if (any(Fraction(source[k]) != fps for k in ("avg_frame_rate", "r_frame_rate"))
                                or int(source.get("nb_frames", cues["frames"])) != cues["frames"]):
                            raise ValueError("Use a matching CFR edit or select observed --frames instead.")
                    sources.append({"id": i, "name": path.name, **source})
                    for file, metadata in items:
                        row = {"number": len(rows)+1, "source": i, **metadata}
                        if metadata["frame"] in notes:
                            row["planned"] = notes[metadata["frame"]]
                        save_row(file, row, boxes, out)
                        rows.append(row)
            if notes and not any(s["type"] == "video" for s in sources):
                raise ValueError("--cues needs a video to inspect.")
            if any(max(spec) > len(rows) for spec in boxes.values()):
                raise ValueError(f"Crop refers to an unknown row. Last row is {len(rows)}.")
            per_page = 8 if boxes else 18
            for start in range(0, len(rows), per_page):
                sheet(out, rows[start:start+per_page], list(boxes), start//per_page+1)
            report = {"sources": sources, "rows": rows}
            (out / "cast_review.json").write_text(json.dumps(report, indent=2, ensure_ascii=False),
                                                  encoding="utf-8")
            out.rename(dest)
        print(f"Saved {len(rows)} numbered views in {dest}")
    except (OSError, ValueError, KeyError, TypeError, ArithmeticError, sp.CalledProcessError) as exc:
        cli.error(str(exc))


if __name__ == "__main__":
    main()
