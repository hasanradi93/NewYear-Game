"""The five things the storm took from the snowman. Each one can be worn, or lie in the snow."""
import math

from mathutils import Vector

from kit import materials as m
from kit import shapes as s
from models.village import nature
from models.snowman import forms as f

FELT = '#2d3560'
WOOL = ('berry', 'berry', 'cream')
MITTEN = '#2b8f9c'


def hat(at=(0, 0, 0), rot=(0, 0, 0), size=1.0):
    """A slightly crooked top hat with a red band. Its place is the middle of the brim."""
    felt = m.clay(FELT, 0.8, 0.2)
    crown = [(0.0, 0.90), (0.40, 0.92), (0.56, 0.90), (0.60, 0.84), (0.56, 0.52), (0.515, 0.16), (0.54, 0.07), (0.70, 0.035),
             (0.88, 0.085), (0.955, 0.13), (0.965, 0.085), (0.88, 0.01), (0.68, -0.045), (0.45, -0.05), (0.0, -0.05)]
    band = [(0.50, 0.09), (0.548, 0.10), (0.562, 0.16), (0.578, 0.30), (0.562, 0.325), (0.50, 0.33)]
    parts = [f.lathe('hat', crown, felt, bend=0.09), f.lathe('band', band, m.clay('berry', 0.55), bend=0.09)]
    parts.append(nature.star((-0.26, -0.515, 0.215), 0.125, m.metal('gold', 0.3), 0.3, (math.pi / 2, 0, -0.45)))
    handle = s.group('hat', parts, at, 0, size)
    handle.rotation_euler = rot
    return handle


def carrot(at=(0, 0, 0), rot=(0, 0, 0), length=0.8, thick=0.17, leaves=False):
    """The nose. It starts at its place and points along +X."""
    profile = [(0.0, -0.03), (thick * 0.7, -0.028), (thick, 0.02)]
    rows = 44
    for i in range(1, rows):
        t = i / rows
        ring = 0.055 * math.exp(-((t * 6.4 + 0.35) % 1 - 0.5) ** 2 / 0.012) * (1 - t)
        profile.append((thick * ((1 - t) ** 0.72 * 0.94 + 0.03) * (1 - ring), t * length))
    profile += [(thick * 0.10, length), (0.0, length + 0.015)]
    root = f.lathe('carrot', profile, m.clay('#f06a10', 0.45, 0.2), sides=40, bend=0.16)
    root.rotation_euler = (0, math.pi / 2, 0)
    parts = [root]
    if leaves:
        green = m.clay('#5f9a3c', 0.6)
        for i in range(9):
            a = i / 9 * math.tau
            spread = 0.10 + 0.13 * (i % 3) / 2
            end = (-0.34 - 0.12 * ((i * 5) % 4) / 3, math.cos(a) * spread * 1.6, math.sin(a) * spread * 1.6 + 0.05)
            line = f.smooth_path([(0.0, 0, 0), (-0.14, end[1] * 0.35, end[2] * 0.35 + 0.02), end], 6)
            parts.append(s.tube('leaf', line, 0.02, green))
            for k in (0.45, 0.62, 0.8, 0.98):
                p = line[min(len(line) - 1, int(k * (len(line) - 1)))]
                for side in (-1, 1):
                    parts.append(s.ball('frond', 0.045 * (1.25 - k * 0.4), (p[0] - 0.01, p[1] + side * 0.035, p[2]), green, (1.5, 0.7, 0.4), (0, 0, side * 0.6), detail=12))
    handle = s.group('carrot', parts, at)
    handle.rotation_euler = rot
    return handle


def scarf_wrap(at=(0, 0, 0), radius=0.66):
    """The part around his neck."""
    ring = []
    for i in range(121):
        a = i / 120 * math.tau - math.pi / 2 + 0.9
        ring.append((math.cos(a) * radius * 1.1, math.sin(a) * radius, 0.05 * math.sin(a * 2 + 0.6) - 0.05 * math.sin(a)))
    lower = f.knitted('scarf', ring, 0.42, 0.26, WOOL, 0.17)
    knot = s.ball('knot', 0.24, (0.36, -radius - 0.09, -0.07), m.clay('berry', 0.85, 0.25), (1, 0.75, 1.05), (0, 0.3, 0), detail=32)
    return s.group('scarf', [lower, knot], at)


def _fringe(end, along, width, colour='cream'):
    parts = []
    for i in range(6):
        x = (i / 5 - 0.5) * width * 0.84
        tip = (end[0] + x * 1.1, end[1], end[2] - 0.16 - 0.02 * (i % 2))
        parts.append(s.tube('fringe', [(end[0] + x, end[1], end[2] + 0.03), tip], 0.028, m.clay(colour, 0.85)))
    return parts


def scarf_tail(at=(0, 0, 0), length=0.86, width=0.36):
    """The loose end that swings."""
    path = f.smooth_path([(0, 0, 0.05), (0.01, -0.05, -length * 0.35), (-0.02, -0.03, -length * 0.7), (0.02, -0.02, -length)], 16)
    band = f.knitted('tail', path, width, 0.13, WOOL, 0.13, lambda _i: Vector((1, 0, 0)), 6)
    return s.group('tail', [band] + _fringe((0.02, -0.02, -length), None, width), at)


def scarf_lying():
    """Dropped on the ground in one lazy loop."""
    path = f.smooth_path([(-0.98, -0.34, 0.06), (-0.55, -0.10, 0.07), (0.0, 0.16, 0.10), (0.46, 0.34, 0.09), (0.66, 0.02, 0.09),
                          (0.30, -0.24, 0.12), (-0.16, -0.02, 0.24), (-0.42, 0.32, 0.12), (-0.05, 0.52, 0.08), (0.58, 0.62, 0.06), (0.98, 0.44, 0.06)], 14)

    def flat(i):
        along = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]
        return Vector((-along.y, along.x, 0))
    parts = [f.knitted('scarf', path, 0.34, 0.12, WOOL, 0.15, flat, 6)]
    for end, before in ((path[0], path[2]), (path[-1], path[-3])):
        out = (end - before).normalized()
        side = Vector((-out.y, out.x, 0))
        for i in range(6):
            start = end + side * (i / 5 - 0.5) * 0.28 - out * 0.03
            parts.append(s.tube('fringe', [start, start + out * 0.17 + side * (i / 5 - 0.5) * 0.05 - Vector((0, 0, 0.03))], 0.026, m.clay('cream', 0.85)))
    return s.group('scarf', parts, rot=0.12)


def mitten(at=(0, 0, 0), rot=(0, 0, 0), size=1.0, thumb=1):
    """A puffy mitten. The wrist is its place, the fingers point along +X, the thumb up."""
    wool = m.clay(MITTEN, 0.85, 0.25)
    hand = f.melt([s.ball('palm', 0.30, (0.40, 0, 0), wool, (1.0, 0.68, 0.98), detail=40), s.ball('tips', 0.25, (0.60, 0, -0.01), wool, (1.0, 0.70, 0.98), detail=40),
                   s.ball('thumb', 0.125, (0.40, -0.05, 0.30 * thumb), wool, (0.95, 0.9, 1.5), (0, 0.5 * thumb, 0), detail=28)], 0.022, 8)
    ribs = lambda a: 1 + 0.045 * math.cos(a * 18)
    cuff = f.lathe('cuff', [(0.0, -0.05), (0.20, -0.05), (0.245, 0.0), (0.25, 0.10), (0.225, 0.17), (0.0, 0.17)], m.clay('cream', 0.85, 0.25), (0, 0, 0), (0, math.pi / 2, 0), 108, waves=ribs)
    cuff.scale = (1, 0.82, 1)
    heart = [s.ball('heart', 0.075, (0.47, -0.200, side * 0.046), m.clay('cream', 0.7, 0), (1.45, 0.35, 0.88), (0, side * 0.72, 0), detail=20) for side in (-1, 1)]
    handle = s.group('mitten', [hand, cuff] + heart, at, 0, size)
    handle.rotation_euler = rot
    return handle


def button(at=(0, 0, 0), rot=(math.pi / 2, 0, 0), radius=0.19):
    """A shiny coal button, sewn on with a cross."""
    coal = m.clay('#20263d', 0.25, 0.05)
    r = radius
    disc = f.lathe('button', [(0.0, 0.035), (r * 0.62, 0.035), (r * 0.74, 0.07), (r * 0.9, 0.08), (r, 0.045), (r, 0.0), (r * 0.9, -0.03), (0.0, -0.03)], coal, sides=48)
    parts = [disc]
    for turn in (math.pi / 4, -math.pi / 4):
        reach = r * 0.33
        x, y = math.cos(turn) * reach, math.sin(turn) * reach
        parts.append(s.tube('thread', [(-x, -y, 0.03), (-x * 0.5, -y * 0.5, 0.06), (x * 0.5, y * 0.5, 0.06), (x, y, 0.03)], r * 0.1, m.clay('cream', 0.7, 0)))
    handle = s.group('button', parts, at)
    handle.rotation_euler = rot
    return handle


def mittens_lying():
    """The pair, still holding each other by a string."""
    left = mitten((-0.62, 0.06, 0.16), (math.pi / 2, 0, 0.62), 0.92)
    right = mitten((0.62, -0.02, 0.16), (math.pi / 2, 0, math.pi - 0.40), 0.92, -1)
    line = f.smooth_path([(-0.66, 0.05, 0.12), (-0.80, 0.40, 0.04), (-0.25, 0.62, 0.04), (0.25, 0.46, 0.04), (0.80, 0.50, 0.04), (0.68, -0.02, 0.12)], 10)
    return [left, right, s.tube('string', line, 0.028, m.clay('cream', 0.85))]


def buttons_lying():
    return [button(at, rot, 0.27) for at, rot in (((-0.36, 0.0, 0.05), (0.12, 0.1, 0.3)), ((0.30, 0.20, 0.07), (-0.10, 0.16, 1.0)), ((0.14, -0.32, 0.13), (0.45, -0.25, 0.1)))]


def hand_brush():
    """For players with a mouse or keys: a red brush with cream bristles. Its place is under the bristles."""
    paint, hair = m.clay('berry', 0.4, 0.1), (m.clay('#fff1d2', 0.8), m.clay('#e9cf9f', 0.8))
    parts = [s.box('block', (0.92, 0.36, 0.15), (0, 0, 0.44), paint, 0.07)]
    parts.append(s.tube('handle', f.smooth_path([(0.40, 0, 0.46), (0.66, 0, 0.49), (0.98, 0, 0.60), (1.30, 0, 0.70)], 8), 0.095, paint))
    parts += [s.ball('end', 0.125, (1.31, 0, 0.70), paint, (1.25, 1, 0.9), detail=28), s.ring('string', 0.075, 0.017, (1.47, 0, 0.74), m.clay('cream', 0.8), (0.9, 0, 0))]
    for i in range(17):
        for k in range(6):
            x, y = (i / 16 - 0.5) * 0.82, (k / 5 - 0.5) * 0.27
            foot = (x * 1.16 + 0.02 * math.sin(i * 7 + k * 3), y * 1.5 + 0.015 * math.cos(i * 5 + k), 0.0)
            parts.append(s.tube('hair', [(x, y, 0.40), (x * 1.04, y * 1.12, 0.2), foot], 0.027, hair[(i * 3 + k * 5) % 2]))
    return s.group('brush', parts, rot=-0.62)
