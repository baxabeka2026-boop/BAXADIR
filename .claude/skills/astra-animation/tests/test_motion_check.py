"""Run with: python -B tests/test_motion_check.py. Each fault is planted, then the clean twin must pass."""
import copy
import math
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from motion_check import check, project

smooth = lambda x: (lambda u: u * u * (3 - 2 * u))(max(0, min(1, x)))


def film():
    """Push in, then track a carried item sideways, then settle."""
    rows = []
    for f in range(301):
        go = smooth((f - 90) / 120)
        x = -2 + 4 * go
        z = 8 - 2 * smooth(f / 90) + 1.5 * smooth((f - 210) / 90)
        hero = [x, 1 + math.sin(math.pi * go), 0]
        rows.append(dict(f=f, eye=[x * .8, 1.6, z], target=[x * .8, 1.2, 0], fov=34, hero=hero,
                         item=[x + .2, hero[1], .3],
                         item_axes=[[1, 0, 0], [0, 1, 0], [0, 0, 1]], grips=[[x + .4, hero[1], .3], [x, hero[1], .3]]))
    return dict(fps=60, size=[1920, 1080], frames=rows, item_size=.5,
                world={"mug": [0, .3, .5], "wall": [0, 1, -4]},
                spans=dict(carry=[60, 230], journey=[90, 210], result=[203, 239], brand=[240, 300]))


class MotionCheck(unittest.TestCase):
    def flagged(self, data, text, **kw):
        flags = check(data, **kw)["flags"]
        self.assertTrue(any(text in x for x in flags), flags)

    def test_clean_film_passes(self):
        r = check(film())
        self.assertEqual((r["flags"], r["not_checked"]), ([], []))

    def test_projection(self):
        s = dict(eye=[0, 0, 5], target=[0, 0, 0], fov=90)
        self.assertAlmostEqual(project(s, [5 * 16 / 9, 0, 0], 16 / 9)[0], .5)
        self.assertIsNone(project(s, [0, 0, 6], 16 / 9))

    def test_camera_velocity_break(self):
        d = film()
        for s in d["frames"][150:]:
            s["eye"][0] += .03 * (s["f"] - 150)
        self.flagged(d, "camera path")

    def test_one_frame_hero_pop_unless_it_is_a_contact(self):
        d = film()
        d["frames"][140]["hero"][1] += .1
        self.flagged(d, "hero on screen")
        d["contacts"] = [140]
        self.assertFalse(any("hero on screen" in x for x in check(d)["flags"]))

    def test_grip_slip(self):
        d = film()
        for s in d["frames"][200:]:
            s["item"][1] += .1
        self.flagged(d, "Grip 0 slides")

    def test_turning_the_whole_carrier_is_not_a_slip(self):
        d = film()
        for s in d["frames"]:
            a = s["f"] * .02
            turn = lambda v: [v[0] * math.cos(a) - v[1] * math.sin(a), v[0] * math.sin(a) + v[1] * math.cos(a), v[2]]
            s["grips"] = [[p + q for p, q in zip(s["item"], turn(o))] for o in ([.2, 0, 0], [-.2, 0, 0])]
            s["item_axes"] = [turn(v) for v in s["item_axes"]]
        self.assertFalse(any("Grip" in x for x in check(d)["flags"]))

    def test_camera_locked_to_the_traveller_hovers(self):
        d = film()
        d["world"] = {"skyline": [0, 1, -300]}
        self.flagged(d, "hovering")

    def test_missing_ending_and_single_grammar(self):
        d = film()
        del d["spans"]["brand"]
        for s in d["frames"]:
            s["eye"][2] = 6
        self.flagged(d, "lands on the brand")
        self.flagged(d, "One camera grammar")
        self.assertEqual(check(d, shot=True)["flags"], [])

    def test_unmeasured_is_reported_not_passed(self):
        d = film()
        del d["world"], d["spans"]["carry"]
        self.assertEqual(len(check(d)["not_checked"]), 2)

    def test_refuses_gaps_and_bad_spans(self):
        d = film()
        bad = copy.deepcopy(d)
        del bad["frames"][5]
        self.assertRaises(ValueError, check, bad)
        d["spans"]["brand"] = [240, 900]
        self.assertRaises(ValueError, check, d)


if __name__ == "__main__":
    unittest.main()
