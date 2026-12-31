"""Who and what waits on the road: snowmen, penguins, gifts, heaps of snow, a ramp, stars and the family."""
import math

from kit import materials as m
from kit import shapes as s
from models import road_shapes as r
from models import road_woods as w


def snowman_body():
    white, coal = m.snow(), m.clay('ink', 0.6, 0)
    parts = [r.lump('base', (0.86, 0.82, 1.18), white, (0, 0, 0), 4, 0.06, 16), s.ball('chest', 0.56, (0, 0, 1.42), white, (1, 0.96, 0.92), detail=14)]
    for z, y in ((1.24, -0.53), (1.5, -0.53), (0.82, -0.75)):
        parts.append(s.ball('button', 0.06, (0, y, z), coal, detail=6))
    for side in (-1, 1):
        arm = [(side * 0.46, 0, 1.5), (side * 0.84, -0.08, 1.72), (side * 1.16, -0.1, 2.08)]
        parts.append(s.tube('arm', arm, 0.045, m.clay('wood_dark'), sides=1))
        parts.append(s.tube('twig', [(side * 0.98, -0.09, 1.88), (side * 1.24, -0.18, 1.94)], 0.03, m.clay('wood_dark'), sides=1))
    parts.append(s.ring('scarf', 0.4, 0.12, (0, 0, 1.86), r.key(0), sides=14))
    parts.append(s.box('scarf_end', (0.2, 0.09, 0.62), (0.24, -0.47, 1.6), r.key(0), 0.03, (0.14, 0.12, 0)))
    return parts


def snowman_head():
    """The middle of the head is the origin, so it can fly and spin."""
    white, coal = m.snow(), m.clay('ink', 0.6, 0)
    parts = [s.ball('head', 0.44, (0, 0, 0), white, (1, 0.97, 0.95), detail=16), s.cylinder('nose', 0.085, 0.46, (0, -0.6, -0.02), m.clay('carrot'), 0.0, (math.pi / 2, 0, 0), top=0.012, sides=8)]
    for side in (-1, 1):
        parts.append(s.ball('eye', 0.062, (side * 0.16, -0.39, 0.13), coal, detail=8))
        parts.append(s.ball('cheek', 0.075, (side * 0.27, -0.33, -0.05), m.clay('#f0a9a4'), (1, 0.4, 0.8), detail=8))
    for i in range(5):
        a = (i - 2) * 0.34
        parts.append(s.ball('smile', 0.03, (math.sin(a) * 0.24, -0.4 + abs(i - 2) * 0.012, -0.13 - math.cos(a) * 0.08), coal, detail=6))
    parts += [s.cylinder('brim', 0.46, 0.07, (0.05, 0.03, 0.36), r.key(1), 0.0, (0.1, 0.16, 0), sides=14), s.cylinder('hat', 0.3, 0.42, (0.09, 0.05, 0.58), r.key(1), 0.03, (0.1, 0.16, 0), top=0.32, sides=14),
              s.cylinder('ribbon', 0.315, 0.11, (0.062, 0.035, 0.44), r.key(0), 0.0, (0.1, 0.16, 0), top=0.318, sides=14)]
    return parts


def penguin():
    """Walks towards -Y. Wings are separate."""
    coat, belly, beak = m.clay('#2c3a66', 0.6), m.clay('#fbf3e4', 0.6), m.clay('carrot')
    parts = [s.ball('body', 0.42, (0, 0, 0.5), coat, (1, 0.92, 1.16), detail=16), s.ball('belly', 0.36, (0, -0.1, 0.46), belly, (0.95, 0.9, 1.12), detail=14),
             s.ball('head', 0.32, (0, -0.02, 1.02), coat, (1, 0.96, 0.95), detail=16), s.cylinder('beak', 0.085, 0.2, (0, -0.38, 0.98), beak, 0.0, (math.pi / 2, 0, 0), top=0.01, sides=7)]
    for side in (-1, 1):
        parts += [s.ball('face', 0.17, (side * 0.115, -0.18, 1.05), belly, (0.95, 0.85, 1.1), detail=10), s.ball('eye', 0.045, (side * 0.13, -0.318, 1.09), m.clay('ink', 0.3, 0), detail=8),
                  s.ball('foot', 0.15, (side * 0.17, -0.12, 0.05), beak, (0.9, 1.35, 0.42), detail=8)]
    parts += [s.ring('scarf', 0.27, 0.085, (0, 0, 0.8), r.key(0), sides=12), s.box('end', (0.15, 0.07, 0.34), (0.2, -0.3, 0.62), r.key(0), 0.0, (0.2, 0.15, 0)),
              s.ball('hat', 0.26, (0, 0.03, 1.19), r.key(1), (1, 1, 0.8), detail=12), s.ball('pompom', 0.085, (0, 0.04, 1.43), m.clay('cream'), detail=8)]
    return parts


def wing():
    """Hangs from the origin on the +X side."""
    return [s.ball('wing', 0.3, (0.05, 0, -0.24), m.clay('#24305a', 0.6), (0.26, 0.6, 1.0), detail=10)]


def person():
    """A wooden peg doll in a warm coat, arms up with joy. Looks to -Y."""
    skin, mitten = m.clay('#e9b48c', 0.7), m.clay('cream')
    parts = [s.cylinder('coat', 0.4, 0.86, (0, 0, 0.45), r.key(0), 0.08, top=0.22, sides=14), s.ball('head', 0.29, (0, 0, 1.12), skin, detail=14),
             s.ring('scarf', 0.2, 0.085, (0, 0, 0.88), m.clay('cream'), sides=12), s.ball('hat', 0.3, (0, 0.035, 1.21), r.key(1), (1.02, 1, 0.86), detail=12),
             s.ball('pompom', 0.1, (0, 0.05, 1.5), m.clay('cream'), detail=8), s.ball('nose', 0.045, (0, -0.29, 1.1), m.clay('#dd9a78'), detail=6)]
    for side in (-1, 1):
        parts += [s.ball('eye', 0.035, (side * 0.1, -0.265, 1.17), m.clay('ink', 0.3, 0), detail=6), s.ball('cheek', 0.05, (side * 0.17, -0.225, 1.07), m.clay('coral'), (1, 0.4, 0.8), detail=6),
                  s.tube('arm', [(side * 0.2, 0, 0.74), (side * 0.42, -0.04, 0.98), (side * 0.5, -0.05, 1.24)], 0.085, r.key(0), sides=1), s.ball('mitten', 0.11, (side * 0.51, -0.05, 1.32), mitten, detail=8)]
    return parts


def surprise():
    """A gift standing on the road, in any colours."""
    parts = [s.box('box', (0.95, 0.95, 0.8), (0, 0, 0.4), r.key(0), 0.03), s.box('lid', (1.06, 1.06, 0.22), (0, 0, 0.84), r.key(0), 0.03)]
    for wide, deep in ((0.98, 0.2), (0.2, 0.98)):
        parts.append(s.box('band', (wide, deep, 0.78), (0, 0, 0.4), r.key(1), 0.0))
        parts.append(s.box('band', (wide + 0.1 if wide > 0.5 else wide, deep + 0.1 if deep > 0.5 else deep, 0.25), (0, 0, 0.84), r.key(1), 0.0))
    from models.road_riders import bow
    return parts + bow(0.94, 0.66, r.key(1), r.key(1))


def heap():
    white = m.snow()
    return [r.lump('heap', (1.25, 0.85, 0.72), white, (0, 0, 0), 2.2, 0.22, 14), r.lump('heap', (0.7, 0.6, 0.56), white, (0.75, -0.2, 0), 5.0, 0.2, 10), r.lump('heap', (0.6, 0.5, 0.42), white, (-0.85, -0.15, 0), 7.0, 0.2, 10)]


def ramp():
    """A plank over a wedge of snow. The car comes from -Y and leaves at +Y."""
    white, red, cream = m.snow(), m.clay('berry'), m.clay('cream')
    parts = [r.lump('side', (0.55, 1.25, 0.62), white, (x, 0.7, 0), x + 5, 0.2, 10) for x in (-1.45, 1.45)]
    parts.append(s.box('wedge', (2.3, 0.8, 0.86), (0, 1.1, 0.4), white, 0.05))
    tilt = math.atan2(1.0, 3.2)
    for i in range(6):
        t = (i + 0.5) / 6
        parts.append(s.box('plank', (2.5, 0.54, 0.12), (0, -1.65 + 3.2 * t, 0.06 + 1.0 * t), red if i % 2 == 0 else cream, 0.02, (tilt, 0, 0)))
    for side in (-1, 1):
        parts.append(s.box('post', (0.14, 0.14, 1.5), (side * 1.42, 1.35, 0.75), m.clay('wood'), 0.0))
        parts.append(s.ball('light', 0.2, (side * 1.42, 1.35, 1.62), m.glow('#ff8a5c', 8), detail=8))
    return parts


def gold_star():
    return [w.star(0.5, 0.26, m.clay('#ffc233', 0.4, 0))]
