"""Compile half-open millisecond ranges to a video prompt and local edit cues."""
from fractions import Fraction
from pace import active_lines, audit
from cinema import SHAPES, coverage, lips, required, shot_info


def require(ok, message):
    if not ok:
        raise ValueError(message)


def string(obj, key):
    value = obj.get(key)
    require(isinstance(value, str) and value.strip(), f"Fill {key!r}")
    return value.strip()


def integer(obj, key):
    value = obj.get(key)
    require(type(value) is int and value >= 0, f"Expected nonnegative integer {key}")
    return value


def rate(value):
    fps = Fraction(str(value))
    require(fps > 0, "fps must be positive")
    return fps


def frame(ms, fps):
    return int(ms * fps / 1000 + Fraction(1, 2))


def stamp(ms):
    return f"{ms // 1000}.{ms % 1000:03d}"


def span(a, b):
    return f"{stamp(a)}–{stamp(b)}s"


def outline(topic, seconds, ratio, fps, fight):
    duration = 1000 * Fraction(seconds)
    require(duration.denominator == 1 and duration >= 1000,
            "Use >= 1 second, to millisecond precision")
    require(topic.strip(), "Empty topic")
    total = int(duration)
    fps = rate(fps)
    require(frame(total, fps) >= (6 if fight else 3), "Too few frames for this outline")
    actors = [dict(id="A", look="", motion="")]
    if fight:
        actors.append(dict(id="B", look="", motion=""))
        for actor in actors:
            actor["limit"] = ""
        # Keep a strike fast even when the outline spans a longer clip.
        contact = round(1000 * round(frame(total, fps) * .5) / fps)
        stop = round(1000 * (frame(contact, fps) + 1) / fps)
        launch = contact - min(250, total // 6)
        recoil = stop + min(333, (total - stop) // 2)
        # Scaffold short exchanges without adding unrequested impacts or cuts.
        # Actual choreography, framing, event count and timing are authored per brief.
        def intervals(a, b, last):
            count = max(1, (b-a+574)//575)
            return [("act" if j < count else last, a+(b-a)*j//count)
                    for j in range(1, count+1)]
        load = min(launch - round(1000/fps), max(total//4, launch-333))
        groups = [intervals(0, load, "act"),
                  [("load", launch), ("launch", contact), ("contact", stop), ("reaction", recoil)],
                  intervals(recoil, total, "reveal")]
    else:
        groups = [[("setup", total // 4)], [("act", 3 * total // 4)], [("reveal", total)]]
    shots, start = [], 0
    for group in groups:
        beats = []
        for phase, end in group:
            beat = dict(start_ms=start, end_ms=end, phase=phase, action="", fx="", sound="",
                        spacing=RHYTHM[phase][0], exposure=RHYTHM[phase][1])
            if phase == "contact":
                beat["hit_id"] = "H1"
            if fight:
                beat["moves"] = {actor["id"]: "" for actor in actors}
            beats.append(beat)
            start = end
        shots.append(dict(camera=dict(framing="", angle="", lens="", move=""), beats=beats))
    return dict(schema=2, topic=topic, mode="fight" if fight else "scene",
                pace="active" if fight else "natural",
                duration_ms=total, fps=str(fps), ratio=ratio, audio="dub",
                style="", continuity="", actors=actors, shots=shots, voices=[],
                exclusions="No extra limbs, duplicated figures, costume swaps, random spins, "
                           "text, logos, subtitles or gore.")


def cast(plan):
    actors = plan["actors"]
    require(isinstance(actors, list), "actors must be a list")
    result = {}
    for actor in actors:
        name = string(actor, "id")
        require(name.casefold() not in {s.casefold() for s in result}, f"Duplicate actor {name}")
        line = f"{name} — {string(actor, 'look')} {string(actor, 'motion')}"
        if plan["mode"] == "fight" or actor.get("limit"):
            line += " " + string(actor, "limit")
        for key in ("identity", "acting"):
            if "world" in plan or key in actor:
                line += " " + required(actor, key)
        result[name] = line
    require(result or plan["mode"] == "scene", "Name the fighter")
    return result


def check_voices(plan, names):
    voices = plan["voices"]
    require(isinstance(voices, list), "voices must be a list")
    require(not voices or plan["audio"] == "dub", "Voice cues require audio=dub")
    cursor = 0
    for voice in voices:
        a, b = integer(voice, "start_ms"), integer(voice, "end_ms")
        role = string(voice, "role")
        string(voice, "line")
        require(cursor <= a < b <= plan["duration_ms"], f"Invalid or overlapping line at {a}")
        require(type(voice.get("offscreen", False)) is bool, "offscreen must be boolean")
        if not voice.get("offscreen"):
            require(role in names, f"Unknown on-screen role {role}")
        if "length_ms" in voice:
            require(0 < integer(voice, "length_ms") <= b - a, f"Recording does not fit at {a}")
        cursor = b
    return voices


SOUND = {
    "dub": "Only the specified effects and ambience. No audible speech, narration or music. "
           "Mouth dialogue silently only in marked windows for later dubbing.",
    "sfx": "Effects and ambience only. No voices, speech, lip dialogue or music.",
    "silent": "Silent film. No audio, spoken dialogue or lip dialogue."
}
# Relative travel of the main action between two authored poses, before cel sampling.
CURVES = {
    "linear": ("even spacing", lambda t: t),
    "ease_in": ("accelerate", lambda t: t*t),
    "ease_out": ("decelerate", lambda t: 1-(1-t)**2),
    "smooth": ("ease in and out", lambda t: t*t*(3-2*t)),
    "hold": ("hold the key pose", lambda t: 0),
}
RHYTHM = {
    "setup": ("linear", "twos"), "read": ("smooth", "twos"),
    "load": ("smooth", "twos"), "launch": ("ease_in", "ones"),
    "contact": ("hold", "hold"), "reaction": ("ease_out", "ones"),
    "evade": ("smooth", "ones"), "recover": ("ease_out", "twos"),
    "act": ("linear", "ones"), "hold": ("hold", "hold"),
    "reveal": ("smooth", "twos"),
}


def build(plan):
    require(plan["schema"] == 2, "Unsupported plan schema")
    require(plan["mode"] in ("scene", "fight"), "mode must be scene or fight")
    require(plan["ratio"] in ("9:16", "16:9"), "Unsupported ratio")
    audio = plan["audio"]
    require(audio in SOUND, "audio must be dub, sfx or silent")
    total = integer(plan, "duration_ms")
    fps = rate(plan["fps"])
    require(total > 0 and frame(total, fps) > 0, "Duration too short")
    names = cast(plan)
    voices = check_voices(plan, names)
    pace = plan.get("pace", "natural")
    require(pace in ("active", "natural"), "pace must be active or natural")
    active = pace == "active"
    studio = "world" in plan
    lines = [f"{stamp(total)}s, {plan['ratio']}. Original 2D anime. {string(plan, 'style')}",
             string(plan, "continuity"), *names.values(), SOUND[audio]]
    if studio:
        lines.insert(2, " ".join(required(plan["world"], k) for k in ("near","far","light","air")))
    if active:
        lines.append("Open mid-action. Stagger the moves so each response starts before the "
                     "other motion settles. Carry momentum across cuts. Keep the subjects "
                     "legible through the final move.")
    require(isinstance(plan["shots"], list) and plan["shots"], "No shots")
    cursor, beats, hits = 0, [], []
    shots, mouth_keys = [], []
    for n, shot in enumerate(plan["shots"], 1):
        camera = ", ".join(string(shot["camera"], k) for k in ("framing", "angle", "lens", "move"))
        require(isinstance(shot["beats"], list) and shot["beats"], f"Empty shot {n}")
        stop = integer(shot["beats"][-1], "end_ms")
        lines.append(f"\nShot {n} [{span(cursor, stop)}] {camera}.")
        if studio:
            info = shot_info(shot, names, cursor, stop)
            shots.append(info)
            lines.append(info["reason"] + " " + info["background"])
        for source in shot["beats"]:
            a, b = integer(source, "start_ms"), integer(source, "end_ms")
            require(cursor == a < b <= total, f"Shot {n} needs a continuous beat from {cursor} ms")
            f0, f1 = frame(a, fps), frame(b, fps)
            require(f1 > f0, f"Beat at {a} ms has no frame at {fps} fps. Merge it or retime.")
            phase = string(source, "phase")
            require(phase in RHYTHM, f"Unknown phase {phase}")
            spacing = source.get("spacing", RHYTHM[phase][0])
            exposure = source.get("exposure", RHYTHM[phase][1])
            require(spacing in CURVES and exposure in ("ones", "twos", "hold"),
                    f"Invalid spacing or exposure at {a}")
            require((spacing == "hold") == (exposure == "hold"),
                    f"Use hold on both spacing and exposure at {a}")
            action = string(source, "action")
            beat = dict(shot=n, camera=camera, phase=phase, action=action, start_ms=a, end_ms=b,
                        start_frame=f0, end_frame_exclusive=f1, spacing=spacing, exposure=exposure)
            if studio:
                beat["background"] = info["background"]
            if phase == "contact":
                key = string(source, "hit_id")
                require(all(h["id"] != key for h in hits), f"Repeated hit_id {key}")
                beat["hit_id"] = key
                hits.append(dict(id=key, at_ms=a, frame=f0, action=action))
            else:
                require("hit_id" not in source, f"Only contact takes hit_id at {a}")
            rhythm = CURVES[spacing][0]
            if exposure != "hold":
                rhythm += f" on {exposure}"
            if active:
                movement = active_lines(source, names, beat)
                cue = f"[{span(a, b)}] {movement} {action} ({rhythm})"
            else:
                require("moves" not in source, "Set pace to active to include moves")
                cue = f"[{span(a, b)}] {phase.capitalize()} ({rhythm}). {action}"
            for key in ("camera_cue", "fx"):
                if source.get(key):
                    beat[key] = string(source, key)
                    cue += " " + beat[key]
            if source.get("sound"):
                require(audio != "silent", f"Unexpected sound at {a} in silent film")
                t = integer(source, "sound_ms") if "sound_ms" in source else a
                require(a <= t < b, f"Sound cue outside beat at {a}")
                beat.update(sound=string(source, "sound"), sound_ms=t)
                cue += f" SFX {stamp(t)}s — {beat['sound']}"
            else:
                require("sound_ms" not in source, f"Missing sound at {a}")
            beats.append(beat)
            lines.append(cue)
            cursor = b
    require(cursor == total, f"Timeline ends at {cursor}, expected {total} ms")
    if plan["mode"] == "fight":
        phases = [b["phase"] for b in beats]
        require(hits or "evade" in phases, "Show the contact or the evasion")
        for i, phase in enumerate(phases):
            if phase == "contact":
                require(i > 0 and phases[i-1] == "launch" and phases[i+1:i+2] == ["reaction"],
                        f"{beats[i]['hit_id']} needs launch → contact → reaction")
    for v in voices:
        keys = lips(v, fps)
        mouth_keys.extend(keys)
        if not v.get("offscreen"):
            line = f"[{span(v['start_ms'], v['end_ms'])}] {v['role']} mouths words silently."
            if keys:
                line += " Only this speaker articulates. " + ", ".join(
                    f"{stamp(k['at_ms'])}s {SHAPES[k['shape']]}" for k in keys) + "."
            lines.append(line)
    lines.append(string(plan, "exclusions"))
    cues = dict(topic=string(plan, "topic"), duration_ms=total, fps=str(fps),
                frames=frame(total, fps), ratio=plan["ratio"], audio=audio,
                beats=beats, hits=hits, voices=voices)
    if active:
        cues["pace"] = audit(beats, total, names)
    if studio:
        cues["studio"] = coverage(shots, beats, voices, fps, total)
        cues["studio"].update(world=plan["world"], actors=plan["actors"])
    if mouth_keys:
        cues["mouth_keys"] = mouth_keys
    return "\n".join(lines), cues


def rows(cues, by_ms):
    """Stream the exposure sheet. Visual cuts snap once. SFX retain their exact ms."""
    fps = rate(cues["fps"])
    actors = cues.get("pace", {}).get("actors", [])
    extra = ["background", "mouth_role", "mouth_shape"] if "studio" in cues or "mouth_keys" in cues else []
    clock = ["ms"] if by_ms else ["frame", "start_ms", "drawing_from_frame"]
    yield clock + ["shot", "phase", "through_pct", "motion_pct", "spacing", "exposure",
                   "camera", "action", "fx", "contact_id", "sound_ms", "sound", "role",
                   *("move_" + name for name in actors), *extra]
    windows = [(v["start_ms"] if by_ms else frame(v["start_ms"], fps),
                v["end_ms"] if by_ms else frame(v["end_ms"], fps), v) for v in cues["voices"]]
    marks = {(m["at_ms"] if by_ms else m["frame"]): m["shape"] for m in cues.get("mouth_keys", [])}
    window, pose = 0, ""
    for beat in cues["beats"]:
        a, b = beat["start_ms"], beat["end_ms"]
        lo, hi = (a, b) if by_ms else (beat["start_frame"], beat["end_frame_exclusive"])
        camera = (beat["camera"] + " " + beat.get("camera_cue", "")).strip()
        step = {"ones": 1, "twos": 2, "hold": hi-lo}[beat["exposure"]]
        curve = CURVES[beat["spacing"]][1]
        for i in range(lo, hi):
            t = i if by_ms else round(float(1000 * i / fps), 4)
            hit = beat.get("hit_id", "") if i == lo else ""
            sound = "sound_ms" in beat and (
                i == beat["sound_ms"] if by_ms else
                i == min(hi-1, max(lo, frame(beat["sound_ms"], fps))))
            while window < len(windows) and i >= windows[window][1]:
                window += 1
                pose = ""
            voice = windows[window][2] if window < len(windows) and i >= windows[window][0] else {}
            role = voice.get("role", "")
            pose = marks.get(i, pose)
            face = role if not voice.get("offscreen") else ""
            details = [beat.get("background", ""), face, pose if face else ""] if extra else []
            drawing = i if by_ms else i - (i-lo) % step
            clock = [i] if by_ms else [i, t, drawing]
            yield clock + [beat["shot"], beat["phase"], round(100*(i-lo)/(hi-lo), 5),
                           round(100*curve((drawing-lo)/(hi-lo)), 5), beat["spacing"],
                           beat["exposure"], camera, beat["action"], beat.get("fx", ""), hit,
                           beat["sound_ms"] if sound else "", beat["sound"] if sound else "", role,
                           *(beat["moves"][name] for name in actors), *details]
