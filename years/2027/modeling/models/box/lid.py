"""The lid, standing open. Its inside is a paper theatre: a winter night with a village, mountains and a moon.

Built upright: x is the width, z the height above the hinge, and the player looks along +Y at the picture.
"""
import math

from kit import materials as m
from kit import shapes as s
from models.box import forms as f
from models.box import garden as box_garden
from models.box import paint
from models.village import nature
from models.box.case import HEIGHT, INNER, WALL, moulding

DEEP = 0.27


def _snowflake(radius, thick, z, material):
    parts = []
    for i in range(6):
        a = i / 6 * math.tau

        def spot(r, turn=0.0, base=0.0):
            return (math.cos(a) * base + math.cos(a + turn) * r, math.sin(a) * base + math.sin(a + turn) * r, z)
        parts += [s.tube('ray', [spot(0), spot(radius)], thick, material), s.ball('tip', thick * 1.9, spot(radius), material, detail=7)]
        for base, long in ((0.5, 0.34), (0.75, 0.2)):
            for turn in (-0.95, 0.95):
                parts.append(s.tube('twig', [spot(0, 0, radius * base), spot(radius * long, turn, radius * base)], thick * 0.8, material))
    return parts


def frame():
    """Built lying on the box, then opened."""
    brass = m.metal()
    wood = [paint.wood(paint.WALNUT, 'x'), paint.wood(paint.WALNUT, 'y'), paint.wood(paint.OAK), brass]
    profile = [(0.0, DEEP, 2), (0.0, 0.05, 2), (0.012, 0.014, 2), (0.05, 0.0, 0), (0.115, -0.004, 3), (0.13, -0.012, 3), (0.165, -0.012, 3), (0.18, -0.004, 0),
               (0.25, 0.0, 0), (0.288, 0.016, 0), (0.3, 0.05, 0), (0.29, 0.11, 2), (0.262, 0.13, 0), (0.25, 0.17, 0), (0.25, 0.25, 0), (0.28, 0.29, 0), (0.28, 0.32, 0),
               (0.22, 0.37, 0), (0.05, 0.39, 2), (0.0, 0.385, 2), (-0.04, 0.36, 3), (-0.06, 0.352, 3), (-0.09, 0.352, 0), (-0.12, 0.352, 0)]
    parts = [moulding('lid', INNER, INNER, [(out, z) for out, z, _ in profile], [kind for *_, kind in profile], wood, caps=(False, True))]
    handle = s.group('lid', parts, (0, 0, HEIGHT / 2))
    handle.rotation_euler = (-math.pi / 2, 0, 0)
    return [handle]


def _ridge(name, y, thick, heights, body, crest, low=0.2, wide=2.12):
    """One layer of cut paper with a snowy edge."""
    count = len(heights)
    spots = [(-wide + 2 * wide * i / (count - 1), high) for i, high in enumerate(heights)]
    rows = [[(x, y, low) for x, _ in spots], [(x, y, max(low, (h + low) / 2)) for x, h in spots], [(x, y, h - 0.09) for x, h in spots],
            [(x, y + 0.012, h - 0.02) for x, h in spots], [(x, y + thick * 0.5, h) for x, h in spots], [(x, y + thick, h - 0.02) for x, h in spots]]
    return f.skin(name, rows, [body, crest], lambda row, _: 1 if row > 1 else 0, closed=False)


def _wave(count, base, *waves):
    return [base + sum(a * math.sin(i / (count - 1) * math.tau * k + p) for a, k, p in waves) for i in range(count)]


def _peaks(count, base, peaks):
    values = []
    for i in range(count):
        x = -2.12 + 4.24 * i / (count - 1)
        values.append(base + max(high * max(0.0, 1 - abs(x - at) / wide) ** 0.9 for at, high, wide in peaks))
    return values


def _house(x, y, z, size, wall, roof):
    w, h = size, size * 0.72
    parts = [s.box('house', (w, 0.1, h), (x, y, z + h / 2), m.clay(wall), 0), s.prism('gable', w, 0.1, w * 0.5, (x, y, z + h), m.clay(wall), 0)]
    for side in (-1, 1):
        parts.append(s.box('roof', (w * 0.82, 0.16, 0.045), (x + side * w * 0.29, y - 0.01, z + h + w * 0.25), m.snow() if roof is None else m.clay(roof), 0.008, (0, side * 0.785, 0)))
        parts.append(s.box('snow', (w * 0.74, 0.17, 0.04), (x + side * w * 0.31, y - 0.012, z + h + w * 0.29), m.snow(), 0.01, (0, side * 0.785, 0)))
        parts.append(s.box('window', (w * 0.22, 0.02, h * 0.36), (x + side * w * 0.23, y - 0.055, z + h * 0.5), m.glow('#ffb45c', 7), 0))
    return parts + [s.box('window', (w * 0.2, 0.02, w * 0.18), (x, y - 0.055, z + h + w * 0.14), m.glow('#ffb45c', 7), 0)]


def theatre(moon=False):
    snowy = m.snow()
    parts = [f.skin('sky', [[(x, DEEP - 0.01, z) for x in (-2.12, -1, 0, 1, 2.12)] for z in (0.05, 1.0, 1.9, 2.5, 3.1, HEIGHT - 0.2)], [paint.sky('#1d2f78')], closed=False)]
    parts.append(_ridge('peaks', 0.19, 0.05, _peaks(43, 0.9, ((-1.35, 1.02, 0.95), (-0.42, 0.62, 0.8), (0.5, 0.78, 0.8), (1.55, 1.12, 1.0))), m.clay('#5468bd', 0.8, 0), m.clay('#b9caf4', 0.7, 0)))
    parts.append(_ridge('hills', 0.1, 0.06, _wave(35, 0.92, (0.13, 1, 0.6), (0.06, 2.3, 1.4)), m.clay('#7f97de', 0.8, 0), snowy))
    parts.append(_ridge('bank', -0.02, 0.09, _wave(35, 0.56, (0.1, 1, 2.6), (0.045, 2.6, 0.4)), m.clay('#a9bdea', 0.8, 0), snowy))
    parts += _house(-0.32, 0.06, 0.83, 0.32, 'coral', 'berry_dark') + _house(0.09, 0.05, 0.86, 0.27, 'mint', 'plum') + _house(0.42, 0.07, 0.93, 0.24, 'mustard', 'berry_dark')
    for x, y, z, high, seed in ((-1.93, -0.02, 0.45, 1.25, 1), (1.95, -0.02, 0.42, 1.4, 2), (-1.78, 0.07, 0.8, 0.7, 3), (1.76, 0.07, 0.76, 0.6, 4), (0.0, -0.01, 0.42, 0.42, 5)):
        parts += [_thin(part) for part in box_garden.fir((x, y + 0.05, z), high, seed, 3, 0.3, 6)]
    if moon:  # the game paints its own moon, so it stays round when the box grows
        parts.append(s.ball('moon', 0.33, (1.18, 0.2, HEIGHT - 0.95), m.glow('#fff0c8', 2.2), (1, 0.3, 1), detail=22))
    return parts


def _thin(part):
    """Trees of the paper theatre are flat, so they fit into the lid."""
    part.scale.y = 0.42
    return part


def hinges():
    brass, parts = m.metal('gold', 0.3), []
    for side in (-1, 1):
        parts += [s.cylinder('barrel', 0.055, 0.4, (side * 1.95, WALL * 0.1, 0.0), brass, 0, (0, math.pi / 2, 0), sides=10)]
    return parts


def emblem():
    """Brass inlay for the middle of the closed lid: a snowflake in a ring, with small stars. It looks up.

    The game places it by itself, because everything else on the lid stretches when the box grows.
    """
    brass = m.metal('gold', 0.3)
    parts = _snowflake(0.7, 0.026, 0, brass) + [s.ring('halo', 0.94, 0.024, (0, 0, 0), brass, sides=40), s.ring('line', 0.85, 0.01, (0, 0, 0), brass, sides=28)]
    parts.append(s.ball('heart', 0.075, (0, 0, 0), brass, (1, 1, 0.55), detail=12))
    for i in range(6):
        a = (i + 0.5) / 6 * math.tau
        parts.append(nature.star((math.cos(a) * 0.62, math.sin(a) * 0.62, 0), 0.075, brass, 0.4, (0, 0, a - math.pi / 2)))
    return parts


def lid(moon=False):
    return frame() + theatre(moon) + hinges()
