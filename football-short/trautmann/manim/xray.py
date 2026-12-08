"""Manim inserts for the Trautmann reel (transparent PNG sequences, 1080x1920 @ 30 fps).
XRay  (9.8 s, from 30.7 s): hologram neck - seven vertebrae appear, five slide out of line, one cracks, red warning.
Film  (3.7 s, from 58.2 s): X-ray film on a light box, red circle + BROKEN NECK stamp.
Render: manim -qh -r 1080,1920 --fps 30 -t --format png xray.py XRay Film"""
from manim import *

config.frame_height = 16
config.frame_width = 9
CY = "#5ff2ff"
FONT = "Inter"

def vertebra(w=1.9, h=0.52, col=CY, fill=0.18):
    body = RoundedRectangle(width=w, height=h, corner_radius=0.16, stroke_color=col, stroke_width=5, fill_color=col, fill_opacity=fill)
    wl = Polygon([-w / 2, 0.12, 0], [-w / 2 - 0.55, -0.02, 0], [-w / 2, -0.14, 0], stroke_color=col, stroke_width=4, fill_color=col, fill_opacity=fill)
    wr = wl.copy().flip(UP).shift(RIGHT * (w + 0.55) - RIGHT * 0.55 + RIGHT * 0.55)
    wr.move_to([w / 2 + 0.27, -0.01, 0])
    return VGroup(body, wl, wr)

def skull(col=CY):
    head = Ellipse(width=3.4, height=3.1, stroke_color=col, stroke_width=5, fill_color=col, fill_opacity=0.08)
    eye1 = Ellipse(width=0.85, height=0.7, stroke_color=col, stroke_width=5, fill_color=col, fill_opacity=0.25).move_to([-0.68, 0.1, 0])
    eye2 = eye1.copy().move_to([0.68, 0.1, 0])
    nose = Polygon([0, -0.25, 0], [-0.22, -0.7, 0], [0.22, -0.7, 0], stroke_color=col, stroke_width=4)
    jaw = RoundedRectangle(width=1.7, height=0.75, corner_radius=0.25, stroke_color=col, stroke_width=5, fill_color=col, fill_opacity=0.08).move_to([0, -1.55, 0])
    teeth = VGroup(*[Line([x, -1.3, 0], [x, -1.6, 0], stroke_color=col, stroke_width=3) for x in np.linspace(-0.6, 0.6, 6)])
    return VGroup(head, eye1, eye2, nose, jaw, teeth)

def column(col=CY, fill=0.18):
    vs = VGroup(*[vertebra(col=col, fill=fill) for _ in range(7)]).arrange(DOWN, buff=0.16)
    return vs

class XRay(Scene):
    def construct(self):
        top = 2.5   # the panel sits in the upper part of the frame, clear of the captions (~69 % height)
        frame = RoundedRectangle(width=7.6, height=8.6, corner_radius=0.4, stroke_color=CY, stroke_width=4, fill_color="#06223a", fill_opacity=0.55).move_to([0, top - 0.2, 0])
        grid = VGroup(*[Line([-3.6, y, 0], [3.6, y, 0], stroke_color=CY, stroke_width=1, stroke_opacity=0.18) for y in np.arange(top - 4.2, top + 4.0, 0.4)])
        sk = skull().move_to([0, top + 2.5, 0])
        vs = column().next_to(sk, DOWN, buff=0.35)
        labels = VGroup(*[Text(f"C{i+1}", font=FONT, weight=BOLD, color=CY).scale(0.32).next_to(v, LEFT, buff=0.75) for i, v in enumerate(vs)])
        self.play(FadeIn(frame, scale=0.9), Create(grid), run_time=0.35)
        self.play(Create(sk), run_time=0.45)
        self.play(LaggedStart(*[FadeIn(v, shift=DOWN * 0.25) for v in vs], lag_ratio=0.35), LaggedStart(*[FadeIn(l) for l in labels], lag_ratio=0.35), run_time=2.2)
        count = Text("7", font=FONT, weight=HEAVY, color=YELLOW).scale(1.1).next_to(vs, RIGHT, buff=0.8)
        self.play(FadeIn(count, scale=1.6), run_time=0.3)
        self.wait(0.9)   # -> 4.2 s
        # five out of line: C2..C6 slide sideways (alternating), yellow arrows show the push
        moved = [1, 2, 3, 4, 5]
        arrows, anims = VGroup(), []
        for k, i in enumerate(moved):
            d = 0.55 if k % 2 == 0 else -0.45
            anims.append(vs[i].animate.shift(RIGHT * d).rotate(0.12 * (1 if d > 0 else -1)).set_stroke(YELLOW).set_fill(YELLOW, 0.2))
            arrows.add(Arrow(vs[i].get_center() + LEFT * d * 3.2, vs[i].get_center() + LEFT * d * 1.4, color=YELLOW, stroke_width=8, buff=0, max_tip_length_to_length_ratio=0.35))
        self.play(FadeOut(count), LaggedStart(*[GrowArrow(a) for a in arrows], lag_ratio=0.25), run_time=0.8)
        self.play(LaggedStart(*anims, lag_ratio=0.2), run_time=1.2)
        five = Text("5 out of line", font=FONT, weight=HEAVY, color=YELLOW).scale(0.55).move_to([0, top - 4.3, 0])
        self.play(FadeIn(five, shift=UP * 0.2), FadeOut(arrows), run_time=0.4)
        self.wait(0.3)   # -> 6.9 s
        # one cracked in two (C2): split + red zig-zag
        v = vs[1]
        c = v.get_center()
        zig = VMobject(stroke_color=RED, stroke_width=9).set_points_as_corners([c + [-1.0, 0.3, 0], c + [-0.4, -0.05, 0], c + [0.0, 0.18, 0], c + [0.45, -0.12, 0], c + [1.05, 0.2, 0]])
        self.play(Create(zig), v.animate.set_stroke(RED).set_fill(RED, 0.25), Flash(c, color=RED, line_length=0.5, flash_radius=1.2), run_time=0.45)
        upper, lower = v.copy(), v.copy()
        self.remove(v)
        self.add(upper, lower)
        self.play(upper.animate.shift(UP * 0.12 + LEFT * 0.12), lower.animate.shift(DOWN * 0.12 + RIGHT * 0.12), run_time=0.3)
        self.play(FadeOut(five), run_time=0.25)   # -> 7.9 s
        # one more knock: whole column pulses red
        warn = Text("ONE MORE KNOCK...", font=FONT, weight=HEAVY, color=RED).scale(0.62).move_to([0, top - 4.3, 0])
        everything = VGroup(sk, *[x for x in vs if x is not v], upper, lower, zig)
        self.play(FadeIn(warn, scale=1.3), everything.animate.set_stroke(RED), frame.animate.set_stroke(RED), run_time=0.35)
        for _ in range(2):
            self.play(everything.animate.scale(1.04), run_time=0.22)
            self.play(everything.animate.scale(1 / 1.04), run_time=0.22)
        self.wait(0.3)
        self.play(FadeOut(VGroup(frame, grid, everything, warn, labels)), run_time=0.3)

class Film(Scene):
    def construct(self):
        box = RoundedRectangle(width=7.8, height=10.4, corner_radius=0.25, stroke_color="#cfd6e0", stroke_width=10, fill_color="#e9f2ff", fill_opacity=1).move_to([0, 2.4, 0])
        film = Rectangle(width=6.9, height=9.4, stroke_width=0, fill_color="#0d1420", fill_opacity=1).move_to(box)
        clip = RoundedRectangle(width=1.6, height=0.45, corner_radius=0.08, stroke_width=0, fill_color="#8a95a6", fill_opacity=1).next_to(film, UP, buff=-0.2)
        col = "#e8f1ff"
        sk = skull(col).scale(1.05).move_to(film.get_center() + UP * 2.6)
        vs = column(col, 0.35).next_to(sk, DOWN, buff=0.3)
        for k, i in enumerate([1, 2, 3, 4, 5]): vs[i].shift(RIGHT * (0.45 if k % 2 == 0 else -0.38)).rotate(0.1 if k % 2 == 0 else -0.1)
        c = vs[1].get_center()
        zig = VMobject(stroke_color=col, stroke_width=7).set_points_as_corners([c + [-1.0, 0.25, 0], c + [-0.4, -0.05, 0], c + [0.0, 0.16, 0], c + [0.45, -0.1, 0], c + [1.05, 0.18, 0]])
        tag = Text("TRAUTMANN  ·  MAY 1956", font=FONT, weight=BOLD, color="#9fb0c8").scale(0.32).move_to(film.get_bottom() + UP * 0.45)
        allf = VGroup(box, film, clip, sk, vs, zig, tag)
        allf.shift(DOWN * 14)
        self.add(allf)
        self.play(allf.animate.shift(UP * 14), run_time=0.55, rate_func=rate_functions.ease_out_back)
        self.wait(0.95)    # "an X-ray." -> 1.5 s
        ring = Circle(1.35, stroke_color=RED, stroke_width=12).move_to(c)
        self.play(Create(ring), run_time=0.45)
        self.wait(0.3)     # "Broken neck." at ~2.35 s
        stamp = VGroup(RoundedRectangle(width=6.4, height=1.5, corner_radius=0.15, stroke_color=RED, stroke_width=14, fill_color=RED, fill_opacity=0.12),
                       Text("BROKEN NECK", font=FONT, weight=HEAVY, color=RED).scale(1.0)).rotate(0.18).move_to(film.get_center() + DOWN * 2.6)
        self.play(FadeIn(stamp, scale=2.2), run_time=0.18, rate_func=rate_functions.rush_into)
        self.wait(1.0)
        self.play(FadeOut(VGroup(allf, ring, stamp)), run_time=0.25)
