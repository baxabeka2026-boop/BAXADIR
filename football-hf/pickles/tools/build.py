"""Generates index.html and compositions/*.html for the Pickles short.
Run: python3 tools/build.py  (from the project root). The generated HTML is plain and editable in Studio."""
import json
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from art import *  # noqa

W, H = 1080, 1920
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

SCENES = [  # id, start, duration
    ("sketch", 0, 5), ("hall", 5, 9), ("search", 14, 8), ("walk", 22, 9), ("parcel", 31, 8),
    ("win", 39, 5.4), ("party", 44.4, 4.6), ("licks", 49, 6), ("endcard", 55, 4),
]
TOTAL = 59

# caption chunks: (start, end, text)  - global seconds, 1-3 words each
CAPS = [
    (0.05, 1.5, "This dog"), (1.5, 2.6, "saved the"), (2.6, 4.4, "World Cup."),
    (5.3, 6.1, "London,"), (6.1, 7.5, "March 1966."), (7.6, 8.4, "Four months"), (8.4, 9.0, "before"),
    (9.0, 10.0, "the World Cup,"), (11.6, 12.4, "the trophy"), (12.4, 13.8, "was stolen."),
    (14.8, 15.8, "Front page"), (15.8, 17.2, "news."), (17.6, 18.5, "Police searched"), (18.5, 19.6, "for a week."),
    (19.7, 20.4, "A thief"), (20.4, 21.0, "asked for"), (21.0, 21.9, "£15,000."),
    (22.4, 23.3, "Then a man"), (23.3, 24.2, "took his dog"), (24.2, 25.4, "for a walk."),
    (25.6, 26.6, "The dog's name"), (26.6, 28.0, "was Pickles."),
    (28.2, 28.9, "Pickles"), (28.9, 29.5, "smelled"), (29.5, 30.8, "something."),
    (31.3, 32.4, "Under a hedge,"), (32.4, 33.3, "a parcel"), (33.3, 34.5, "in newspaper."),
    (34.6, 35.6, "You see,"), (35.7, 36.4, "inside"), (36.4, 37.0, "was the"), (37.0, 38.8, "World Cup!"),
    (39.3, 40.6, "Four months later,"), (40.6, 41.3, "England"), (41.3, 41.9, "won the"), (41.9, 43.8, "World Cup."),
    (44.8, 45.7, "And Pickles"), (45.7, 46.7, "was invited"), (46.7, 48.6, "to the party."),
    (49.3, 50.2, "He licked"), (50.2, 51.2, "every plate"), (51.2, 54.6, "clean."),
]

SFX = [  # id, file, start, volume
    ("sfx-pop1", "pop", 0.05, 0.55), ("sfx-spark1", "sparkle", 1.5, 0.45), ("sfx-whoosh1", "whoosh", 4.55, 0.6),
    ("sfx-click1", "click-soft", 5.05, 0.7), ("sfx-glitch", "glitch-1", 10.0, 0.45), ("sfx-impact1", "impact-bass-1", 11.6, 0.8),
    ("sfx-whoosh2", "whoosh-short", 13.5, 0.6), ("sfx-whoosh3", "whoosh", 14.0, 0.55), ("sfx-whoosh4", "whoosh-short", 17.4, 0.6),
    ("sfx-pop2", "pop", 19.75, 0.5), ("sfx-pop3", "pop", 20.95, 0.55), ("sfx-pop4", "pop", 21.2, 0.5),
    ("sfx-whoosh5", "whoosh", 21.8, 0.55), ("sfx-pop5", "pop", 26.6, 0.45), ("sfx-whoosh6", "whoosh-short", 29.4, 0.6),
    ("sfx-whoosh7", "whoosh", 30.5, 0.55), ("sfx-riser", "riser", 26.97, 0.45), ("sfx-whoosh8", "whoosh-short", 34.8, 0.6),
    ("sfx-impact2", "impact-bass-1", 37.0, 0.85), ("sfx-spark2", "sparkle", 39.4, 0.5), ("sfx-whoosh9", "whoosh", 44.3, 0.55),
    ("sfx-pop6", "pop", 45.6, 0.55), ("sfx-pop7", "pop", 50.0, 0.5), ("sfx-pop8", "pop", 50.75, 0.5),
    ("sfx-pop9", "pop", 51.5, 0.5), ("sfx-pop10", "pop", 52.25, 0.5), ("sfx-spark3", "sparkle", 52.9, 0.5),
    ("sfx-chime", "chime", 55.15, 0.5),
]

BASE_CSS = """
    #root { position: absolute; inset: 0; overflow: hidden; background: #F1E4C8; }
    #root .paper { position: absolute; inset: 0; background: url('assets/paper.png') center / cover; }
    #root svg.stage { position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; }
    #root .grain { position: absolute; inset: 0; background: url('assets/paper.png') center / cover; mix-blend-mode: multiply; opacity: 0.35; pointer-events: none; }
"""


def scene_file(sid, dur, svg, js, css="", over=""):
    return f"""<template>
  <style>{BASE_CSS}{css}
  </style>
  <div id="root" data-composition-id="{sid}" data-width="{W}" data-height="{H}" data-layout-allow-overflow>
    <div class="paper"></div>
    <svg class="stage" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">
      <defs>{boil_filter(sid)}</defs>
      <g id="{sid}-cam">{svg}</g>
    </svg>
    {over}
    <div class="grain"></div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    {boil_js(sid, dur)}
{js}
    window.__timelines["{sid}"] = tl;
  </script>
</template>
"""


def mv(id, inner):
    return f'<g id="{id}">{inner}</g>'


# ============================================================ 1. sketch
def s_sketch():
    p = "sk"
    pencil = (f'<g id="sk-pencil"><g transform="rotate(35)">'
              f'<rect x="-14" y="-200" width="28" height="170" fill="{GOLD}" {S4}/>'
              f'<rect x="-14" y="-224" width="28" height="26" rx="6" fill="#E77C8A" {S4}/>'
              f'<path d="M -14 -30 L 14 -30 L 0 0 Z" fill="#E9C9A0" {S4}/><path d="M -4 -9 L 4 -9 L 0 0 Z" fill="{INK}"/></g></g>')
    ghost = f'<g id="sk-ghost" transform="translate(540,800) scale(1.4)">{dog_face("skg")}</g>'
    svg = (f'<g id="sk-face-mv">{ghost}<g transform="translate(540,800) scale(1.4)" filter="url(#sketch-boil)">{dog_face(p)}</g></g>'
           + pencil)
    js = """
    tl.fromTo(".sk-ln", { strokeDasharray: 1, strokeDashoffset: 0.5, fillOpacity: 0, stroke: "#77716a" }, { strokeDashoffset: 0, duration: 0.5, stagger: 0.09, ease: "power1.inOut" }, 0);
    tl.fromTo(".sk-fill", { opacity: 0 }, { opacity: 1, duration: 0.2 }, 1.4);
    tl.fromTo("#sk-pencil", { x: 300, y: 600 }, { keyframes: [ { x: 820, y: 640, duration: 0.35 }, { x: 300, y: 980, duration: 0.35 }, { x: 760, y: 1000, duration: 0.3 }, { x: 540, y: 860, duration: 0.3 }, { x: 1300, y: 420, duration: 0.3, ease: "power3.in" }], ease: "sine.inOut" }, 0);
    tl.to(".sk-ln", { fillOpacity: 1, stroke: "#1F1A17", duration: 0.45, stagger: 0.04, ease: "power2.inOut" }, 1.35);
    tl.fromTo("#sk-tongue", { opacity: 0 }, { opacity: 0, duration: 0.01 }, 0);
    tl.fromTo("#sk-eyeL, #sk-eyeR", { scaleY: 1 }, { scaleY: 0.08, duration: 0.07, yoyo: true, repeat: 1, transformOrigin: "50% 50%", ease: "power1.in" }, 2.5);
    tl.fromTo("#sk-earL", { attr: { transform: "rotate(0 -150 -150)" } }, { attr: { transform: "rotate(-12 -150 -150)" }, duration: 0.18, yoyo: true, repeat: 1, ease: "power2.out" }, 2.75);
    tl.fromTo("#sk-earR", { attr: { transform: "rotate(0 150 -150)" } }, { attr: { transform: "rotate(10 150 -150)" }, duration: 0.18, yoyo: true, repeat: 1, ease: "power2.out" }, 2.85);
    tl.fromTo("#sk-nose", { scale: 1 }, { scale: 1.14, duration: 0.11, yoyo: true, repeat: 5, transformOrigin: "50% 50%", ease: "sine.inOut" }, 3.0);
    tl.to("#sk-tongue", { opacity: 1, duration: 0.05 }, 3.9);
    tl.fromTo("#sk-face-mv", { attr: { transform: "translate(0.0 0.0) scale(1)" } }, { attr: { transform: "translate(-32.4 -48.0) scale(1.06)" }, duration: 4.2, ease: "power1.inOut" }, 0);
    tl.fromTo("#sk-face-mv", { attr: { transform: "translate(-32.4 -48.0) scale(1.06)" } }, { attr: { transform: "translate(-4320.0 -7200.0) scale(9)" }, duration: 0.5, ease: "power3.in", immediateRender: false }, 4.5);
    """
    css = "#sk-ghost * { fill: none !important; stroke: #A39C92 !important; stroke-width: 3px !important; } #sk-ghost { opacity: 0.55; }"
    return scene_file("sketch", 5, svg, js, css)


# ============================================================ 2. hall
def stamp_frame(x, y, w, h, seed):
    r = random.Random(seed)
    cols = [RED, LAPIS, GRASS, GOLD, "#7A5236"]
    stamps = ""
    for i in range(2):
        for j in range(2):
            sx, sy = x + 22 + i * (w - 30) / 2, y + 22 + j * (h - 30) / 2
            sw, sh = (w - 60) / 2, (h - 60) / 2
            stamps += (f'<rect x="{sx:.0f}" y="{sy:.0f}" width="{sw:.0f}" height="{sh:.0f}" fill="{WHITE}" stroke="{INK}" stroke-width="3" stroke-dasharray="4 4"/>'
                       f'<rect x="{sx+8:.0f}" y="{sy+8:.0f}" width="{sw-16:.0f}" height="{sh-16:.0f}" fill="{r.choice(cols)}"/>')
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#E9DFC9" stroke="#6B4A2E" stroke-width="12"/>' + stamps


def s_hall():
    floor = f'<rect x="-200" y="1260" width="1480" height="900" fill="#8B6A48"/>' + "".join(
        f'<path d="M -200 {1290+i*70} H 1300" stroke="#76583A" stroke-width="5"/>' for i in range(10))
    wall = f'<rect x="-200" y="-200" width="1480" height="1460" fill="#3E5A4A"/><rect x="-200" y="1230" width="1480" height="34" fill="#2E4438" {S4}/>'
    frames = stamp_frame(60, 330, 220, 260, 1) + stamp_frame(800, 330, 220, 260, 2) + stamp_frame(70, 720, 200, 220, 3) + stamp_frame(810, 720, 200, 220, 4)
    beam = f'<path id="hall-beam" d="M 470 -40 L 610 -40 L 840 1230 L 240 1230 Z" fill="#FFF3C4" opacity="0.18"/>'
    pedestal = (f'<rect x="380" y="1000" width="320" height="250" fill="#E8E1D1" {S}/>'
                f'<rect x="360" y="980" width="360" height="34" fill="#F4EEE2" {S}/><rect x="360" y="1236" width="360" height="26" fill="#D6CDB9" {S4}/>')
    case = (f'<rect x="350" y="520" width="380" height="462" fill="#CFE6EE" fill-opacity="0.22" {S}/>'
            f'<path d="M 380 560 L 420 540 M 380 620 L 470 560 M 690 900 L 710 880" stroke="{WHITE}" stroke-width="8" stroke-linecap="round" opacity="0.8"/>')
    posts = "".join(f'<rect x="{x}" y="1080" width="26" height="170" rx="8" fill="{GOLD}" {S4}/><circle cx="{x+13}" cy="1072" r="20" fill="{GOLD}" {S4}/>' for x in (150, 904))
    ropes = f'<path d="M 176 1090 C 240 1170 320 1170 380 1110 M 700 1110 C 760 1170 840 1170 904 1090" stroke="{RED}" stroke-width="16" fill="none" stroke-linecap="round"/>'
    tro = mv("hall-trophy", trophy("hall-tr", 540, 975, 0.95))
    hand = (f'<g id="hall-hand"><path d="M 1300 700 L 760 690 C 720 690 690 700 660 720 C 630 690 600 690 590 700 C 610 720 630 740 640 760 C 680 780 720 776 760 760 L 1300 780 Z" fill="#0F0D0C"/></g>')
    dark = f'<rect id="hall-dark" x="-300" y="-300" width="1680" height="2520" fill="#0F0D0C"/>'
    svg = wall + frames + floor + beam + posts + ropes + pedestal + tro + case + hand + dark
    js = """
    tl.fromTo("#hall-dark", { opacity: 1 }, { opacity: 0, duration: 0.35, ease: "power2.out" }, 0.05);
    tl.fromTo("#hall-cam", { attr: { transform: "translate(-64.8 -96.0) scale(1.12)" } }, { attr: { transform: "translate(0.0 0.0) scale(1.0)" }, duration: 4.8, ease: "power1.inOut" }, 0);
    [[5.0, 0.7], [5.08, 0.1], [5.18, 0.8], [5.26, 0.2], [5.4, 0.9]].forEach(([t, o]) => tl.set("#hall-dark", { opacity: o }, t));
    tl.fromTo("#hall-hand", { x: 650 }, { x: 0, duration: 0.45, ease: "power2.out" }, 5.5);
    tl.fromTo("#hall-trophy", { opacity: 1 }, { opacity: 0, duration: 0.01 }, 6.1);
    tl.to("#hall-hand", { x: 650, duration: 0.35, ease: "power2.in" }, 6.15);
    tl.set("#hall-dark", { opacity: 0.25 }, 6.55);
    tl.to("#hall-dark", { opacity: 0, duration: 0.2 }, 6.6);
    tl.fromTo("#hall-beam", { opacity: 0.18 }, { opacity: 0.32, duration: 0.2 }, 6.6);
    tl.fromTo("#hall-cam", { attr: { transform: "translate(0.0 0.0) scale(1.0)" } }, { attr: { transform: "translate(-43.2 -60.8) scale(1.08)" }, duration: 1.6, ease: "power1.inOut", immediateRender: false }, 6.6);
    tl.fromTo("#hall-cam", { attr: { transform: "translate(-43.2 -60.8) scale(1.08)" } }, { attr: { transform: "translate(-2700.0 -3800.0) scale(6)" }, duration: 0.5, ease: "power3.in", immediateRender: false }, 8.5);
    """
    return scene_file("hall", 9, svg, js)


# ============================================================ 3. search
def s_search():
    # newspaper
    cols = "".join(f'<path d="M {x} {y} h {w}" stroke="#A39B8C" stroke-width="7" stroke-linecap="round"/>'
                   for x, w in ((40, 340), (420, 340)) for y in range(700, 960, 30))
    photo = (f'<rect x="420" y="330" width="340" height="320" fill="#D9D2C2" {S4}/>'
             f'<rect x="530" y="400" width="120" height="160" fill="#CFE6EE" fill-opacity="0.5" stroke="{INK}" stroke-width="4"/>'
             f'<rect x="520" y="560" width="140" height="70" fill="#BDB5A4" stroke="{INK}" stroke-width="4"/>'
             f'<text x="590" y="500" text-anchor="middle" font-family="Archivo Black" font-size="60" fill="#6E675B">?</text>')
    news = (f'<g id="search-news"><g transform="translate(130,330)">'
            f'<rect x="0" y="0" width="800" height="1000" fill="#F2EDE2" {S}/>'
            f'<text x="400" y="80" text-anchor="middle" font-family="Archivo Black" font-size="54" fill="{INK}">THE DAILY PAPER</text>'
            f'<path d="M 30 104 H 770 M 30 116 H 770" stroke="{INK}" stroke-width="4"/>'
            f'<text x="400" y="150" text-anchor="middle" font-family="Archivo Black" font-size="30" fill="#5E574C">MONDAY 21 MARCH 1966</text>'
            f'<text x="40" y="250" font-family="Archivo Black" font-size="76" fill="{RED}">WORLD CUP</text>'
            f'<text x="40" y="320" font-family="Archivo Black" font-size="76" fill="{RED}">STOLEN!</text>'
            f'<g transform="translate(-380,10)">{photo}</g>' if False else
            f'<g id="search-news"><g transform="translate(140,300)">'
            f'<rect x="0" y="0" width="800" height="1000" fill="#F2EDE2" {S}/>'
            f'<text x="400" y="82" text-anchor="middle" font-family="Archivo Black" font-size="56" fill="{INK}">THE DAILY PAPER</text>'
            f'<path d="M 30 106 H 770 M 30 118 H 770" stroke="{INK}" stroke-width="4"/>'
            f'<text x="400" y="156" text-anchor="middle" font-family="Archivo Black" font-size="30" fill="#5E574C">MONDAY 21 MARCH 1966</text>'
            f'<text x="400" y="262" text-anchor="middle" font-family="Archivo Black" font-size="104" fill="{RED}">WORLD CUP</text>'
            f'<text x="400" y="372" text-anchor="middle" font-family="Archivo Black" font-size="104" fill="{RED}">STOLEN!</text>'
            + f'<g transform="translate(-380,80)">{photo}</g>'
            + "".join(f'<path d="M 420 {y} h 340" stroke="#A39B8C" stroke-width="7" stroke-linecap="round"/>' for y in range(450, 740, 30))
            + "".join(f'<path d="M {x} {y} h 340" stroke="#A39B8C" stroke-width="7" stroke-linecap="round"/>' for x in (40, 420) for y in range(780, 960, 30))
            + '</g></g>')
    # police
    cops = (mv("search-cop1", person("search-c1", 0, 0, 0.95, "police", mouth="flat") + magnifier("search-m1", 105, -170, 1.0, -20))
            + mv("search-cop2", person("search-c2", 0, 0, 0.95, "police", flip=True, mouth="o") + magnifier("search-m2", -105, -170, 1.0, 20)))
    street = (f'<g id="search-street"><rect x="-200" y="1180" width="1480" height="800" fill="#B9B1A3"/>'
              f'<path d="M -200 1180 H 1300" stroke="{INK}" stroke-width="6"/>'
              + hedge("search-h1", -40, 1190, 420, 170, 3) + hedge("search-h2", 700, 1190, 420, 150, 4)
              + f'<rect x="460" y="1040" width="120" height="150" rx="10" fill="#6F7A6B" {S}/><rect x="450" y="1024" width="140" height="26" rx="8" fill="#56604F" {S4}/>'
              + f'<g id="search-cops">{cops}</g></g>')
    # ransom note
    letters = [("£", "#C8102E", WHITE), ("1", "#F2EDE2", INK), ("5", GOLD, INK), (",", WHITE, INK), ("0", NAVY, WHITE), ("0", "#F2EDE2", RED), ("0", GRASS, WHITE)]
    lx = 200
    lt = ""
    for i, (ch, bg, fg) in enumerate(letters):
        w = 70 if ch != "," else 40
        rot = [-6, 4, -3, 7, -5, 3, -4][i]
        lt += (f'<g class="search-let" transform="translate({lx + w/2},740) rotate({rot})"><rect x="{-w/2}" y="-70" width="{w}" height="120" fill="{bg}" {S4}/>'
               f'<text x="0" y="28" text-anchor="middle" font-family="Archivo Black" font-size="86" fill="{fg}">{ch}</text></g>')
        lx += w + 14
    note = (f'<g id="search-note"><path d="M 150 520 L 930 500 L 945 1000 L 140 1020 Z" fill="#F7F2E6" {S}/>'
            f'<text x="540" y="620" text-anchor="middle" font-family="Archivo Black" font-size="44" fill="#5E574C">PAY ME</text>'
            + lt + f'<text x="540" y="900" text-anchor="middle" font-family="Archivo Black" font-size="44" fill="#5E574C">OR NO CUP!</text></g>')
    svg = street + news + note
    js = """
    tl.fromTo("#search-news", { attr: { transform: "translate(540.0 800.0) rotate(540) scale(0.08) translate(-540 -800)" } }, { attr: { transform: "translate(540.0 800.0) rotate(-3) scale(1) translate(-540 -800)" }, duration: 0.75, ease: "power3.out" }, 0);
    tl.fromTo("#search-news", { attr: { transform: "translate(540.0 800.0) rotate(-3) scale(1) translate(-540 -800)" } }, { attr: { transform: "translate(540.0 2500.0) rotate(14) scale(1) translate(-540 -800)" }, duration: 0.45, ease: "power3.in", immediateRender: false }, 3.25);
    tl.fromTo("#search-cop1", { x: -260, y: 1250 }, { x: 330, duration: 1.6, ease: "power1.out" }, 3.4);
    tl.fromTo("#search-cop2", { x: 1340, y: 1250 }, { x: 760, duration: 1.6, ease: "power1.out" }, 3.5);
    tl.fromTo("#search-c1-legL, #search-c2-legR", { rotation: -14 }, { rotation: 14, duration: 0.2, repeat: 7, yoyo: true, transformOrigin: "50% 0%", ease: "sine.inOut" }, 3.4);
    tl.fromTo("#search-c1-legR, #search-c2-legL", { rotation: 14 }, { rotation: -14, duration: 0.2, repeat: 7, yoyo: true, transformOrigin: "50% 0%", ease: "sine.inOut" }, 3.4);
    tl.fromTo("#search-m1", { attr: { transform: "rotate(0 105 -120)" } }, { attr: { transform: "rotate(28 105 -120)" }, duration: 0.5, repeat: 3, yoyo: true, ease: "sine.inOut" }, 4.6);
    tl.fromTo("#search-c2-head", { y: 0 }, { y: 12, duration: 0.25, repeat: 5, yoyo: true, ease: "sine.inOut" }, 4.8);
    tl.fromTo("#search-note", { attr: { transform: "translate(540.0 2260.0) rotate(-8) scale(1) translate(-540 -760)" } }, { attr: { transform: "translate(540.0 760.0) rotate(0) scale(1) translate(-540 -760)" }, duration: 0.5, ease: "back.out(1.4)" }, 5.6);
    tl.fromTo(".search-let", { opacity: 0 }, { opacity: 1, duration: 0.05, stagger: 0.12 }, 6.0);
    tl.fromTo("#search-cam", { x: 0 }, { x: -1200, duration: 0.4, ease: "power3.in" }, 7.6);
    """
    return scene_file("search", 8, svg, js)


# ============================================================ 4. walk
def s_walk():
    sky = f'<rect x="-400" y="-200" width="2200" height="1200" fill="#CFDCE6"/><circle cx="830" cy="300" r="70" fill="#F6E3A1" {S4}/>'
    clouds = "".join(f'<path d="M {x} {y} c 20 -50 90 -50 110 -10 c 30 -20 80 0 70 30 Z" fill="{WHITE}" {S4}/>' for x, y in ((80, 260), (520, 180)))
    houses = "".join(house(-300 + i * 330, 1010, 310, 380, seed=i, door=[LAPIS, RED, GRASS, NAVY, "#7A5236", LAPIS][i % 6]) for i in range(6))
    pave = (f'<rect x="-400" y="1010" width="2200" height="250" fill="#C9C1B2"/>'
            + "".join(f'<path d="M {x} 1010 L {x-40} 1260" stroke="#A9A192" stroke-width="5"/>' for x in range(-300, 1700, 160))
            + f'<rect x="-400" y="1250" width="2200" height="24" fill="#8F877A" {S4}/><rect x="-400" y="1274" width="2200" height="700" fill="#77736C"/>')
    hedges = hedge("walk-hedge", 1180, 1020, 520, 190, 9) + hedge("walk-hedge0", -380, 1020, 300, 150, 8)
    world = f'<g id="walk-world">{houses}{pave}{hedges}</g>'
    lead = f'<path id="walk-lead" d="M 86 -164 C 150 -120 200 -150 250 -170" fill="none" stroke="#B0322B" stroke-width="7" stroke-linecap="round"/>'
    david = person("walk-dv", 0, 0, 1.0, "david")
    dog = mv("walk-dogmv", dog_side("walk-dog", 270, 10, 0.82))
    pair = f'<g id="walk-pair"><g filter="url(#walk-boil)"><g id="walk-dvlean">{david}{lead}</g>{dog}</g></g>'
    svg = sky + clouds + world + pair
    js = """
    tl.fromTo("#walk-pair", { x: -520, y: 1250 }, { x: 260, duration: 4.4, ease: "power1.out" }, 0);
    tl.fromTo("#walk-world", { x: 0 }, { x: -240, duration: 8.4, ease: "power1.inOut" }, 0);
    tl.fromTo("#walk-dv-legL", { rotation: -16 }, { rotation: 16, duration: 0.26, repeat: 15, yoyo: true, transformOrigin: "50% 0%", ease: "sine.inOut" }, 0);
    tl.fromTo("#walk-dv-legR", { rotation: 16 }, { rotation: -16, duration: 0.26, repeat: 15, yoyo: true, transformOrigin: "50% 0%", ease: "sine.inOut" }, 0);
    tl.fromTo("#walk-dog-legf1", { rotation: -18 }, { rotation: 18, duration: 0.18, repeat: 23, yoyo: true, transformOrigin: "50% 0%", ease: "sine.inOut" }, 0);
    tl.fromTo("#walk-dog-legf2", { rotation: 18 }, { rotation: -18, duration: 0.18, repeat: 23, yoyo: true, transformOrigin: "50% 0%", ease: "sine.inOut" }, 0);
    tl.fromTo("#walk-dv-fig", { y: 0 }, { y: -8, duration: 0.26, repeat: 15, yoyo: true, ease: "sine.inOut" }, 0);
    tl.fromTo("#walk-dog-tail", { attr: { transform: "rotate(-10 -118 -150)" } }, { attr: { transform: "rotate(16 -118 -150)" }, duration: 0.15, repeat: 39, yoyo: true, ease: "sine.inOut" }, 0);
    tl.fromTo("#walk-dog-head", { attr: { transform: "rotate(0 118 -170)" } }, { attr: { transform: "rotate(-14 118 -170)" }, duration: 0.25, ease: "back.out(2)" }, 4.5);
    tl.fromTo("#walk-dog-eye", { scaleY: 1 }, { scaleY: 0.1, duration: 0.07, repeat: 1, yoyo: true, transformOrigin: "50% 50%" }, 5.2);
    tl.fromTo("#walk-dog-head", { attr: { transform: "rotate(-14 118 -170)" } }, { attr: { transform: "rotate(8 118 -170)" }, duration: 0.18, ease: "power2.out", immediateRender: false }, 6.2);
    tl.fromTo("#walk-dog-ear", { attr: { transform: "rotate(0 -20 -48)" } }, { attr: { transform: "rotate(35 -20 -48)" }, duration: 0.15, ease: "back.out(3)" }, 6.25);
    tl.fromTo("#walk-dog-headbob", { y: 0 }, { y: 6, duration: 0.09, repeat: 7, yoyo: true, ease: "sine.inOut" }, 6.5);
    tl.fromTo("#walk-dogmv", { x: 0 }, { x: 180, duration: 0.35, ease: "back.in(1.5)" }, 7.4);
    tl.to("#walk-lead", { attr: { d: "M 86 -164 C 220 -150 330 -160 430 -170" }, duration: 0.35, ease: "back.in(1.5)" }, 7.4);
    tl.fromTo("#walk-dvlean", { attr: { transform: "rotate(0 0 0)" } }, { attr: { transform: "rotate(10 0 0)" }, duration: 0.3, ease: "power2.out" }, 7.6);
    tl.fromTo("#walk-cam", { attr: { transform: "translate(0.0 0.0) scale(1)" } }, { attr: { transform: "translate(-1120.0 -1610.0) scale(2.4)" }, duration: 0.55, ease: "power3.in" }, 8.45);
    """
    return scene_file("walk", 9, svg, js)


# ============================================================ 5. parcel
def s_parcel():
    bg = (f'<rect x="-200" y="-200" width="1480" height="1100" fill="#B7C9A8"/>'
          + house(-60, 900, 520, 640, seed=11, door=RED) + house(560, 900, 520, 640, seed=12, door=LAPIS)
          + f'<rect x="-200" y="890" width="1480" height="1100" fill="#8FA36E"/>')
    hedge_back = hedge("parcel-hb", -60, 1150, 1200, 360, 21, GRASS_D)
    pk = mv("parcel-pk", parcel("parcel-p", 600, 1215, 1.5))
    hedge_front = hedge("parcel-hf", -80, 1330, 1240, 150, 22)
    dog = mv("parcel-dogmv", dog_side("parcel-dog", -40, 1460, 1.6, tongue=True))
    # x-ray panel
    clip = '<clipPath id="parcel-clip"><rect x="-260" y="-300" width="520" height="560" rx="18"/></clipPath>'
    panel = (f'<g id="parcel-xr"><g transform="translate(600,1000)">{clip}'
             f'<rect x="-260" y="-300" width="520" height="560" rx="18" fill="#13284A" {S}/>'
             f'<g clip-path="url(#parcel-clip)">'
             + "".join(f'<path d="M -260 {y} H 260" stroke="#24406B" stroke-width="3"/>' for y in range(-280, 260, 40))
             + trophy_xray("parcel-tx", 0, 190, 0.95)
             + f'<rect id="parcel-scan" x="-260" y="-300" width="520" height="16" fill="#8FE3F0" opacity="0.7"/></g>'
             f'<text x="-232" y="-252" font-family="Archivo Black" font-size="30" fill="#8FE3F0">X-RAY</text>'
             f'</g></g>')
    svg = bg + hedge_back + pk + hedge_front + dog + panel
    js = """
    tl.fromTo("#parcel-cam", { attr: { transform: "translate(-150.0 -287.5) scale(1.25)" } }, { attr: { transform: "translate(0.0 0.0) scale(1)" }, duration: 1.2, ease: "power2.out" }, 0);
    tl.fromTo("#parcel-dogmv", { x: -260 }, { x: 0, duration: 0.6, ease: "power2.out" }, 0.1);
    tl.fromTo("#parcel-dog-headbob", { y: 0 }, { y: 8, duration: 0.1, repeat: 13, yoyo: true, ease: "sine.inOut" }, 0.7);
    tl.fromTo("#parcel-dog-tongue", { opacity: 0 }, { opacity: 0, duration: 0.01 }, 0);
    tl.fromTo("#parcel-hf", { y: 0 }, { y: 6, duration: 0.12, repeat: 5, yoyo: true, ease: "sine.inOut" }, 0.9);
    tl.fromTo("#parcel-pk", { y: 0 }, { y: -10, duration: 0.2, repeat: 1, yoyo: true, ease: "power2.out" }, 2.4);
    tl.fromTo("#parcel-xr", { x: 900 }, { x: 0, duration: 0.5, ease: "expo.out" }, 3.75);
    tl.fromTo("#parcel-tx", { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "power1.in" }, 4.4);
    tl.fromTo("#parcel-scan", { y: 0 }, { y: 540, duration: 0.8, repeat: 2, ease: "none" }, 4.3);
    tl.fromTo("#parcel-tx", { attr: { transform: "translate(0.0 0.0) scale(1)" } }, { attr: { transform: "translate(0.0 0.0) scale(1.08)" }, duration: 0.18, yoyo: true, repeat: 1, ease: "power2.out" }, 6.0);
    tl.set("#parcel-dog-tongue", { opacity: 1 }, 6.1);
    tl.fromTo("#parcel-dog-tail", { attr: { transform: "rotate(-10 -118 -150)" } }, { attr: { transform: "rotate(18 -118 -150)" }, duration: 0.12, repeat: 13, yoyo: true }, 6.1);
    tl.fromTo("#parcel-cam", { attr: { transform: "translate(0.0 0.0) scale(1)" } }, { attr: { transform: "translate(-2400.0 -3600.0) scale(5)" }, duration: 0.5, ease: "power3.in", immediateRender: false }, 7.5);
    """
    return scene_file("parcel", 8, svg, js)


# ============================================================ 6. win
def s_win():
    r = random.Random(5)
    sky = f'<rect x="-200" y="-200" width="1480" height="900" fill="#CFDCE6"/>'
    stands = f'<path d="M -200 420 C 200 360 880 360 1280 420 L 1280 920 L -200 920 Z" fill="#6B6F7C" {S}/>'
    crowd = "".join(f'<circle cx="{r.uniform(-180,1260):.0f}" cy="{r.uniform(440,900):.0f}" r="{r.uniform(9,14):.0f}" fill="{r.choice([RED, WHITE, SKIN, NAVY, GOLD, RED])}"/>' for _ in range(520))
    roof = f'<path d="M -200 330 L 1280 330 L 1280 380 L -200 380 Z" fill="#E8E1D1" {S}/>' + "".join(f'<path d="M {x} 380 L {x} 440" stroke="{INK}" stroke-width="6"/>' for x in range(-150, 1300, 160))
    pitch = f'<rect x="-200" y="900" width="1480" height="1100" fill="{GRASS}"/>' + "".join(f'<rect x="-200" y="{900+i*120}" width="1480" height="60" fill="#679744"/>' for i in range(9))
    pitch += f'<path d="M -200 1000 H 1280" stroke="{WHITE}" stroke-width="8"/><ellipse cx="540" cy="1420" rx="380" ry="90" fill="none" stroke="{WHITE}" stroke-width="8"/>'
    def up_player(pid, x, y, s, flip=False):
        return mv(pid + "-mv", person(pid, x, y, s, "player", flip=flip, mouth="o"))
    players = (up_player("win-p1", 250, 1250, 0.82, False) + up_player("win-p3", 830, 1250, 0.82, True) + up_player("win-p2", 540, 1270, 0.92))
    tro = mv("win-trmv", trophy("win-tr", 540, 845, 0.62))
    conf = f'<g id="win-conf">{confetti("win", 90, 1080, 1900, 3)}</g>'
    svg = sky + roof + stands + f'<g id="win-crowd">{crowd}</g>' + pitch + players + tro + conf
    js = """
    tl.fromTo("#win-cam", { attr: { transform: "translate(-81.0 -135.0) scale(1.15)" } }, { attr: { transform: "translate(0.0 0.0) scale(1)" }, duration: 1.4, ease: "power2.out" }, 0);
    tl.fromTo("#win-p2-armL", { attr: { transform: "rotate(0 -46 -310)" } }, { attr: { transform: "rotate(165 -46 -310)" }, duration: 0.4, ease: "back.out(1.6)" }, 0.5);
    tl.fromTo("#win-p2-armR", { attr: { transform: "rotate(0 46 -310)" } }, { attr: { transform: "rotate(-165 46 -310)" }, duration: 0.4, ease: "back.out(1.6)" }, 0.5);
    tl.fromTo("#win-trmv", { y: 120, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "back.out(1.6)" }, 0.55);
    tl.fromTo("#win-p2-mv, #win-trmv", { y: 0 }, { y: -40, duration: 0.3, repeat: 7, yoyo: true, ease: "sine.inOut", immediateRender: false }, 1.0);
    tl.fromTo("#win-p1-mv", { y: 0 }, { y: -50, duration: 0.27, repeat: 9, yoyo: true, ease: "sine.inOut" }, 0.8);
    tl.fromTo("#win-p3-mv", { y: 0 }, { y: -45, duration: 0.31, repeat: 7, yoyo: true, ease: "sine.inOut" }, 1.1);
    tl.fromTo("#win-p1-armR, #win-p3-armR", { attr: { transform: "rotate(0 46 -310)" } }, { attr: { transform: "rotate(-140 46 -310)" }, duration: 0.35, ease: "back.out(1.6)" }, 0.8);
    tl.fromTo("#win-crowd", { y: 0 }, { y: -6, duration: 0.2, repeat: 21, yoyo: true, ease: "sine.inOut" }, 0.6);
    tl.fromTo("#win-conf", { y: 0 }, { y: 2400, duration: 4.8, ease: "none" }, 0.6);
    tl.fromTo("#win-cam", { attr: { transform: "translate(0.0 0.0) scale(1)" } }, { attr: { transform: "translate(1200.0 0.0) scale(1)" }, duration: 0.4, ease: "power3.in", immediateRender: false }, 5.0);
    """
    return scene_file("win", 5.4, svg, js)


# ============================================================ 7. party
def s_party():
    wall = f'<rect x="-200" y="-200" width="1480" height="1300" fill="#7E3B33"/>' + "".join(f'<rect x="{x}" y="-200" width="40" height="1300" fill="#733530"/>' for x in range(-160, 1300, 120))
    chand = (f'<path d="M 540 -10 V 200" stroke="{INK}" stroke-width="6"/><path d="M 400 260 Q 540 340 680 260" fill="none" stroke="{GOLD}" stroke-width="14"/>'
             + "".join(f'<rect x="{x-8}" y="210" width="16" height="50" fill="{WHITE}" {S4}/><path d="M {x} 196 q 8 10 0 16 q -8 -6 0 -16" fill="#F3B23C"/>' for x in (410, 475, 540, 605, 670)))
    banner = (f'<path d="M 120 330 L 960 330 L 940 430 L 960 530 L 120 530 L 140 430 Z" fill="{WHITE}" {S}/>'
              f'<text x="540" y="460" text-anchor="middle" font-family="Archivo Black" font-size="68" fill="{RED}">CHAMPIONS 1966</text>')
    guests = "".join(person(f"party-g{i}", x, 1080, 0.78, "guest", flip=(i % 2 == 1), mouth="smile") for i, x in enumerate((180, 400, 680)))
    table = (f'<rect x="-200" y="1250" width="1480" height="800" fill="#5A2E28"/><rect x="-100" y="1000" width="1280" height="420" fill="{WHITE}" {S}/>'
             + "".join(f'<path d="M {x} 1010 Q {x+30} 1130 {x} 1250" stroke="#DDD3C2" stroke-width="5" fill="none"/>' for x in range(0, 1100, 140))
             + "".join(plate(x, 1000, 0.9) for x in (130, 330, 560, 760)))
    bow = f'<path d="M -30 -10 L 30 10 L 30 -10 L -30 10 Z" fill="{RED}" {S4}/>'
    dog = (f'<g id="party-dogmv"><g transform="translate(920,1010)">'
           f'<rect x="-110" y="-40" width="220" height="40" fill="#6B4A2E" {S4}/>'
           f'{dog_side("party-dog", 0, -20, 0.62, flip=True, tongue=True)}'
           f'<g transform="translate(-118,-140) scale(1.3)">{bow}</g></g></g>')
    svg = wall + chand + banner + guests + table + dog
    js = """
    tl.fromTo("#party-cam", { attr: { transform: "translate(-1200.0 0.0) scale(1)" } }, { attr: { transform: "translate(0.0 0.0) scale(1)" }, duration: 0.45, ease: "power3.out" }, 0);
    tl.fromTo("#party-dogmv", { y: 500 }, { y: 0, duration: 0.45, ease: "back.out(1.8)" }, 1.25);
    tl.fromTo("#party-dog-tail", { attr: { transform: "rotate(-10 -118 -150)" } }, { attr: { transform: "rotate(16 -118 -150)" }, duration: 0.14, repeat: 19, yoyo: true }, 1.6);
    tl.fromTo("#party-g0-armR, #party-g2-armR", { attr: { transform: "rotate(0 46 -310)" } }, { attr: { transform: "rotate(-60 46 -310)" }, duration: 0.18, repeat: 11, yoyo: true, ease: "sine.inOut" }, 1.8);
    tl.fromTo("#party-g1-armL", { attr: { transform: "rotate(0 -46 -310)" } }, { attr: { transform: "rotate(60 -46 -310)" }, duration: 0.2, repeat: 9, yoyo: true, ease: "sine.inOut" }, 1.9);
    tl.fromTo("#party-cam", { attr: { transform: "translate(0.0 0.0) scale(1)" } }, { attr: { transform: "translate(-672.0 -1200.0) scale(2.2)" }, duration: 0.5, ease: "power3.in", immediateRender: false }, 4.1);
    """
    return scene_file("party", 4.6, svg, js)


# ============================================================ 8. licks
def s_licks():
    bg = f'<rect x="-200" y="-200" width="1480" height="1300" fill="#7E3B33"/>' + "".join(f'<rect x="{x}" y="-200" width="40" height="1300" fill="#733530"/>' for x in range(-160, 1300, 120))
    table = f'<rect x="-200" y="1040" width="1480" height="900" fill="{WHITE}" {S}/>'
    xs = (190, 420, 650, 880)
    plates = ""
    for i, x in enumerate(xs):
        plates += (f'<g id="licks-dirty{i}">{plate(x, 1150, 1.25, True)}</g>'
                   f'<g id="licks-clean{i}">{plate(x, 1150, 1.25, False)}</g>')
    chef = mv("licks-chefmv", person("licks-chef", 930, 1060, 0.85, "chef", flip=True, mouth="o"))
    dog = mv("licks-dogmv", dog_side("licks-dog", 0, 1120, 0.78, tongue=True))
    stars = "".join(f'<path class="licks-star" d="M {x} {y} l 10 26 l 26 10 l -26 10 l -10 26 l -10 -26 l -26 -10 l 26 -10 Z" fill="{WHITE}" {S4}/>'
                    for x, y in ((230, 1060), (480, 1040), (700, 1070), (900, 1050)))
    svg = bg + chef + table + dog + plates + stars
    js = """
    tl.fromTo("#licks-cam", { attr: { transform: "translate(-216.0 -440.0) scale(1.4)" } }, { attr: { transform: "translate(0.0 0.0) scale(1)" }, duration: 0.6, ease: "power2.out" }, 0);
    tl.fromTo("#licks-dogmv", { x: -60 }, { x: 860, duration: 3.4, ease: "none" }, 0.3);
    tl.fromTo("#licks-dog-headbob", { y: 0 }, { y: 18, duration: 0.12, repeat: 27, yoyo: true, ease: "sine.inOut" }, 0.3);
    tl.fromTo("#licks-dog-tail", { attr: { transform: "rotate(-10 -118 -150)" } }, { attr: { transform: "rotate(16 -118 -150)" }, duration: 0.12, repeat: 35, yoyo: true }, 0.3);
    tl.fromTo("#licks-dog-legf1", { rotation: -16 }, { rotation: 16, duration: 0.17, repeat: 19, yoyo: true, transformOrigin: "50% 0%" }, 0.3);
    tl.fromTo("#licks-dog-legf2", { rotation: 16 }, { rotation: -16, duration: 0.17, repeat: 19, yoyo: true, transformOrigin: "50% 0%" }, 0.3);
    [0, 1, 2, 3].forEach((i) => {
      tl.fromTo("#licks-clean" + i, { opacity: 0 }, { opacity: 1, duration: 0.08 }, 1.0 + i * 0.75);
      tl.fromTo("#licks-dirty" + i, { opacity: 1 }, { opacity: 0, duration: 0.08 }, 1.0 + i * 0.75);
    });
    tl.fromTo(".licks-star", { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, stagger: 0.08, transformOrigin: "50% 50%", ease: "back.out(2.5)" }, 3.9);
    tl.fromTo("#licks-chef-head", { y: 0 }, { y: -30, duration: 0.15, ease: "back.out(3)" }, 3.0);
    tl.fromTo("#licks-chef-armL", { attr: { transform: "rotate(0 -46 -310)" } }, { attr: { transform: "rotate(150 -46 -310)" }, duration: 0.2, ease: "back.out(2)" }, 3.0);
    tl.fromTo("#licks-chef-armR", { attr: { transform: "rotate(0 46 -310)" } }, { attr: { transform: "rotate(-150 46 -310)" }, duration: 0.2, ease: "back.out(2)" }, 3.0);
    """
    return scene_file("licks", 6, svg, js)


# ============================================================ 9. end card
def s_end():
    p = "en"
    medal = (f'<g id="en-medal"><path d="M -60 -90 L -20 20 M 60 -90 L 20 20" stroke="{RED}" stroke-width="34"/>'
             f'<path d="M -60 -90 L -20 20 M 60 -90 L 20 20" stroke="{WHITE}" stroke-width="10"/>'
             f'<circle cx="0" cy="60" r="62" fill="{GOLD}" {S}/><text x="0" y="82" text-anchor="middle" font-family="Archivo Black" font-size="56" fill="{INK}">1</text></g>')
    face = f'<g id="en-face"><g transform="translate(540,960) scale(1.0)" filter="url(#endcard-boil)">{dog_face(p)}<g transform="translate(0,250)">{medal}</g></g></g>'
    svg = face
    over = ('<div id="en-title"><div class="en-l1">The real <span class="en-hero">hero</span></div><div class="en-l2">of 1966.</div></div>')
    css = """
    #en-title { position: absolute; left: 90px; right: 90px; top: 330px; text-align: center; font-family: 'Archivo Black'; color: #1F1A17; line-height: 1.02; }
    #en-title .en-l1 { font-size: 100px; }
    #en-title .en-l2 { font-size: 100px; }
    #en-title .en-hero { color: #C8102E; }
    """
    js = """
    tl.fromTo("#en-face", { attr: { transform: "translate(216.0 384.0) scale(0.6)" } }, { attr: { transform: "translate(0.0 0.0) scale(1)" }, duration: 0.45, ease: "back.out(1.6)" }, 0);
    tl.fromTo("#en-face", { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0);
    tl.fromTo("#en-medal", { y: -200, rotation: -30 }, { y: 0, rotation: 0, duration: 0.5, ease: "back.out(2)" }, 0.25);
    tl.fromTo("#en-title .en-l1", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.2, ease: "power4.out" }, 0.2);
    tl.fromTo("#en-title .en-l2", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.2, ease: "power4.out" }, 0.4);
    tl.fromTo("#en-eyeL, #en-eyeR", { scaleY: 1 }, { scaleY: 0.08, duration: 0.07, yoyo: true, repeat: 1, transformOrigin: "50% 50%" }, 1.8);
    """
    return scene_file("endcard", 3, svg, js, css, over)


# ============================================================ captions
def captions():
    items = []
    for i, (a, b, txt) in enumerate(CAPS):
        cid = f"cap{i+1:02d}"
        items.append(f'    <div id="{cid}" class="clip cap" data-start="{a}" data-duration="{round(b-a,2)}" data-track-index="0" data-layout-allow-caption-zone><span>{txt}</span></div>')
    js = "\n".join(
        f'    tl.fromTo("#cap{i+1:02d} span", {{ scale: 0.82, opacity: 0 }}, {{ scale: 1, opacity: 1, duration: 0.12, ease: "back.out(2)" }}, {a});'
        for i, (a, b, t) in enumerate(CAPS))
    return f"""<template>
  <style>
    #root {{ position: absolute; inset: 0; pointer-events: none; }}
    #root .cap {{ position: absolute; left: 60px; right: 60px; top: 1240px; height: 140px; display: flex; align-items: center; justify-content: center; }}
    #root .cap span {{ display: inline-block; font-family: 'Archivo Black'; font-size: 86px; line-height: 1; color: #FFFFFF; text-align: center;
      -webkit-text-stroke: 12px #1F1A17; paint-order: stroke fill; text-shadow: 0 6px 0 rgba(31,26,23,0.35); white-space: nowrap; }}
  </style>
  <div id="root" data-composition-id="captions" data-width="{W}" data-height="{H}">
{chr(10).join(items)}
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
{js}
    window.__timelines["captions"] = tl;
  </script>
</template>
"""


def index():
    hosts = "\n".join(
        f'      <div id="{sid}" data-composition-id="{sid}" data-composition-src="compositions/{sid}.html" data-start="{a}" data-duration="{d}" '
        f'data-track-index="1" data-track-kind="graphics" data-width="{W}" data-height="{H}" style="z-index:1"></div>'
        for sid, a, d in SCENES)
    caps = (f'      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="55" '
            f'data-track-index="2" data-track-kind="captions" data-width="{W}" data-height="{H}" style="z-index:5"></div>')
    # sfx lanes: put overlapping ones on another lane
    lanes = []
    aud = []
    for sid, f, t, v in sorted(SFX, key=lambda s: s[2]):
        dur = {"riser": 10.03, "sparkle": 1.8, "chime": 2.5, "impact-bass-1": 2.12, "glitch-1": 2.64, "pop": 0.72, "whoosh": 0.57,
               "whoosh-short": 0.57, "click-soft": 0.37}[f]
        lane = next((i for i, end in enumerate(lanes) if end <= t), None)
        if lane is None:
            lanes.append(0); lane = len(lanes) - 1
        lanes[lane] = t + dur
        aud.append(f'      <audio id="{sid}" class="clip" src="assets/sfx/{f}.mp3" data-start="{t}" data-duration="{dur}" data-track-index="{3+lane}" data-volume="{v}"></audio>')
    return f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={W}, height={H}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ margin: 0; width: {W}px; height: {H}px; overflow: hidden; background: #F1E4C8; }}
      #root {{ position: relative; width: 100%; height: 100%; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="{W}" data-height="{H}">
{hosts}
{caps}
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
    files = {
        "sketch": s_sketch(), "hall": s_hall(), "search": s_search(), "walk": s_walk(), "parcel": s_parcel(),
        "win": s_win(), "party": s_party(), "licks": s_licks(), "endcard": s_end(), "captions": captions(),
    }
    for k, v in files.items():
        with open(os.path.join(ROOT, "compositions", k + ".html"), "w") as f:
            f.write(v)
    with open(os.path.join(ROOT, "index.html"), "w") as f:
        f.write(index())
    print("ok", len(files))


if __name__ == "__main__":
    main()
