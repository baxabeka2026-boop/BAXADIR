"""2D caricature characters for the bus-ride short. Front view, feet on (0,0), height ~560 at scale 1.
Club crests and sponsor logos are left off on purpose; kits use club colours and shirt numbers only."""

INK = "#1F1A17"
S = f'stroke="{INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"'
S4 = f'stroke="{INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"'

MU_RED = "#DA291C"
COV_BLUE = "#6CB4E4"
WHITE = "#FBF7EE"

PEOPLE = {
    # skin, hair colour, hair style, beard, kit
    "bruno": dict(skin="#E2AE86", hair="#3B2618", style="quiff", beard="stubble", beardc="#4A3020", kit="mu", num="8", brows="#2C1C12", captain=True),
    "cunha": dict(skin="#C38C63", hair="#17110D", style="crop", beard="thin", beardc="#1E1611", kit="mu", num="10", brows="#17110D"),
    "dalot": dict(skin="#DDA77E", hair="#24180F", style="crop", beard="full", beardc="#24180F", kit="mu", num="2", brows="#24180F"),
    "mu1": dict(skin="#F0C6A0", hair="#8A5A2B", style="crop", beard=None, kit="mu", num="5", brows="#6A4220"),
    "mu2": dict(skin="#8D5A3B", hair="#120D0A", style="buzz", beard=None, kit="mu", num="19", brows="#120D0A"),
    "poch": dict(skin="#E6BC96", hair="#9C9893", style="swept", beard="stubble", beardc="#8A8682", kit="coat", num="", brows="#6E6A66"),
    "ref": dict(skin="#EFC7A2", hair="#5A4636", style="buzz", beard=None, kit="ref", num="", brows="#4A3A2E"),
    "cov1": dict(skin="#F2CBA6", hair="#C9A060", style="crop", beard=None, kit="cov", num="7", brows="#9A7440"),
    "cov2": dict(skin="#7A4B30", hair="#0F0B09", style="buzz", beard="thin", beardc="#0F0B09", kit="cov", num="4", brows="#0F0B09"),
    "fan1": dict(skin="#F0C6A0", hair="#3A2A1E", style="crop", beard="full", beardc="#3A2A1E", kit="fan", num="", brows="#3A2A1E"),
    "fan2": dict(skin="#B47B55", hair="#1A1410", style="buzz", beard=None, kit="fan2", num="", brows="#1A1410"),
}


def _g(inner, id=None, tf=None):
    a = (f' id="{id}"' if id else "") + (f' transform="{tf}"' if tf else "")
    return f"<g{a}>{inner}</g>"


def hair(c, style):
    if style == "quiff":  # Bruno: short sides, volume swept up and back
        return (f'<path d="M -62 -430 C -66 -486 -40 -520 0 -524 C 30 -540 66 -528 72 -500 C 78 -470 70 -446 64 -430 '
                f'C 56 -460 40 -478 6 -480 C -24 -480 -48 -462 -62 -430 Z" fill="{c}" {S4}/>'
                f'<path d="M -10 -512 C 14 -526 40 -526 58 -508" fill="none" stroke="#5A3C28" stroke-width="5" stroke-linecap="round"/>')
    if style == "crop":
        return (f'<path d="M -62 -428 C -64 -484 -34 -508 0 -508 C 36 -508 64 -484 62 -428 C 50 -452 30 -464 0 -464 C -30 -464 -50 -452 -62 -428 Z" fill="{c}" {S4}/>')
    if style == "buzz":
        return (f'<path d="M -60 -432 C -60 -480 -30 -500 0 -500 C 30 -500 60 -480 60 -432 C 46 -456 26 -464 0 -464 C -26 -464 -46 -456 -60 -432 Z" fill="{c}" opacity="0.9" {S4}/>')
    if style == "swept":  # Pochettino: grey hair combed back, higher forehead
        return (f'<path d="M -62 -420 C -66 -480 -36 -510 4 -510 C 42 -510 66 -484 62 -420 C 56 -446 46 -462 30 -470 C 10 -476 -14 -476 -34 -466 C -50 -456 -58 -440 -62 -420 Z" fill="{c}" {S4}/>'
                f'<path d="M -30 -494 C 0 -500 30 -498 50 -486" fill="none" stroke="#C9C5C0" stroke-width="5" stroke-linecap="round"/>')
    return ""


def face(p, d, mouth):
    skin = d["skin"]
    head = (f'<path d="M 0 -500 C 44 -500 64 -466 64 -424 C 64 -380 46 -346 0 -340 C -46 -346 -64 -380 -64 -424 C -64 -466 -44 -500 0 -500 Z" fill="{skin}" {S}/>'
            f'<ellipse cx="-66" cy="-418" rx="10" ry="16" fill="{skin}" {S4}/><ellipse cx="66" cy="-418" rx="10" ry="16" fill="{skin}" {S4}/>')
    beard = ""
    bc = d.get("beardc", "#000")
    if d["beard"] == "stubble":
        beard = f'<path d="M -60 -404 C -56 -360 -30 -342 0 -342 C 30 -342 56 -360 60 -404 C 48 -380 30 -372 0 -372 C -30 -372 -48 -380 -60 -404 Z" fill="{bc}" opacity="0.45"/>'
    elif d["beard"] == "thin":
        beard = (f'<path d="M -58 -400 C -50 -360 -28 -344 0 -344 C 28 -344 50 -360 58 -400 C 50 -372 30 -360 0 -358 C -30 -360 -50 -372 -58 -400 Z" fill="{bc}" opacity="0.85"/>'
                 f'<path d="M -20 -392 Q 0 -400 20 -392" stroke="{bc}" stroke-width="6" fill="none" stroke-linecap="round"/>')
    elif d["beard"] == "full":
        beard = f'<path d="M -62 -410 C -60 -356 -32 -334 0 -334 C 32 -334 60 -356 62 -410 C 48 -384 30 -376 0 -376 C -30 -376 -48 -384 -62 -410 Z" fill="{bc}"/>'
    brows = (f'<path d="M -36 -446 Q -20 -456 -6 -448" stroke="{d["brows"]}" stroke-width="8" fill="none" stroke-linecap="round"/>'
             f'<path d="M 6 -448 Q 20 -456 36 -446" stroke="{d["brows"]}" stroke-width="8" fill="none" stroke-linecap="round"/>')
    eyes = _g(f'<ellipse cx="-20" cy="-426" rx="9" ry="11" fill="{WHITE}" {S4}/><circle cx="-18" cy="-425" r="5" fill="{INK}"/>'
              f'<ellipse cx="20" cy="-426" rx="9" ry="11" fill="{WHITE}" {S4}/><circle cx="22" cy="-425" r="5" fill="{INK}"/>', id=f"{p}-eyes")
    nose = f'<path d="M 2 -418 Q 12 -400 0 -394" fill="none" {S4}/>'
    m = {"smile": f'<path d="M -20 -376 Q 0 -360 20 -376" fill="none" {S4}/>',
         "grin": f'<path d="M -24 -380 Q 0 -350 24 -380 Z" fill="{WHITE}" {S4}/>',
         "o": f'<ellipse cx="0" cy="-372" rx="11" ry="14" fill="{INK}"/>',
         "flat": f'<path d="M -16 -374 L 16 -374" fill="none" {S4}/>',
         "sad": f'<path d="M -18 -366 Q 0 -380 18 -366" fill="none" {S4}/>',
         "yawn": f'<ellipse cx="0" cy="-370" rx="16" ry="22" fill="{INK}"/>'}[mouth]
    return head + beard + brows + eyes + nose + _g(m, id=f"{p}-mouth") + hair(d["hair"], d["style"])


def body(p, d, flip=False):
    kit = d["kit"]
    shirt, shorts, socks, trim = {
        "mu": (MU_RED, WHITE, INK, WHITE), "cov": (COV_BLUE, WHITE, COV_BLUE, WHITE),
        "ref": ("#F2C230", INK, INK, INK), "coat": ("#1E2433", "#2C2F38", INK, "#3A4152"),
        "fan": ("#2E3A4A", "#3A3A40", INK, "#B33A2E"), "fan2": ("#5A3E2E", "#3A3A40", INK, "#E2B34A"),
    }[kit]
    skin = d["skin"]
    if kit in ("coat", "fan", "fan2"):
        legs = (f'<g id="{p}-legL"><rect x="-36" y="-170" width="30" height="160" rx="12" fill="{shorts}" {S}/><ellipse cx="-24" cy="-6" rx="28" ry="12" fill="{INK}"/></g>'
                f'<g id="{p}-legR"><rect x="6" y="-170" width="30" height="160" rx="12" fill="{shorts}" {S}/><ellipse cx="24" cy="-6" rx="28" ry="12" fill="{INK}"/></g>')
        torso = f'<path d="M -68 -160 C -72 -240 -62 -306 -44 -334 L 44 -334 C 62 -306 72 -240 68 -160 Z" fill="{shirt}" {S}/>'
        if kit == "coat":
            torso += (f'<path d="M -30 -334 L 0 -280 L 30 -334" fill="#E8E4DC" {S4}/><path d="M 0 -280 L 0 -170" stroke="#111" stroke-width="4"/>'
                      f'<path d="M -36 -336 C -20 -318 20 -318 36 -336 L 30 -350 C 10 -340 -10 -340 -30 -350 Z" fill="#8C1D18" {S4}/>')
        else:
            torso += f'<path d="M -64 -250 L 64 -250" stroke="{trim}" stroke-width="14"/>'
        sleeve = shirt
    else:
        legs = (f'<g id="{p}-legL"><rect x="-36" y="-150" width="28" height="140" rx="12" fill="{skin}" {S}/><rect x="-37" y="-86" width="30" height="76" rx="10" fill="{socks}" {S4}/>'
                f'<ellipse cx="-24" cy="-6" rx="28" ry="12" fill="{INK}"/></g>'
                f'<g id="{p}-legR"><rect x="8" y="-150" width="28" height="140" rx="12" fill="{skin}" {S}/><rect x="7" y="-86" width="30" height="76" rx="10" fill="{socks}" {S4}/>'
                f'<ellipse cx="24" cy="-6" rx="28" ry="12" fill="{INK}"/></g>')
        torso = (f'<path d="M -52 -200 L 52 -200 L 48 -138 L -48 -138 Z" fill="{shorts}" {S}/>'
                 f'<path d="M -64 -196 C -68 -250 -62 -306 -44 -334 L 44 -334 C 62 -306 68 -250 64 -196 Z" fill="{shirt}" {S}/>'
                 f'<path d="M -22 -334 L 0 -314 L 22 -334" fill="none" stroke="{trim}" stroke-width="8" stroke-linecap="round"/>')
        if d["num"]:
            torso += f'<text data-layout-ignore x="0" y="-232"{' transform="scale(-1,1)"' if flip else ''} text-anchor="middle" font-family="Archivo Black" font-size="64" fill="{trim}" stroke="{INK}" stroke-width="3" paint-order="stroke">{d["num"]}</text>'
        if kit == "ref":
            torso += f'<path d="M -10 -330 L -10 -290" stroke="{INK}" stroke-width="4"/><circle cx="-10" cy="-284" r="8" fill="#B8B8B8" {S4}/>'
        sleeve = shirt
    band = (f'<rect x="-104" y="-292" width="34" height="20" rx="4" fill="{WHITE}" transform="rotate(-24 -88 -282)" {S4}/>'
            f'<text data-layout-ignore x="-88" y="-276" text-anchor="middle" font-family="Archivo Black" font-size="16" fill="{INK}" transform="rotate(-24 -88 -282)">C</text>') if d.get("captain") else ""
    armL = _g(f'<path d="M -48 -312 C -86 -270 -94 -220 -88 -172" fill="none" stroke="{INK}" stroke-width="32" stroke-linecap="round"/>'
              f'<path d="M -48 -312 C -86 -270 -94 -220 -88 -172" fill="none" stroke="{sleeve}" stroke-width="20" stroke-linecap="round"/>'
              f'<path d="M -82 -236 C -86 -210 -90 -190 -88 -172" fill="none" stroke="{skin}" stroke-width="18" stroke-linecap="round"/>' * (kit in ("mu", "cov", "ref"))
              + f'<circle cx="-88" cy="-166" r="16" fill="{skin}" {S4}/>' + band, id=f"{p}-armL")
    armR = _g(f'<path d="M 48 -312 C 86 -270 94 -220 88 -172" fill="none" stroke="{INK}" stroke-width="32" stroke-linecap="round"/>'
              f'<path d="M 48 -312 C 86 -270 94 -220 88 -172" fill="none" stroke="{sleeve}" stroke-width="20" stroke-linecap="round"/>'
              f'<path d="M 82 -236 C 86 -210 90 -190 88 -172" fill="none" stroke="{skin}" stroke-width="18" stroke-linecap="round"/>' * (kit in ("mu", "cov", "ref"))
              + f'<circle cx="88" cy="-166" r="16" fill="{skin}" {S4}/>', id=f"{p}-armR")
    return legs, armL, torso, armR


def person(p, who, x, y, s=1.0, mouth="smile", flip=False):
    d = PEOPLE[who]
    legs, armL, torso, armR = body(p, d, flip)
    head = _g(face(p, d, mouth), id=f"{p}-head")
    inner = _g(_g(legs + armL + torso + armR + head, id=f"{p}-fig"), id=f"{p}-bob")
    sx = -s if flip else s
    return f'<g id="{p}"><g transform="translate({x},{y}) scale({sx},{s})">{inner}</g></g>'


def bust(p, who, x, y, s=1.0, mouth="smile"):
    """Head and shoulders only (for bus windows)."""
    d = PEOPLE[who]
    shirt = {"mu": MU_RED, "cov": COV_BLUE, "ref": "#F2C230", "coat": "#1E2433", "fan": "#2E3A4A", "fan2": "#5A3E2E"}[d["kit"]]
    sh = f'<path d="M -90 -250 C -90 -310 -60 -336 -40 -340 L 40 -340 C 60 -336 90 -310 90 -250 Z" fill="{shirt}" {S}/>'
    head = _g(face(p, d, mouth), id=f"{p}-head")
    return f'<g id="{p}"><g transform="translate({x},{y}) scale({s})"><g id="{p}-bob">{sh}{head}</g></g></g>'
