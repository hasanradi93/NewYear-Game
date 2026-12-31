"""The turning tiles: a wooden tray with a cushion of snow and a path of stones. One tile is one unit wide.

Seen from above, arm N looks to +Y (away from the player) and E to +X. Heights: 0 is the wooden rim.
"""
import math
import random

from kit import materials as m
from kit import shapes as s
from models import box_forms as f
from models import box_paint as paint
from models import nature

ARMS = {'straight': 'NS', 'curve': 'NE', 'tee': 'WNE', 'cross': 'NESW', 'end': 'N'}
WAY = {'N': (0, 1), 'E': (1, 0), 'S': (0, -1), 'W': (-1, 0)}
HALF, WIDE = 0.475, 0.158
LANTERNS = {'straight': [(0.3, 0.02)], 'curve': [(-0.15, -0.15)], 'tee': [(0.02, -0.3)], 'cross': [(-0.31, -0.31), (0.31, 0.31)]}


def _away(kind, x, y):
    """Distance from the middle line of the path, or from the round stage."""
    if kind == 'curve':
        return abs(math.hypot(x - 0.5, y - 0.5) - 0.5)
    lines = []
    for arm in ARMS[kind]:
        dx, dy = WAY[arm]
        along = min(0.5, max(0.0, x * dx + y * dy))
        lines.append(math.hypot(x - dx * along, y - dy * along))
    if kind == 'end':
        lines.append(max(0.0, math.hypot(x, y) - 0.385 + WIDE))
    return min(lines)


def tray():
    """The wooden frame that shows: this piece can be turned."""
    profile = [(-0.03, -0.3), (0, -0.27), (0, -0.05), (-0.012, -0.012), (-0.035, 0.0), (-0.058, -0.012), (-0.068, -0.05)]
    maple, oak = paint.wood(paint.MAPLE), paint.wood(paint.OAK)
    return [f.turned_frame('tray', HALF, HALF, 0.15, profile, [maple, oak], lambda row, _: 1 if row < 2 else 0, corner=4, caps=(True, False))]


def _groove(away):
    """1 on the path, 0 on the untouched snow."""
    t = min(1.0, max(0.0, (away - WIDE + 0.02) / 0.09))
    return 1 - t * t * (3 - 2 * t)


def cushion(kind, steps, seed=0):
    def height(x, y, edge):
        bumps = 0.012 * math.sin(x * 9 + seed) * math.cos(y * 8 - seed * 2)
        dent = _groove(_away(kind, x, y)) if kind else 0
        full = 0.062 + bumps
        return -0.045 + (full * (1 - dent) + 0.016 * dent) * (0.25 + 0.75 * edge) + 0.02 * edge
    return f.pillow('cushion', HALF - 0.05, 0.11, height, steps, m.snow())


def _straight_stones(arm, spots, stone, rng, half=0.125):
    dx, dy = WAY[arm]
    stones = []
    for along, long in spots:
        w, a = half + rng.uniform(-0.012, 0.01), rng.uniform(-0.05, 0.05)
        c, d = math.cos(a), math.sin(a)
        points = [(u * c - v * d, along + u * d + v * c) for u, v in ((-w, -long), (w, -long), (w, long), (-w, long))]
        points = [(x * dy + y * dx, y * dy - x * dx) for x, y in points]
        stones.append(f.slab('stone', points, 0.012 + rng.uniform(-0.004, 0.004), 0.05, stone))
    return stones


def stones(kind, lit=False):
    rng, stone = random.Random(len(kind)), paint.stone(lit)
    if kind == 'curve':
        parts = []
        for i in range(4):
            a0, a1 = (math.pi + (i + t) / 4 * math.pi / 2 for t in (0.07, 0.93))
            near, far = 0.5 - 0.122, 0.5 + 0.122
            points = [(0.5 + math.cos(a) * r, 0.5 + math.sin(a) * r) for a, r in ((a0, near), (a0, far), (a1, far), (a1, near))]
            parts.append(f.slab('stone', points, 0.012, 0.05, stone))
        return parts
    if kind == 'straight':
        return _straight_stones('N', [(i * 0.2 - 0.4, 0.088) for i in range(5)], stone, rng)
    if kind == 'end':
        return _straight_stones('N', [(0.425, 0.066)], stone, rng)
    middle = f.slab('stone', [(-0.12, -0.12), (0.12, -0.12), (0.12, 0.12), (-0.12, 0.12)], 0.012, 0.05, stone)
    return [middle] + [part for arm in ARMS[kind] for part in _straight_stones(arm, [(0.228, 0.086), (0.413, 0.078)], stone, rng)]


def lantern(at, lit=False, size=1.0):
    """A round garden lantern. The player looks down on it, so the whole globe shines and only a dab of snow lies on it."""
    iron, brass, x, y = m.clay('#46558f', 0.45), m.metal('gold', 0.3), at[0], at[1]
    z = 0.01
    return [s.cylinder('foot', 0.048 * size, 0.045, (x, y, z + 0.018), iron, 0, sides=9, top=0.027 * size),
            s.cylinder('pole', 0.019 * size, 0.13 * size, (x, y, z + 0.085 * size), iron, 0, sides=6),
            s.cylinder('cup', 0.03 * size, 0.045 * size, (x, y, z + 0.155 * size), brass, 0, sides=10, top=0.064 * size),
            s.ball('globe', 0.079 * size, (x, y, z + 0.225 * size), paint.lamp(lit), (1, 1, 0.96), detail=12),
            f.lump('cap', (0.045 * size, 0.045 * size, 0.034 * size), m.snow(), (x, y + 0.006, z + 0.288 * size), 2, 0.08, 8)]


def _turntable():
    """The round stage for the fox and the gift, with a ring of brass."""
    def round_(radius, z):
        return [(math.cos(i / 28 * math.tau) * radius, math.sin(i / 28 * math.tau) * radius, z) for i in range(28)]
    oak, brass, felt = paint.wood(paint.MAPLE), m.metal(), paint.fur('#8f1d33')
    rings = [round_(r, z) for r, z in ((0.365, -0.05), (0.365, 0.0), (0.352, 0.018), (0.33, 0.024), (0.318, 0.031), (0.298, 0.031), (0.288, 0.024), (0.2, 0.024), (0.1, 0.024), (0.0, 0.024))]
    star = nature.star((0, 0, 0.026), 0.115, brass, 0.14, (0, 0, 0))
    return [f.skin('table', rings, [oak, brass, felt], lambda row, _: 2 if row > 5 else 1 if row in (3, 4, 5) else 0), star]


def tile(kind, lit=False, steps=15):
    """All pieces of one path tile."""
    parts = tray() + [cushion(kind, steps, len(kind))] + stones(kind, lit)
    if kind == 'end':
        return parts + _turntable()
    for spot in LANTERNS[kind]:
        parts += lantern(spot, lit, 1.22)
    if kind == 'curve':
        parts.append(f.lump('heap', (0.075, 0.065, 0.06), m.snow(), (0.32, 0.31, 0.0), 3))
    if kind == 'straight':
        parts += [f.lump('heap', (0.07, 0.1, 0.055), m.snow(), (-0.31, -0.2, 0.0), 5), f.lump('rock', (0.045, 0.05, 0.05), m.clay('stone'), (-0.3, 0.16, 0.0), 2, 0.3, 7)]
    if kind == 'tee':
        parts.append(f.lump('heap', (0.1, 0.07, 0.06), m.snow(), (-0.26, -0.3, 0.0), 4))
    return parts


def meadow(steps=16, seed=1):
    """The untouched ground below pines, cabins and snowmen. No wooden rim: it does not turn."""
    profile = [(-0.03, -0.3), (0, -0.27), (0.004, -0.06), (-0.012, -0.03)]
    side = f.turned_frame('bank', HALF, HALF, 0.15, profile, [m.snow('#d9e4fb')], corner=4, caps=(True, False))

    def height(x, y, edge):
        return -0.05 + 0.105 * edge + 0.02 * math.sin(x * 7 + seed) * math.cos(y * 6 - seed) * edge
    return [side, f.pillow('snow', HALF - 0.008, 0.142, height, steps, m.snow())]
