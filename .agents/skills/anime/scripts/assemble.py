"""Build a silent CFR picture track from measured source frames and studio cues."""
import argparse
from fractions import Fraction
import json
import os
from pathlib import Path
import subprocess as sp
from tempfile import TemporaryDirectory


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def probe(path):
    result = sp.check_output([os.getenv("FFPROBE", "ffprobe"), "-v", "error",
        "-select_streams", "v:0", "-show_streams", "-show_entries",
        "stream=width,height,avg_frame_rate,r_frame_rate,sample_aspect_ratio,nb_frames:"
        "stream_side_data=rotation", "-of", "json", str(path)])
    streams = json.loads(result)["streams"]
    if not streams:
        raise ValueError(f"No video in {path.name}")
    return streams[0]


def display(stream):
    sar = stream.get("sample_aspect_ratio", "1:1")
    pixel = Fraction(sar.replace(":", "/")) if sar not in ("N/A","0:1") else 1
    return Fraction(stream["width"], stream["height"]) * pixel


def build(cues, manifest, out):
    if out.exists() or out.suffix.lower() != ".mp4":
        raise ValueError("Choose a fresh .mp4 path")
    fps = Fraction(cues["fps"])
    ratio = Fraction(cues["ratio"].replace(":", "/"))
    shots = cues["studio"]["shots"]
    sources = read(manifest)["clips"]
    if not shots or len(sources) != len(shots):
        raise ValueError("Need one selected source range per planned shot")
    cmd = [os.getenv("FFMPEG", "ffmpeg"), "-nostdin", "-v", "error", "-xerror", "-n"]
    filters, links, counts = [], [], []
    elapsed = 0
    for i, (shot, item) in enumerate(zip(shots, sources)):
        start = item["in_frame"]
        if type(start) is not int or start < 0:
            raise ValueError(f"Bad in_frame for shot {i+1}")
        path = (manifest.parent / item["file"]).resolve(strict=True)
        s = probe(path)
        if any(Fraction(s[k]) != fps for k in ("avg_frame_rate","r_frame_rate")):
            raise ValueError(f"Conform shot {i+1} to the planned CFR first")
        if any(v.get("rotation", 0) for v in s.get("side_data_list", [])):
            raise ValueError(f"Resolve display rotation for shot {i+1} first")
        if abs(display(s)/ratio - 1) > .001:
            raise ValueError(f"Check framing of shot {i+1} before assembly")
        if not i:
            size = (s["width"], s["height"])
        if size != (s["width"], s["height"]):
            raise ValueError("Match source dimensions first")
        end = int(shot["end_ms"] * fps / 1000 + Fraction(1, 2))
        take = end - elapsed
        if take <= 0 or (s.get("nb_frames") and int(s["nb_frames"]) < start+take):
            raise ValueError(f"Shot {i+1} needs {take} real frames starting at {start}")
        elapsed = end
        counts.append(take)
        cmd += ["-i", str(path)]
        filters.append(f"[{i}:v:0]trim=start_frame={start}:end_frame={start+take},"
                       f"setpts=PTS-STARTPTS,setsar={ratio*size[1]/size[0]}:max=10000[s{i}]")
        links.append(f"[s{i}]")
    if elapsed != cues["frames"]:
        raise ValueError("Shot ranges do not match target frame count")
    filters.append("".join(links)+f"concat=n={len(shots)}:v=1:a=0,"
                   f"settb=expr={1/fps},setpts=N[v]")
    out.parent.mkdir(exist_ok=True, parents=True)
    with TemporaryDirectory(dir=out.parent) as folder:
        temp = Path(folder)/"cut.mp4"
        sp.run(cmd + ["-filter_complex", ";".join(filters), "-map", "[v]", "-an",
                      "-r", str(fps), "-fps_mode", "cfr", "-c:v", "libx264", "-crf", "15",
                      "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(temp)], check=True)
        check = probe(temp)
        if (int(check["nb_frames"]) != elapsed or Fraction(check["avg_frame_rate"]) != fps
                or abs(display(check)/ratio - 1) > .001):
            raise ValueError("Verify clip lengths, frame rate and display ratio")
        temp.rename(out)
    print(f"Frames by shot {counts}. Silent picture track, {elapsed} frames at {fps} fps.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("cues", "manifest", "out"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    try:
        build(read(args.cues), args.manifest, args.out)
    except (ValueError, TypeError, KeyError, OSError, ArithmeticError, sp.CalledProcessError) as exc:
        parser.error(str(exc))
