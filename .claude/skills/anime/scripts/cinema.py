"""Shot coverage, continuity and timed silent animation of a speaking role."""
from fractions import Fraction
from itertools import pairwise


SHAPES = {
    "closed": "lips meet",
    "open": "jaw opens",
    "wide": "lips spread",
    "round": "lips round",
    "teeth": "upper teeth approach lower lip",
    "rest": "jaw relaxes",
}


def enrich(plan):
    plan["world"] = dict(near="", far="", light="", air="")
    for actor in plan["actors"]:
        actor.update(identity="", acting="")
    for shot in plan["shots"]:
        shot.update(reason="", background="", mouths=[])
        # Leave choreography and contact spans intact. In a scene, give a
        # longer take room for focus changes without demanding extra cuts.
        if plan["mode"] == "scene":
            blocks = []
            for beat in shot["beats"]:
                a, b = beat["start_ms"], beat["end_ms"]
                count = (b-a+999)//1000
                for i in range(count):
                    blocks.append(dict(beat, start_ms=a+(b-a)*i//count,
                                       end_ms=a+(b-a)*(i+1)//count, camera_cue=""))
            shot["beats"] = blocks
    return plan


def required(obj, key):
    v = obj.get(key)
    if not isinstance(v, str) or not v.strip():
        raise ValueError(f"Fill {key} for the studio plan")
    return v.strip()


def shot_info(shot, names, start, end):
    mouths = shot.get("mouths")
    if not isinstance(mouths, list) or not set(mouths) <= set(names) or len(mouths) != len(set(mouths)):
        raise ValueError(f"List visible mouths by exact actor ID at {start} ms. Use [] for none.")
    return dict(start_ms=start, end_ms=end, reason=required(shot, "reason"),
                background=required(shot, "background"), mouths=mouths,
                angle=required(shot["camera"], "angle"), framing=required(shot["camera"], "framing"))


def lips(voice, fps):
    keys = voice.get("mouth", [])
    role = voice["role"]
    if not isinstance(keys, list) or (keys and voice.get("offscreen")):
        raise ValueError(f"{role}: mouth must be a list for visible speech only")
    prev = -1
    result = []
    for key in keys:
        t, shape = key["at_ms"], key["shape"]
        if type(t) is not int or not voice["start_ms"] <= t < voice["end_ms"] or shape not in SHAPES:
            raise ValueError(f"{role}: invalid mouth pose at {t} ms")
        index = int(t * fps / 1000 + Fraction(1, 2))
        if index <= prev or index >= int(voice["end_ms"] * fps / 1000 + Fraction(1, 2)):
            raise ValueError(f"{role}: no separate exposure for mouth pose at {t} ms")
        prev = index
        result.append(dict(at_ms=t, frame=index, shape=shape, role=role))
    return result


def coverage(shots, beats, voices, fps, duration):
    issues, events = [], []
    previous = None
    for i, shot in enumerate(shots):
        view = (shot["angle"].strip().casefold(), shot["framing"].strip().casefold())
        if view != previous:
            events.append((shot["start_ms"], f"shot {i+1}", shot["reason"]))
        else:
            issues.append(f"{shot['start_ms']} ms: consecutive shots have the same angle and framing")
        previous = view
    last_cue = None
    for i, beat in enumerate(beats):
        t = beat["start_ms"]
        if beat.get("camera_cue"):
            cue = beat["camera_cue"].casefold()
            if cue != last_cue:
                events.append((t, "reframe", beat["camera_cue"]))
            last_cue = cue
        if beat["phase"] == "contact" and i and i+1 < len(beats):
            if len({b["shot"] for b in beats[i-1:i+2]}) > 1:
                issues.append(f"{t} ms: keep approach, contact and first reaction readable across cuts")
    events.sort()
    for a, b in pairwise([e[0] for e in events] + [duration]):
        if b-a > 1000 + 500/fps:
            issues.append(f"{a}-{b} ms: motivate a new angle or reframe within this shot")
    for voice in voices:
        a, b, role = voice["start_ms"], voice["end_ms"], voice["role"]
        if voice.get("offscreen"):
            continue
        if len(voice.get("mouth", [])) < 2:
            issues.append(f"{role} {a}-{b} ms: mark the mouth movement and release")
        for shot in shots:
            t = shot["start_ms"]
            if t < b and shot["end_ms"] > a:
                if role not in shot["mouths"]:
                    issues.append(f"{role} {max(t,a)} ms: speaker mouth not visible")
                if a < t < b:
                    issues.append(f"{role} {t} ms: cut during visible speech, check syllable or reframe")
    return dict(shots=shots, camera_events=events, issues=issues)
