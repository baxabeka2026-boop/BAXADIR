"""SVG art helpers for the Pickles short. Every function returns an SVG fragment string.
Coordinates are local: characters stand on (0, 0) and grow upward (negative y)."""
import random

INK = "#1F1A17"
PAPER = "#F1E4C8"
NAVY = "#1D2D50"
GRASS = "#5E8C3A"
GRASS_D = "#4A7330"
BRICK = "#A9553B"
GOLD = "#E3B23C"
GOLD_D = "#B8862B"
LAPIS = "#2F4FA2"
RED = "#C8102E"
SKIN = "#F2C9A0"
WHITE = "#FBF7EE"
DOG = "#221F1D"

S = f'stroke="{INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"'
S4 = f'stroke="{INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"'


def g(inner, id=None, tf=None, cls=None, extra=""):
    a = ""
    if id:
        a += f' id="{id}"'
    if cls:
        a += f' class="{cls}"'
    if tf:
        a += f' transform="{tf}"'
    return f"<g{a} {extra}>{inner}</g>"


# ---------------------------------------------------------------- dog, side view (faces right)
def dog_side(p, x, y, s=1.0, flip=False, tongue=False):
    sx = -s if flip else s
    tail = g(f'<path d="M -118 -150 C -160 -170 -190 -210 -185 -250 C -165 -225 -140 -200 -105 -175 Z" fill="{DOG}" {S}/>'
             f'<path d="M -185 -250 C -180 -236 -172 -226 -162 -220" fill="none" stroke="{WHITE}" stroke-width="10" stroke-linecap="round"/>',
             id=f"{p}-tail")
    legs_back = (f'<rect x="-100" y="-110" width="34" height="108" rx="16" fill="{DOG}" {S}/>'
                 f'<rect x="-58" y="-105" width="34" height="103" rx="16" fill="{DOG}" {S}/>'
                 f'<ellipse cx="-80" cy="-4" rx="24" ry="10" fill="{WHITE}" {S4}/>'
                 f'<ellipse cx="-38" cy="-4" rx="24" ry="10" fill="{WHITE}" {S4}/>')
    legs_front = (f'<g id="{p}-legf1"><rect x="40" y="-110" width="32" height="108" rx="15" fill="{WHITE}" {S}/></g>'
                  f'<g id="{p}-legf2"><rect x="78" y="-110" width="32" height="108" rx="15" fill="{WHITE}" {S}/></g>')
    body = (f'<ellipse cx="-10" cy="-140" rx="135" ry="66" fill="{DOG}" {S}/>'
            f'<path d="M 40 -190 C 110 -180 130 -110 90 -82 C 60 -76 40 -100 30 -130 Z" fill="{WHITE}"/>'
            f'<path d="M -60 -88 C -20 -78 20 -78 50 -86" fill="none" stroke="{WHITE}" stroke-width="12" stroke-linecap="round"/>')
    tg = (f'<path id="{p}-tongue" d="M 112 18 C 112 52 140 58 146 30 L 140 14 Z" fill="#E77C8A" {S4}/>' if tongue else "")
    head = g(
        f'<path d="M -55 -40 C -95 -30 -100 40 -70 62 C -50 30 -40 0 -30 -30 Z" fill="{DOG}" {S}/>'  # back ear
        f'<ellipse cx="0" cy="0" rx="74" ry="60" fill="{DOG}" {S}/>'
        f'<path d="M -6 -58 C 6 -60 16 -56 22 -50 L 40 -6 C 70 -8 112 -6 120 14 C 124 36 92 46 50 42 C 20 40 4 30 2 10 Z" fill="{WHITE}" {S4}/>'
        f'<ellipse cx="118" cy="6" rx="15" ry="12" fill="{INK}"/><ellipse cx="114" cy="2" rx="5" ry="3" fill="{WHITE}"/>'
        f'<path d="M 70 32 C 86 40 100 38 110 30" fill="none" {S4}/>'
        + tg +
        f'<g id="{p}-eye"><ellipse cx="34" cy="-18" rx="14" ry="15" fill="{WHITE}" {S4}/><circle cx="38" cy="-17" r="8" fill="{INK}"/><circle cx="41" cy="-20" r="3" fill="{WHITE}"/></g>'
        f'<g id="{p}-ear"><path d="M -20 -48 C -40 -86 -82 -70 -78 -30 C -72 0 -56 22 -44 30 C -40 0 -30 -24 -10 -42 Z" fill="{DOG}" {S}/></g>',
        tf="translate(118,-200)")
    head = g(g(head, id=f"{p}-headbob"), id=f"{p}-head")
    inner = tail + legs_back + body + legs_front + head
    return g(g(inner, id=f"{p}-dogbody"), id=p, tf=f"translate({x},{y}) scale({sx},{s})")


# ---------------------------------------------------------------- dog, front face (sketch scene)
def dog_face(p):
    sh = f'pathLength="1" class="{p}-ln"'
    return (
        f'<g id="{p}-earL"><path {sh} d="M -200 -140 C -330 -150 -350 60 -280 130 C -235 60 -205 -20 -150 -150 Z" fill="{DOG}" {S}/></g>'
        f'<g id="{p}-earR"><path {sh} d="M 200 -140 C 330 -150 350 60 280 130 C 235 60 205 -20 150 -150 Z" fill="{DOG}" {S}/></g>'
        f'<path {sh} d="M 0 -215 C 150 -215 235 -120 235 10 C 235 150 140 215 0 215 C -140 215 -235 150 -235 10 C -235 -120 -150 -215 0 -215 Z" fill="{DOG}" {S}/>'
        f'<path {sh} d="M -24 -205 C -8 -212 8 -212 24 -205 L 52 20 C 150 60 165 175 0 200 C -165 175 -150 60 -52 20 Z" fill="{WHITE}" {S}/>'
        f'<g id="{p}-eyes">'
        f'<g id="{p}-eyeL"><ellipse {sh} cx="-100" cy="-40" rx="36" ry="40" fill="{WHITE}" {S}/><circle cx="-94" cy="-36" r="21" fill="{INK}" class="{p}-fill"/><circle cx="-86" cy="-46" r="7" fill="{WHITE}" class="{p}-fill"/></g>'
        f'<g id="{p}-eyeR"><ellipse {sh} cx="100" cy="-40" rx="36" ry="40" fill="{WHITE}" {S}/><circle cx="106" cy="-36" r="21" fill="{INK}" class="{p}-fill"/><circle cx="114" cy="-46" r="7" fill="{WHITE}" class="{p}-fill"/></g>'
        f'</g>'
        f'<path {sh} d="M -70 128 Q -30 170 0 122 Q 30 170 70 128" fill="none" {S}/>'
        f'<path {sh} id="{p}-tongue" d="M -26 150 C -30 200 30 200 26 150 Z" fill="#E77C8A" {S4}/>'
        f'<g id="{p}-nose"><ellipse {sh} cx="0" cy="72" rx="52" ry="36" fill="{INK}" {S}/><ellipse cx="-14" cy="60" rx="15" ry="8" fill="{WHITE}" class="{p}-fill"/></g>'
    )


# ---------------------------------------------------------------- trophy
def trophy(p, x, y, s=1.0):
    inner = (
        f'<path d="M -112 0 L 112 0 L 86 -92 L -86 -92 Z" fill="{LAPIS}" {S}/>'
        f'<path d="M -70 -20 L 70 -20" stroke="#4E6FC4" stroke-width="8" stroke-linecap="round"/>'
        f'<rect x="-92" y="-108" width="184" height="18" rx="6" fill="{GOLD}" {S4}/>'
        f'<path d="M -20 -232 C -70 -270 -120 -320 -138 -350 C -96 -330 -60 -300 -34 -270 C -60 -250 -60 -220 -40 -196 Z" fill="{GOLD}" {S}/>'
        f'<path d="M 20 -232 C 70 -270 120 -320 138 -350 C 96 -330 60 -300 34 -270 C 60 -250 60 -220 40 -196 Z" fill="{GOLD}" {S}/>'
        f'<path d="M -62 -108 L 62 -108 L 30 -262 L -30 -262 Z" fill="{GOLD}" {S}/>'
        f'<path d="M 18 -116 L 6 -250" stroke="{GOLD_D}" stroke-width="10" stroke-linecap="round"/>'
        f'<path d="M -24 -250 L -58 -340 M 24 -250 L 58 -340" stroke="{INK}" stroke-width="22" stroke-linecap="round"/>'
        f'<path d="M -24 -250 L -58 -340 M 24 -250 L 58 -340" stroke="{GOLD}" stroke-width="11" stroke-linecap="round"/>'
        f'<circle cx="0" cy="-286" r="24" fill="{GOLD}" {S}/>'
        f'<path d="M -100 -430 L 100 -430 L 66 -344 L -66 -344 Z" fill="{GOLD}" {S}/>'
        f'<path d="M -86 -414 L 86 -414" stroke="{GOLD_D}" stroke-width="8" stroke-linecap="round"/>'
        f'<path d="M -40 -400 L -30 -360 M -40 -200 L -28 -140" stroke="{WHITE}" stroke-width="8" stroke-linecap="round" opacity="0.8"/>'
    )
    return g(inner, id=p, tf=f"translate({x},{y}) scale({s})")


def trophy_xray(p, x, y, s=1.0):
    c = 'stroke="#8FE3F0" stroke-width="5" fill="none" stroke-linejoin="round"'
    inner = (
        f'<path d="M -112 0 L 112 0 L 86 -92 L -86 -92 Z" {c}/>'
        f'<path d="M -20 -232 C -70 -270 -120 -320 -138 -350 C -96 -330 -60 -300 -34 -270 C -60 -250 -60 -220 -40 -196 Z" {c}/>'
        f'<path d="M 20 -232 C 70 -270 120 -320 138 -350 C 96 -330 60 -300 34 -270 C 60 -250 60 -220 40 -196 Z" {c}/>'
        f'<path d="M -62 -108 L 62 -108 L 30 -262 L -30 -262 Z" {c}/>'
        f'<path d="M -24 -250 L -58 -340 M 24 -250 L 58 -340" {c}/>'
        f'<circle cx="0" cy="-286" r="24" {c}/>'
        f'<path d="M -100 -430 L 100 -430 L 66 -344 L -66 -344 Z" {c}/>'
    )
    return g(g(inner, tf=f"translate({x},{y}) scale({s})"), id=p)


# ---------------------------------------------------------------- people (bean heads)
def person(p, x, y, s=1.0, kind="david", flip=False, mouth="smile"):
    coat = {"david": "#7A5236", "police": NAVY, "player": RED, "chef": WHITE, "guest": "#3B3A4A"}[kind]
    trous = {"player": WHITE, "chef": "#3B3A3F"}.get(kind, "#34333A")
    sx = -s if flip else s
    legs = (f'<g id="{p}-legL"><rect x="-34" y="-160" width="28" height="150" rx="12" fill="{trous}" {S}/>'
            f'<ellipse cx="-24" cy="-6" rx="26" ry="12" fill="{INK}"/></g>'
            f'<g id="{p}-legR"><rect x="6" y="-160" width="28" height="150" rx="12" fill="{trous}" {S}/>'
            f'<ellipse cx="24" cy="-6" rx="26" ry="12" fill="{INK}"/></g>')
    if kind == "player":
        legs = (f'<g id="{p}-legL"><rect x="-34" y="-150" width="28" height="140" rx="12" fill="{SKIN}" {S}/><rect x="-34" y="-80" width="28" height="70" rx="10" fill="{RED}" {S4}/>'
                f'<ellipse cx="-24" cy="-6" rx="26" ry="12" fill="{INK}"/></g>'
                f'<g id="{p}-legR"><rect x="6" y="-150" width="28" height="140" rx="12" fill="{SKIN}" {S}/><rect x="6" y="-80" width="28" height="70" rx="10" fill="{RED}" {S4}/>'
                f'<ellipse cx="24" cy="-6" rx="26" ry="12" fill="{INK}"/></g>'
                f'<path d="M -48 -190 L 48 -190 L 44 -130 L -44 -130 Z" fill="{WHITE}" {S}/>')
    body = f'<path d="M -62 -150 C -66 -230 -58 -300 -40 -330 L 40 -330 C 58 -300 66 -230 62 -150 Z" fill="{coat}" {S}/>'
    if kind == "police":
        body += f'<path d="M 0 -325 L 0 -160" stroke="#C9B26A" stroke-width="5" stroke-dasharray="2 22" stroke-linecap="round"/>'
    if kind == "chef":
        body += f'<path d="M -20 -300 L -20 -170 M 20 -300 L 20 -170" stroke="#D8CFC0" stroke-width="5"/>'
    if kind == "david":
        body += f'<path d="M 0 -330 L 0 -160" stroke="#5C3C26" stroke-width="5"/><path d="M -38 -330 L 0 -290 L 38 -330" fill="#E9DFC9" {S4}/>'
    armL = g(f'<path d="M -46 -310 C -84 -270 -92 -220 -86 -170" fill="none" stroke="{INK}" stroke-width="30" stroke-linecap="round"/>'
             f'<path d="M -46 -310 C -84 -270 -92 -220 -86 -170" fill="none" stroke="{coat}" stroke-width="18" stroke-linecap="round"/>'
             f'<circle cx="-86" cy="-164" r="15" fill="{SKIN}" {S4}/>', id=f"{p}-armL")
    armR = g(f'<path d="M 46 -310 C 84 -270 92 -220 86 -170" fill="none" stroke="{INK}" stroke-width="30" stroke-linecap="round"/>'
             f'<path d="M 46 -310 C 84 -270 92 -220 86 -170" fill="none" stroke="{coat}" stroke-width="18" stroke-linecap="round"/>'
             f'<circle cx="86" cy="-164" r="15" fill="{SKIN}" {S4}/>', id=f"{p}-armR")
    m = {"smile": f'<path d="M -18 -382 Q 2 -364 22 -384" fill="none" {S4}/>',
         "o": f'<ellipse cx="4" cy="-378" rx="12" ry="15" fill="{INK}"/>',
         "flat": f'<path d="M -14 -378 L 20 -378" fill="none" {S4}/>'}[mouth]
    head = (f'<path d="M 0 -496 C 46 -496 60 -456 60 -420 C 60 -376 40 -350 0 -350 C -40 -350 -60 -376 -60 -420 C -60 -456 -46 -496 0 -496 Z" fill="{SKIN}" {S}/>'
            f'<g id="{p}-eyes"><ellipse cx="-16" cy="-424" rx="6" ry="9" fill="{INK}"/><ellipse cx="24" cy="-424" rx="6" ry="9" fill="{INK}"/></g>'
            f'<path d="M 6 -412 Q 14 -398 4 -394" fill="none" {S4}/>' + f'<g id="{p}-mouth">{m}</g>')
    hat = ""
    if kind == "david":
        hat = f'<path d="M -62 -446 C -60 -500 50 -510 62 -456 L 96 -446 C 80 -434 0 -434 -62 -446 Z" fill="#6B5A44" {S}/>'
    elif kind == "police":
        hat = (f'<path d="M -50 -452 C -56 -540 -30 -590 0 -592 C 30 -590 56 -540 50 -452 Z" fill="{NAVY}" {S}/>'
               f'<path d="M -66 -450 L 66 -450" stroke="{INK}" stroke-width="14" stroke-linecap="round"/>'
               f'<circle cx="0" cy="-500" r="13" fill="#C9B26A" {S4}/><circle cx="0" cy="-596" r="9" fill="{NAVY}" {S4}/>')
    elif kind == "chef":
        hat = f'<path d="M -46 -470 C -90 -500 -60 -560 -20 -540 C -10 -590 50 -580 44 -540 C 90 -550 90 -490 46 -470 Z" fill="{WHITE}" {S}/>'
    elif kind == "player":
        hat = f'<path d="M -58 -440 C -56 -500 56 -500 58 -440 C 30 -470 -30 -470 -58 -440 Z" fill="#5A3A22" {S4}/>'
    inner = legs + armL + body + armR + g(head + hat, id=f"{p}-head")
    return g(g(inner, id=f"{p}-fig"), id=p, tf=f"translate({x},{y}) scale({sx},{s})")


# ---------------------------------------------------------------- props
def magnifier(p, x, y, s=1.0, rot=-30):
    return '<g id="%s">' % p + g(f'<path d="M 0 0 L 0 120" stroke="{INK}" stroke-width="22" stroke-linecap="round"/>'
             f'<path d="M 0 0 L 0 120" stroke="#7A5236" stroke-width="12" stroke-linecap="round"/>'
             f'<circle cx="0" cy="-50" r="52" fill="#DDEBF0" fill-opacity="0.75" {S}/><path d="M -24 -72 Q -8 -88 12 -84" stroke="{WHITE}" stroke-width="8" fill="none" stroke-linecap="round"/>',
             tf=f"translate({x},{y}) rotate({rot}) scale({s})") + "</g>"


def hedge(p, x, y, w, h, seed=1, color=GRASS):
    r = random.Random(seed)
    d = f"M 0 0 L 0 {-h*0.6:.0f} "
    n = max(4, int(w / 70))
    for i in range(n):
        x0 = w * i / n
        x1 = w * (i + 1) / n
        top = -h + r.uniform(-14, 14)
        d += f"C {x0+10:.0f} {top-30:.0f} {x1-10:.0f} {top-30:.0f} {x1:.0f} {-h*0.8 + r.uniform(-10,10):.0f} "
    d += f"L {w} 0 Z"
    leaves = "".join(
        f'<path d="M {r.uniform(20,w-20):.0f} {r.uniform(-h*0.9,-20):.0f} q 10 -14 22 0" fill="none" stroke="{GRASS_D}" stroke-width="5" stroke-linecap="round"/>'
        for _ in range(int(w / 25)))
    return g(f'<path d="{d}" fill="{color}" {S}/>' + leaves, id=p, tf=f"translate({x},{y})")


def house(x, y, w, h, roof="#5B4A44", door="#2F4FA2", seed=0):
    r = random.Random(seed)
    bricks = "".join(
        f'<path d="M {r.uniform(10,w-40):.0f} {r.uniform(-h+20,-20):.0f} h 26" stroke="#8E4630" stroke-width="5" stroke-linecap="round"/>'
        for _ in range(int(w * h / 3500)))
    win = lambda wx, wy: (f'<rect x="{wx}" y="{wy}" width="70" height="90" fill="#F3D27A" {S4}/>'
                          f'<path d="M {wx+35} {wy} v 90 M {wx} {wy+45} h 70" stroke="{INK}" stroke-width="4"/>')
    return (f'<g transform="translate({x},{y})">'
            f'<rect x="0" y="{-h}" width="{w}" height="{h}" fill="{BRICK}" {S}/>' + bricks +
            f'<path d="M -14 {-h} L {w/2} {-h-90} L {w+14} {-h} Z" fill="{roof}" {S}/>'
            f'<rect x="{w-60}" y="{-h-120}" width="34" height="70" fill="{BRICK}" {S4}/>'
            + win(30, -h + 50) + win(w - 100, -h + 50) +
            f'<rect x="{w/2-36}" y="-150" width="72" height="150" rx="6" fill="{door}" {S}/>'
            f'<circle cx="{w/2+20}" cy="-74" r="6" fill="{GOLD}"/>'
            f'</g>')


def parcel(p, x, y, s=1.0):
    lines = "".join(f'<path d="M {-120+i*8} {-130+i*28} h {150-i*10}" stroke="#9A9284" stroke-width="5" stroke-linecap="round"/>' for i in range(4))
    return g(
        f'<path d="M -150 0 C -160 -60 -150 -120 -120 -160 C -40 -176 60 -176 130 -150 C 160 -100 160 -40 150 0 Z" fill="#E8E1D1" {S}/>'
        + lines +
        f'<text x="-118" y="-60" font-family="Archivo Black" font-size="30" fill="#5E574C">NEWS</text>'
        f'<path d="M -8 -170 C -2 -110 4 -50 0 4 M -152 -80 C -60 -90 60 -92 154 -78" stroke="#A47A3C" stroke-width="7" fill="none" stroke-linecap="round"/>'
        f'<path d="M 0 -170 C -30 -210 -60 -200 -40 -176 M 0 -170 C 30 -212 62 -198 38 -174" stroke="#A47A3C" stroke-width="7" fill="none" stroke-linecap="round"/>',
        id=p, tf=f"translate({x},{y}) scale({s})")


def plate(x, y, s=1.0, dirty=True, id=None):
    mess = (f'<ellipse cx="-18" cy="-4" rx="26" ry="9" fill="#B4673A"/><ellipse cx="22" cy="2" rx="16" ry="6" fill="#6E8F3A"/><circle cx="4" cy="-8" r="8" fill="#D9A441"/>'
            if dirty else f'<path d="M -40 -6 Q -20 -16 4 -12" stroke="{WHITE}" stroke-width="6" fill="none" stroke-linecap="round"/>')
    a = f' id="{id}"' if id else ""
    return (f'<g{a} transform="translate({x},{y}) scale({s})"><ellipse cx="0" cy="0" rx="78" ry="26" fill="{WHITE}" {S}/>'
            f'<ellipse cx="0" cy="-2" rx="52" ry="16" fill="#EDE6D6" stroke="#CFC6B4" stroke-width="3"/>{mess}</g>')


def confetti(p, n, w, h, seed):
    r = random.Random(seed)
    cols = [RED, WHITE, NAVY, GOLD]
    out = []
    for i in range(n):
        x = r.uniform(0, w); y = r.uniform(-h, 0)
        c = cols[i % 4]; rot = r.uniform(0, 180)
        out.append(f'<rect class="{p}-cf" x="{x:.0f}" y="{y:.0f}" width="18" height="30" rx="3" fill="{c}" stroke="{INK}" stroke-width="3" transform="rotate({rot:.0f} {x:.0f} {y:.0f})"/>')
    return "".join(out)


def boil_filter(p, scale=3, freq=0.03):
    return (f'<filter id="{p}-boil" x="-5%" y="-5%" width="110%" height="110%">'
            f'<feTurbulence id="{p}-turb" type="fractalNoise" baseFrequency="{freq}" numOctaves="1" seed="1"/>'
            f'<feDisplacementMap in="SourceGraphic" scale="{scale}" xChannelSelector="R" yChannelSelector="G"/></filter>')


def boil_js(p, dur):
    return (f'for (let i = 0; i < {int(dur*12)}; i++) {{ tl.set("#{p}-turb", {{ attr: {{ seed: (i * 7) % 11 + 1 }} }}, i / 12); }}')
