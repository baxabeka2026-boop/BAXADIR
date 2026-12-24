"""Structural checks on authored action, not an estimate of rendered motion."""
import re


def active_lines(source, names, beat):
    """Put each actor's visible motion in the model prompt as well as the edit sheet."""
    moves = source.get("moves")
    t = beat["start_ms"]
    if not names or not isinstance(moves, dict) or moves.keys() != names.keys():
        raise ValueError(f"At {t} ms fill moves for exactly {list(names)}")
    phrases = {}
    for name, value in moves.items():
        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"At {t} ms write the movement of {name}")
        phrases[name] = value.strip()
    beat["moves"] = phrases
    return " ".join(f"{name} {phrase.rstrip('.')}." for name, phrase in phrases.items())


def normalized(text):
    return " ".join(re.findall(r"\w+", text.casefold()))


def audit(beats, duration, actors):
    """Check continuous spans across cuts, then summarize the actual one-second windows."""
    issues = []
    def flag(start, end, issue, role=None):
        issues.append(dict(start_ms=start, end_ms=end, issue=issue, actor=role))

    # A camera cut, SFX or a repeated sentence cannot reset an actor's clock.
    for role in [*actors, None]:
        previous, start = None, 0
        for b in beats:
            value = normalized(b["moves"][role] if role else b["action"])
            a, z = b["start_ms"], b["end_ms"]
            if value != previous:
                start = a
            if not value:
                flag(a, z, "empty cue", role)
            if role and (value in {"idle", "waits", "waiting", "stands still", "watches",
                                   "no movement", "no change", "unchanged", "same", "still", "none"}
                         or value.startswith(("stands idle ", "stands still ", "waits for ",
                                              "stays motionless", "remains motionless"))):
                flag(a, z, "replace idle cue", role)
            if z-start > 750 and a-start <= 750:
                flag(start, z, "develop the movement" if role else "show a new outcome", role)
            previous = value

    hold_start = None
    changes = []
    last = None
    for b in beats:
        a, z = b["start_ms"], b["end_ms"]
        if b["spacing"] == "hold":
            if hold_start is None:
                hold_start = a
            if z-hold_start > 125 and a-hold_start <= 125:
                flag(hold_start, z, "long pose hold")
        else:
            hold_start = None
        outcome = normalized(b["action"])
        if outcome != last:
            changes.append(a)
        last = outcome
    seconds = []
    for a in range(0, duration, 1000):
        z = min(a+1000, duration)
        group = [b for b in beats if b["start_ms"] < z and b["end_ms"] > a]
        new = [t for t in changes if a <= t < z]
        if not new and z-a == 1000:
            flag(a, z, "no new outcome in this second")
        seconds.append(dict(start_ms=a, end_ms=z, changes_ms=new,
                            outcomes=[b["action"] for b in group],
                            contacts=[b["hit_id"] for b in group
                                      if "hit_id" in b and b["start_ms"] >= a]))
    return dict(actors=list(actors), seconds=seconds, issues=issues)
