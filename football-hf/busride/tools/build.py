"""Generates index.html and compositions/*.html for 'The longest bus ride in football'.
Run from the project root: python3 tools/build.py"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from chars import person, bust, INK, WHITE, MU_RED, COV_BLUE, S, S4  # noqa

W, H = 1080, 1920
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOTAL = 60

SCENES = [("hook", 0, 11), ("inbus", 11, 5), ("wait", 16, 8), ("escort", 24, 4), ("goals", 28, 12),
          ("holo", 40, 8), ("sorry", 48, 8), ("endcard", 56, 4)]

CAPS = [
    (0.2, 1.5, "Saturday, 3 pm."), (1.5, 2.7, "Man United"), (2.7, 3.8, "vs Coventry."), (3.9, 4.9, "One problem:"), (4.9, 6.0, "the bus."),
    (6.2, 7.2, "Fans blocked"), (7.2, 8.0, "the gates"), (8.0, 10.8, "for two hours."),
    (11.2, 12.2, "Inside,"), (12.2, 13.3, "the players waited."), (13.4, 14.4, "And waited."), (14.5, 15.8, "And waited."),
    (16.3, 17.4, "At the stadium,"), (17.4, 18.6, "the referee waited."), (18.8, 19.9, "Coventry waited."),
    (20.0, 21.0, "Kick-off:"), (21.0, 22.2, "over 90 minutes"), (22.2, 23.7, "late."),
    (24.2, 25.6, "Police cleared"), (25.6, 27.7, "the road."),
    (28.2, 29.3, "Then, finally..."), (29.6, 30.6, "8th minute:"), (30.6, 31.2, "Cunha!"), (31.2, 32.2, "10th minute:"), (32.2, 33.4, "Cunha again!"),
    (33.5, 34.4, "30th minute:"), (34.4, 35.7, "Bruno!"), (35.8, 36.8, "A Coventry"), (36.8, 37.9, "penalty."), (38.0, 38.9, "3-1."), (38.9, 39.9, "First win."),
    (40.3, 41.3, "You see,"), (41.3, 42.5, "fans weren't angry"), (42.5, 43.6, "at the players."), (43.8, 45.0, "The protest"), (45.0, 46.0, "was against"), (46.0, 47.8, "the owners."),
    (48.3, 49.4, "And Bruno?"), (49.4, 50.6, "He said sorry"), (50.6, 52.0, "to Coventry"), (52.1, 53.6, "for the wait."), (53.8, 55.8, "Captain."),
]

SFX = [
    ("sfx-pop1", "pop", 0.2, 0.5), ("sfx-impactbus", "impact-bass-1", 4.9, 0.55), ("sfx-whoosh1", "whoosh", 5.95, 0.5),
    ("sfx-tick1", "click-soft", 8.0, 0.6), ("sfx-tick2", "click-soft", 9.0, 0.6), ("sfx-tick3", "click-soft", 10.0, 0.6),
    ("sfx-whoosh2", "whoosh-short", 10.95, 0.55), ("sfx-pop2", "pop", 13.4, 0.45), ("sfx-pop3", "pop", 14.5, 0.45),
    ("sfx-whoosh3", "whoosh", 15.95, 0.5), ("sfx-glitch", "glitch-1", 21.0, 0.35), ("sfx-whoosh4", "whoosh", 23.95, 0.5),
    ("sfx-riser", "riser", 19.57, 0.4), ("sfx-whoosh5", "whoosh-short", 27.95, 0.55),
    ("sfx-goal1", "impact-bass-1", 29.6, 0.85), ("sfx-goal2", "impact-bass-1", 31.2, 0.85), ("sfx-goal3", "impact-bass-1", 34.4, 0.85),
    ("sfx-pop4", "pop", 36.8, 0.5), ("sfx-spark1", "sparkle", 38.9, 0.5), ("sfx-whoosh6", "whoosh", 39.95, 0.5),
    ("sfx-holo", "glitch-1", 40.3, 0.3), ("sfx-pop5", "pop", 46.0, 0.5), ("sfx-whoosh7", "whoosh", 47.95, 0.5),
    ("sfx-spark2", "sparkle", 51.0, 0.5), ("sfx-pop6", "pop", 53.8, 0.5), ("sfx-whoosh8", "whoosh", 55.95, 0.5), ("sfx-chime", "chime", 56.4, 0.5),
]
DUR = {"riser": 10.03, "sparkle": 1.8, "chime": 2.5, "impact-bass-1": 2.12, "glitch-1": 2.64, "pop": 0.72, "whoosh": 0.57,
       "whoosh-short": 0.57, "click-soft": 0.37}


def Z(cx, cy, s):
    return f"translate({cx*(1-s):.1f} {cy*(1-s):.1f}) scale({s})"


def R(a, cx, cy):
    return f"rotate({a} {cx} {cy})"


def A(sel, f, t, rest, at, imm=True):
    extra = "" if imm else ", immediateRender: false"
    return f'    tl.fromTo("{sel}", {{ attr: {{ transform: "{f}" }} }}, {{ attr: {{ transform: "{t}" }}, {rest}{extra} }}, {at});'


def scene_file(sid, svg, js, css="", over=""):
    return f"""<template>
  <style>
    #root {{ position: absolute; inset: 0; overflow: hidden; }}
    #root svg.stage {{ position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }}
    {css}
  </style>
  <div id="root" data-composition-id="{sid}" data-width="{W}" data-height="{H}" data-layout-allow-overflow>
    <svg class="stage" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">
      <g id="{sid}-cam">{svg}</g>
    </svg>
    {over}
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
{js}
    window.__timelines["{sid}"] = tl;
  </script>
</template>
"""


def badge(id, x, y, text, fill=WHITE, color=INK, size=46, w=None):
    w = w or (len(text) * size * 0.62 + 60)
    return (f'<g id="{id}"><rect x="{x - w/2:.0f}" y="{y}" width="{w:.0f}" height="{size + 34}" rx="18" fill="{fill}" {S}/>'
            f'<text x="{x}" y="{y + size + 8}" text-anchor="middle" font-family="Archivo Black" font-size="{size}" fill="{color}">{text}</text></g>')


def clock(id, cx, cy, r=86):
    ticks = "".join(f'<path d="M {cx} {cy - r + 10} v 14" stroke="{INK}" stroke-width="6" stroke-linecap="round" transform="rotate({i*30} {cx} {cy})"/>' for i in range(12))
    return (f'<g id="{id}"><circle cx="{cx}" cy="{cy}" r="{r}" fill="{WHITE}" {S}/>{ticks}'
            f'<path id="{id}-h" d="M {cx} {cy} L {cx} {cy - r*0.5}" stroke="{INK}" stroke-width="12" stroke-linecap="round"/>'
            f'<path id="{id}-m" d="M {cx} {cy} L {cx} {cy - r*0.78}" stroke="{MU_RED}" stroke-width="8" stroke-linecap="round"/>'
            f'<circle cx="{cx}" cy="{cy}" r="9" fill="{INK}"/></g>')


# ------------------------------------------------------------------ hook 0-11 (clock over 3D)
def s_hook():
    svg = clock("hk-clk", 540, 420) + badge("hk-ko", 540, 530, "KICK-OFF 15:00", size=40)
    js = "\n".join([
        '    tl.fromTo("#hk-clk", { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.35, ease: "back.out(1.8)" }, 0.1);',
        '    tl.fromTo("#hk-ko", { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.25, ease: "power3.out" }, 0.3);',
        A("#hk-clk-m", R(0, 540, 420), R(360 * 5, 540, 420), 'duration: 10.4, ease: "power1.in"', 0.4),
        A("#hk-clk-h", R(-60, 540, 420), R(90, 540, 420), 'duration: 10.4, ease: "power1.in"', 0.4),
        '    tl.fromTo("#hk-ko rect", { fill: "#FBF7EE" }, { fill: "#F2C230", duration: 0.1, repeat: 5, yoyo: true }, 8.0);',
    ])
    return scene_file("hook", svg, js)


# ------------------------------------------------------------------ inside the bus 11-16
def s_inbus():
    frame = (f'<path d="M -20 -20 H 1100 V 1940 H -20 Z M 70 300 C 70 250 110 220 160 220 H 920 C 970 220 1010 250 1010 300 V 760 H 70 Z" fill="#6E1410" fill-rule="evenodd" {S}/>'
             f'<rect x="530" y="220" width="20" height="540" fill="#4A0D0A" {S4}/>'
             f'<rect x="40" y="760" width="1000" height="90" rx="20" fill="#2A2A30" {S}/>'
             f'<path d="M 0 1100 C 200 1060 880 1060 1080 1100 V 1940 H 0 Z" fill="#3A1A18"/>')
    seats = "".join(f'<path d="M {x} 1180 C {x} 1080 {x+60} 1040 {x+130} 1040 C {x+200} 1040 {x+260} 1080 {x+260} 1180 V 1500 H {x} Z" fill="#8E1712" {S}/>' for x in (-40, 860))
    bruno = bust("ib-br", "bruno", 300, 1420, 1.15, mouth="flat")
    cunha = bust("ib-cu", "cunha", 780, 1420, 1.15, mouth="yawn")
    watch = (f'<g id="ib-arm"><path d="M 150 1500 C 170 1380 230 1300 300 1260" stroke="{INK}" stroke-width="44" fill="none" stroke-linecap="round"/>'
             f'<path d="M 150 1500 C 170 1380 230 1300 300 1260" stroke="{MU_RED}" stroke-width="30" fill="none" stroke-linecap="round"/>'
             f'<circle cx="306" cy="1256" r="22" fill="#E2AE86" {S4}/><rect x="262" y="1262" width="40" height="30" rx="6" fill="#C9C9C9" {S4}/></g>')
    zz = "".join(f'<text class="ib-z" x="{860 + i*34}" y="{1000 - i*50}" font-family="Archivo Black" font-size="{44 + i*10}" fill="{WHITE}" stroke="{INK}" stroke-width="5" paint-order="stroke">z</text>' for i in range(3))
    svg = frame + seats + bruno + watch + cunha + zz
    js = "\n".join([
        '    tl.fromTo("#ib-br-bob, #ib-cu-bob", { y: 0 }, { y: 6, duration: 0.5, repeat: 9, yoyo: true, ease: "sine.inOut" }, 0);',
        A("#ib-arm", R(30, 150, 1500), R(0, 150, 1500), 'duration: 0.4, ease: "back.out(1.6)"', 0.6),
        '    tl.fromTo("#ib-br-head", { y: 0 }, { y: 10, duration: 0.3, ease: "power2.out" }, 0.8);',
        A("#ib-arm", R(0, 150, 1500), R(4, 150, 1500), 'duration: 0.15, repeat: 7, yoyo: true, ease: "sine.inOut"', 1.4, False),
        '    tl.fromTo(".ib-z", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.3, stagger: 0.35 }, 1.2);',
        '    tl.fromTo("#ib-cu-head", { rotation: 0 }, { rotation: 12, duration: 0.8, transformOrigin: "50% 100%", ease: "sine.inOut" }, 2.4);',
        A("#inbus-cam", Z(540, 1000, 1.0), Z(540, 1000, 1.06), 'duration: 4.8, ease: "power1.inOut"', 0),
    ])
    return scene_file("inbus", svg, js)


# ------------------------------------------------------------------ stadium waiting 16-24
def s_wait():
    ref = person("wt-ref", "ref", 540, 1560, 1.05, mouth="flat")
    c1 = person("wt-c1", "cov1", 190, 1500, 0.8, mouth="flat")
    c2 = person("wt-c2", "cov2", 890, 1500, 0.8, mouth="flat", flip=True)
    board = (f'<g id="wt-board"><rect x="290" y="300" width="500" height="150" rx="20" fill="#1F1A17" {S}/>'
             f'<text id="wt-t1" x="540" y="410" text-anchor="middle" font-family="Archivo Black" font-size="96" fill="#F2C230">15:00</text>'
             f'<text id="wt-t2" x="540" y="410" text-anchor="middle" font-family="Archivo Black" font-size="96" fill="#F2C230">16:35</text></g>')
    zz = "".join(f'<text class="wt-z" x="{620 + i*36}" y="{940 - i*54}" font-family="Archivo Black" font-size="{46 + i*12}" fill="{WHITE}" stroke="{INK}" stroke-width="5" paint-order="stroke">z</text>' for i in range(3))
    svg = c1 + c2 + ref + board + zz
    js = "\n".join([
        '    tl.fromTo("#wt-board", { y: -300 }, { y: 0, duration: 0.45, ease: "back.out(1.4)" }, 0.2);',
        '    tl.fromTo("#wt-t2", { opacity: 0 }, { opacity: 0, duration: 0.01 }, 0);',
        '    [4.0, 4.3, 4.6, 4.9, 5.2].forEach((t, i) => tl.set("#wt-t1", { textContent: ["15:20", "15:40", "16:00", "16:20", "16:30"][i] }, t));',
        '    tl.set("#wt-t1", { opacity: 0 }, 5.5); tl.set("#wt-t2", { opacity: 1 }, 5.5);',
        '    tl.fromTo("#wt-board", { scale: 1 }, { scale: 1.12, duration: 0.15, yoyo: true, repeat: 1, transformOrigin: "50% 50%", immediateRender: false }, 5.5);',
        A("#wt-ref-armR", R(0, 48, -312), R(-110, 48, -312), 'duration: 0.3, ease: "back.out(2)"', 0.8),
        A("#wt-ref-armR", R(-110, 48, -312), R(0, 48, -312), 'duration: 0.3, ease: "power2.inOut"', 2.0, False),
        '    tl.fromTo("#wt-ref-fig", { y: 0, scaleY: 1 }, { y: 120, scaleY: 0.8, duration: 0.4, ease: "power2.inOut" }, 2.6);',
        '    tl.fromTo("#wt-ref-eyes", { scaleY: 1 }, { scaleY: 0.1, duration: 0.3, transformOrigin: "50% 50%" }, 3.0);',
        '    tl.fromTo(".wt-z", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.3, stagger: 0.3 }, 3.2);',
        A("#wt-c1-armL", R(0, -48, -312), R(160, -48, -312), 'duration: 0.5, repeat: 9, yoyo: true, ease: "sine.inOut"', 0.4),
        A("#wt-c1-armR", R(0, 48, -312), R(-160, 48, -312), 'duration: 0.5, repeat: 9, yoyo: true, ease: "sine.inOut"', 0.4),
        A("#wt-c2-fig", R(0, 0, 0), R(14, 0, 0), 'duration: 0.6, repeat: 7, yoyo: true, ease: "sine.inOut"', 0.5),
    ])
    return scene_file("wait", svg, js)


# ------------------------------------------------------------------ escort 24-28 (3D does the work)
def s_escort():
    svg = badge("es-go", 540, 380, "16:35  GO!", fill="#F2C230", size=56)
    js = '    tl.fromTo("#es-go", { scale: 0 }, { scale: 1, duration: 0.3, transformOrigin: "50% 50%", ease: "back.out(2)" }, 0.6);'
    return scene_file("escort", svg, js)


# ------------------------------------------------------------------ goals 28-40
def s_goals():
    cu = person("gl-cu", "cunha", 260, 1600, 1.0, mouth="grin")
    br = person("gl-br", "bruno", 820, 1600, 1.0, mouth="grin", flip=True)
    po = person("gl-po", "poch", 900, 1640, 0.95, mouth="flat", flip=True)
    ball = (f'<g id="gl-ball"><circle cx="0" cy="0" r="30" fill="{WHITE}" {S}/>'
            f'<path d="M -10 -12 L 10 -12 L 16 6 L 0 18 L -16 6 Z" fill="{INK}"/></g>')
    score = (f'<g id="gl-score"><rect x="250" y="300" width="580" height="130" rx="22" fill="{INK}" {S}/>'
             f'<rect x="262" y="312" width="150" height="106" rx="14" fill="{MU_RED}"/><text x="337" y="390" text-anchor="middle" font-family="Archivo Black" font-size="56" fill="{WHITE}">MUN</text>'
             f'<rect x="668" y="312" width="150" height="106" rx="14" fill="{COV_BLUE}"/><text x="743" y="390" text-anchor="middle" font-family="Archivo Black" font-size="56" fill="{INK}">COV</text>'
             f'<text id="gl-s" x="540" y="398" text-anchor="middle" font-family="Archivo Black" font-size="80" fill="{WHITE}">0-0</text></g>')
    svg = score + cu + br + po + ball
    shots = [(1.3, 1.6, "#gl-cu", 330, 1520), (2.9, 3.2, "#gl-cu", 330, 1520), (6.1, 6.4, "#gl-br", 750, 1520)]
    js = [
        '    tl.fromTo("#gl-score", { y: -300 }, { y: 0, duration: 0.4, ease: "back.out(1.4)" }, 0.1);',
        '    tl.fromTo("#gl-ball", { x: 330, y: 1520, scale: 1, opacity: 0 }, { opacity: 1, duration: 0.01 }, 0.9);',
        '    tl.fromTo("#gl-po", { opacity: 0 }, { opacity: 0, duration: 0.01 }, 0);',
    ]
    for kick, hit, who, bx, by in shots:
        leg = "#gl-cu-legR" if who == "#gl-cu" else "#gl-br-legR"
        js.append(f'    tl.set("#gl-ball", {{ x: {bx}, y: {by}, scale: 1, opacity: 1 }}, {kick - 0.3});')
        js.append(A(leg, R(0, 22, -150), R(-40, 22, -150), 'duration: 0.15, yoyo: true, repeat: 1, ease: "power2.out"', kick - 0.2, kick < 2))
        js.append(f'    tl.to("#gl-ball", {{ x: 540, y: 880, scale: 0.35, duration: {hit - kick:.2f}, ease: "power2.out" }}, {kick});')
        js.append(f'    tl.to("#gl-ball", {{ opacity: 0, duration: 0.1 }}, {hit + 0.1});')
        arms = f'{who}-armL, {who}-armR'
        js.append(f'    tl.fromTo("{who}-bob", {{ y: 0 }}, {{ y: -70, duration: 0.18, yoyo: true, repeat: 3, ease: "power2.out", immediateRender: false }}, {hit});')
    js += [
        A("#gl-cu-armL", R(0, -48, -312), R(150, -48, -312), 'duration: 0.25, ease: "back.out(2)"', 1.6),
        A("#gl-cu-armR", R(0, 48, -312), R(-150, 48, -312), 'duration: 0.25, ease: "back.out(2)"', 1.6),
        A("#gl-br-armL", R(0, -48, -312), R(150, -48, -312), 'duration: 0.25, ease: "back.out(2)"', 6.4),
        A("#gl-br-armR", R(0, 48, -312), R(-150, 48, -312), 'duration: 0.25, ease: "back.out(2)"', 6.4),
        '    tl.set("#gl-s", { textContent: "1-0" }, 1.6); tl.set("#gl-s", { textContent: "2-0" }, 3.2); tl.set("#gl-s", { textContent: "3-0" }, 6.4); tl.set("#gl-s", { textContent: "3-1" }, 8.8);',
        '    tl.fromTo("#gl-s", { scale: 1 }, { scale: 1.25, duration: 0.12, yoyo: true, repeat: 1, transformOrigin: "50% 50%", immediateRender: false }, 1.6);',
        '    tl.fromTo("#gl-s", { scale: 1 }, { scale: 1.25, duration: 0.12, yoyo: true, repeat: 1, transformOrigin: "50% 50%", immediateRender: false }, 3.2);',
        '    tl.fromTo("#gl-s", { scale: 1 }, { scale: 1.25, duration: 0.12, yoyo: true, repeat: 1, transformOrigin: "50% 50%", immediateRender: false }, 6.4);',
        '    tl.fromTo("#gl-cu-mouth", { opacity: 1 }, { opacity: 1, duration: 0.01 }, 0);',
        '    tl.to("#gl-cu, #gl-br", { opacity: 0, duration: 0.25 }, 10.6);',
        '    tl.to("#gl-po", { opacity: 1, duration: 0.25 }, 10.6);',
        '    tl.fromTo("#gl-po", { x: 0 }, { x: -360, duration: 0.01, immediateRender: false }, 10.6);',
        A("#gl-po-armR", R(0, 48, -312), R(-150, 48, -312), 'duration: 0.25, ease: "back.out(2.5)"', 10.9),
        '    tl.fromTo("#gl-po-bob", { y: 0 }, { y: -40, duration: 0.15, yoyo: true, repeat: 3, immediateRender: false }, 10.9);',
    ]
    return scene_file("goals", svg, "\n".join(js))


# ------------------------------------------------------------------ hologram 40-48
def s_holo():
    c = 'stroke="#8FE3F0" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"'
    room = (f'<rect x="170" y="290" width="740" height="560" rx="24" fill="#0F2240" fill-opacity="0.88" {S}/>'
            + "".join(f'<path d="M 170 {y} H 910" stroke="#1E3A62" stroke-width="3"/>' for y in range(320, 850, 36))
            + f'<path d="M 300 700 L 780 700 L 840 780 L 240 780 Z" {c}/>'
            + "".join(f'<path d="M {x} 700 V 600 Q {x} 570 {x+40} 570 Q {x+80} 570 {x+80} 600 V 700" {c}/>' for x in (330, 500, 670))
            + f'<rect x="420" y="420" width="240" height="80" rx="10" {c}/><text x="540" y="476" text-anchor="middle" font-family="Archivo Black" font-size="44" fill="#8FE3F0">OWNERS</text>'
            + f'<text x="200" y="340" font-family="Archivo Black" font-size="28" fill="#8FE3F0">HOLOGRAM</text>')
    holo = f'<g id="ho-panel">{room}</g>'
    fan = person("ho-fan", "fan1", 230, 1600, 0.85, mouth="flat")
    fan2 = person("ho-fan2", "fan2", 400, 1640, 0.7, mouth="flat")
    pl1 = person("ho-cu", "cunha", 690, 1620, 0.78, mouth="smile", flip=True)
    pl2 = person("ho-br", "bruno", 880, 1600, 0.85, mouth="smile", flip=True)
    arrow = (f'<g id="ho-arrow"><path d="M 300 1100 C 320 980 380 900 440 860" stroke="{INK}" stroke-width="26" fill="none" stroke-linecap="round"/>'
             f'<path d="M 300 1100 C 320 980 380 900 440 860" stroke="#E2463A" stroke-width="14" fill="none" stroke-linecap="round"/>'
             f'<path d="M 410 840 L 470 846 L 446 902 Z" fill="#E2463A" {S4}/></g>')
    check = (f'<g id="ho-ok"><circle cx="790" cy="1000" r="56" fill="#4CAF50" {S}/><path d="M 762 1000 L 784 1024 L 822 978" stroke="{WHITE}" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>')
    svg = holo + fan + fan2 + pl1 + pl2 + arrow + check
    js = "\n".join([
        '    tl.fromTo("#ho-panel", { opacity: 0, scaleY: 0.02, transformOrigin: "50% 50%" }, { opacity: 1, scaleY: 1, duration: 0.35, ease: "expo.out" }, 0.2);',
        '    [0.6, 0.66, 0.74].forEach((t, i) => tl.set("#ho-panel", { opacity: [0.5, 1, 0.7][i] }, t)); tl.set("#ho-panel", { opacity: 1 }, 0.8);',
        '    tl.fromTo("#ho-ok", { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.3, ease: "back.out(2.5)" }, 2.4);',
        '    tl.fromTo("#ho-arrow", { opacity: 0, x: -40, y: 40 }, { opacity: 1, x: 0, y: 0, duration: 0.35, ease: "power3.out" }, 5.9);',
        A("#ho-fan-armR", R(0, 48, -312), R(-140, 48, -312), 'duration: 0.3, ease: "back.out(2)"', 5.9),
        A("#ho-br-armR", R(0, 48, -312), R(-120, 48, -312), 'duration: 0.3, ease: "back.out(2)"', 2.4),
        '    tl.fromTo("#ho-fan2-bob", { y: 0 }, { y: -20, duration: 0.25, repeat: 7, yoyo: true, ease: "sine.inOut" }, 3.6);',
    ])
    return scene_file("holo", svg, js)


# ------------------------------------------------------------------ sorry 48-56
def s_sorry():
    br = person("so-br", "bruno", 0, 0, 1.0, mouth="smile")
    cov = person("so-cv", "cov1", 860, 1600, 0.95, mouth="o", flip=True)
    flowers = (f'<g id="so-fl"><path d="M 0 0 L -30 -120 M 0 0 L 0 -130 M 0 0 L 30 -118" stroke="#3F7A32" stroke-width="8" stroke-linecap="round"/>'
               + "".join(f'<circle cx="{x}" cy="{y}" r="24" fill="{c}" {S4}/><circle cx="{x}" cy="{y}" r="8" fill="#F2C230"/>' for x, y, c in ((-34, -132, "#E2463A"), (0, -148, "#F28AB2"), (34, -130, "#FBF7EE"), (-12, -110, "#F28AB2"), (18, -104, "#E2463A")))
               + f'<path d="M -34 -40 L 34 -40 L 12 30 L -12 30 Z" fill="#F3EFE2" {S4}/></g>')
    heart = f'<path id="so-heart" d="M 0 30 C -60 -10 -50 -70 0 -40 C 50 -70 60 -10 0 30 Z" fill="#E2463A" {S}/>'
    svg = (f'<g id="so-brmv">{br}<g transform="translate(110,-160) scale(1.6)">{flowers}</g></g>' + cov + f'<g id="so-hmv">{heart}</g>')
    js = "\n".join([
        '    tl.fromTo("#so-brmv", { x: -200, y: 1600 }, { x: 330, duration: 1.6, ease: "power2.out" }, 0.1);',
        '    tl.fromTo("#so-br-legL", { rotation: -14 }, { rotation: 14, duration: 0.2, repeat: 7, yoyo: true, transformOrigin: "50% 0%", ease: "sine.inOut" }, 0.1);',
        '    tl.fromTo("#so-br-legR", { rotation: 14 }, { rotation: -14, duration: 0.2, repeat: 7, yoyo: true, transformOrigin: "50% 0%", ease: "sine.inOut" }, 0.1);',
        A("#so-br-armR", R(0, 48, -312), R(-70, 48, -312), 'duration: 0.3, ease: "back.out(2)"', 1.8),
        '    tl.fromTo("#so-br-head", { rotation: 0 }, { rotation: 10, duration: 0.3, transformOrigin: "50% 100%", ease: "power2.out" }, 2.0);',
        '    tl.fromTo("#so-cv-mouth", { opacity: 1 }, { opacity: 1, duration: 0.01 }, 0);',
        '    tl.fromTo("#so-hmv", { x: 620, y: 900, scale: 0, transformOrigin: "50% 50%" }, { scale: 1.2, y: 840, duration: 0.4, ease: "back.out(2.5)" }, 3.0);',
        A("#so-cv-armL", R(0, -48, -312), R(110, -48, -312), 'duration: 0.3, ease: "back.out(2)"', 3.0),
    ])
    return scene_file("sorry", svg, js)


# ------------------------------------------------------------------ end card 56-60
def s_end():
    over = ('<div id="en-title"><div class="l1">THE LONGEST</div><div class="l2">BUS RIDE</div><div class="l3">IN FOOTBALL</div>'
            '<div class="sub">Man Utd 3-1 Coventry · 5 Dec 2026</div></div>')
    css = """
    #en-title { position: absolute; left: 90px; right: 90px; top: 340px; text-align: center; font-family: 'Archivo Black'; color: #FFFFFF;
      -webkit-text-stroke: 12px #1F1A17; paint-order: stroke fill; line-height: 1.0; }
    #en-title .l1, #en-title .l3 { font-size: 92px; }
    #en-title .l2 { font-size: 150px; color: #F2C230; }
    #en-title .sub { margin-top: 26px; font-size: 40px; -webkit-text-stroke: 8px #1F1A17; }
    """
    js = "\n".join([
        '    tl.fromTo("#en-title .l1", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.2 }, 0.2);',
        '    tl.fromTo("#en-title .l2", { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: "back.out(2)" }, 0.4);',
        '    tl.fromTo("#en-title .l3", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.2 }, 0.65);',
        '    tl.fromTo("#en-title .sub", { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0.95);',
    ])
    return scene_file("endcard", "", js, css, over)


def world():
    js = open(os.path.join(ROOT, "tools", "world.js")).read()
    return f"""<template>
  <style>
    #root {{ position: absolute; inset: 0; background: #BFD2E2; }}
    #root canvas {{ position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }}
  </style>
  <div id="root" data-composition-id="world" data-width="{W}" data-height="{H}">
    <canvas id="world-canvas" width="{W}" height="{H}"></canvas>
  </div>
  <script>
{js}
    const tl = gsap.timeline({{ paused: true }});
    tl.to({{}}, {{ duration: {TOTAL} }});
    window.__timelines["world"] = tl;
  </script>
</template>
"""


def captions():
    items, js = [], []
    for i, (a, b, txt) in enumerate(CAPS):
        cid = f"cap{i+1:02d}"
        items.append(f'    <div id="{cid}" class="clip cap" data-start="{a}" data-duration="{round(b-a,2)}" data-track-index="0" data-layout-allow-caption-zone><span>{txt}</span></div>')
        js.append(f'    tl.fromTo("#{cid} span", {{ scale: 0.82, opacity: 0 }}, {{ scale: 1, opacity: 1, duration: 0.12, ease: "back.out(2)" }}, {a});')
    return f"""<template>
  <style>
    #root {{ position: absolute; inset: 0; pointer-events: none; }}
    #root .cap {{ position: absolute; left: 50px; right: 50px; top: 1240px; height: 140px; display: flex; align-items: center; justify-content: center; }}
    #root .cap span {{ display: inline-block; font-family: 'Archivo Black'; font-size: 84px; line-height: 1; color: #FFFFFF; text-align: center;
      -webkit-text-stroke: 12px #1F1A17; paint-order: stroke fill; text-shadow: 0 6px 0 rgba(31,26,23,0.35); white-space: nowrap; }}
  </style>
  <div id="root" data-composition-id="captions" data-width="{W}" data-height="{H}">
{chr(10).join(items)}
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
{chr(10).join(js)}
    window.__timelines["captions"] = tl;
  </script>
</template>
"""


def index():
    hosts = [f'      <div id="world" data-composition-id="world" data-composition-src="compositions/world.html" data-start="0" data-duration="{TOTAL}" '
             f'data-track-index="0" data-track-kind="graphics" data-width="{W}" data-height="{H}" style="z-index:0"></div>']
    hosts += [f'      <div id="{sid}" data-composition-id="{sid}" data-composition-src="compositions/{sid}.html" data-start="{a}" data-duration="{d}" '
              f'data-track-index="1" data-track-kind="graphics" data-width="{W}" data-height="{H}" style="z-index:1"></div>' for sid, a, d in SCENES]
    hosts.append(f'      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="56" '
                 f'data-track-index="2" data-track-kind="captions" data-width="{W}" data-height="{H}" style="z-index:5"></div>')
    lanes, aud = [], []
    for sid, f, t, v in sorted(SFX, key=lambda s: s[2]):
        d = DUR[f]
        lane = next((i for i, end in enumerate(lanes) if end <= t), None)
        if lane is None:
            lanes.append(0); lane = len(lanes) - 1
        lanes[lane] = t + d
        aud.append(f'      <audio id="{sid}" class="clip" src="assets/sfx/{f}.mp3" data-start="{t}" data-duration="{d}" data-track-index="{3+lane}" data-volume="{v}"></audio>')
    return f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={W}, height={H}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <script src="assets/three.min.js"></script>
    <style>
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ margin: 0; width: {W}px; height: {H}px; overflow: hidden; background: #BFD2E2; }}
      #root {{ position: relative; width: 100%; height: 100%; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="{W}" data-height="{H}">
{chr(10).join(hosts)}
{chr(10).join(aud)}
    </div>
    <script>
      window.__timelines = window.__timelines || {{}};
      window.__timelines["main"] = gsap.timeline({{ paused: true }});
    </script>
  </body>
</html>
"""


def main():
    files = {"world": world(), "hook": s_hook(), "inbus": s_inbus(), "wait": s_wait(), "escort": s_escort(), "goals": s_goals(),
             "holo": s_holo(), "sorry": s_sorry(), "endcard": s_end(), "captions": captions()}
    for k, v in files.items():
        open(os.path.join(ROOT, "compositions", k + ".html"), "w").write(v)
    open(os.path.join(ROOT, "index.html"), "w").write(index())
    print("ok", len(files))


if __name__ == "__main__":
    main()
