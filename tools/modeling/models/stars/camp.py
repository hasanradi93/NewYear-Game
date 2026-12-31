"""The camp of The Song of the Stars: a log to sit on, a ring of stones with firewood, a guitar."""
import math
import random

import bpy
from mathutils import Vector

from kit import materials as m
from kit import shapes as s
from kit import snow


def log_seat(at, length=1.7, radius=0.17):
    """An old trunk with snow at both ends and a folded blanket in the middle."""
    bark, wood = m.clay('wood_dark', 0.85, 0.5), m.clay('#c08a58', 0.7)
    parts = [s.cylinder('trunk', radius, length, (0, 0, radius), bark, 0.02, (0, math.pi / 2, 0))]
    for side in (-1, 1):
        x = side * (length / 2 + 0.002)
        parts.append(s.cylinder('cut', radius * 0.86, 0.014, (x, 0, radius), wood, 0.004, (0, math.pi / 2, 0)))
        parts.append(s.ring('year_ring', radius * 0.5, 0.008, (x + side * 0.008, 0, radius), bark, (0, math.pi / 2, 0)))
        parts.append(s.cylinder('branch', 0.042, 0.13, (side * length * 0.4, -radius * 0.96, radius * 1.25), bark, 0.01, (1.15, 0, 0), top=0.034))
    bpy.context.view_layer.update()
    white = snow.cover(parts[0], 0.055, 0.03, slope=0.5, smooth=9)
    parts.append(white)
    red, cream = m.clay('berry', 0.9, 0.3), m.clay('cream', 0.9, 0.3)
    for i in range(9):
        a = math.radians(-22 + i * 17)
        r = radius + 0.05
        spot = (0, -math.sin(a) * r, radius + math.cos(a) * r)
        parts.append(s.box('blanket', (length * 0.66, 0.066, 0.03), spot, cream if i in (4, 6) else red, 0.012, (a, 0, 0)))
    for i in range(24):
        x = (i / 23 - 0.5) * length * 0.64
        parts.append(s.tube('fringe', [(x, -radius - 0.026, 0.12), (x + 0.004, -radius - 0.034, 0.062)], 0.008, cream, sides=3))
    return s.group('log', [p for p in parts if p], at)


def fire_place(at, radius=0.36, seed=5):
    """Stones, crossed firewood and glowing coals. The flames are drawn by the game."""
    rng = random.Random(seed)
    parts = [s.ball('ash', radius * 1.05, (0, 0, 0.0), m.clay('#3a2f3a', 0.9), (1, 1, 0.09))]
    for i in range(11):
        a = i / 11 * math.tau + rng.uniform(-0.1, 0.1)
        size = rng.uniform(0.075, 0.105)
        stone = s.ball('stone', size, (math.cos(a) * radius, math.sin(a) * radius, size * 0.45), m.clay('stone', 0.75, 0.3),
                       (1.15, 0.9, 0.78), (0, 0, a), detail=16)
        parts.append(stone)
    wood = m.clay('wood_dark', 0.85, 0.5)
    for i in range(6):
        a = i / 6 * math.tau + 0.4
        foot, top = Vector((math.cos(a) * radius * 0.72, math.sin(a) * radius * 0.72, 0.05)), Vector((math.cos(a + 2.6) * 0.05, math.sin(a + 2.6) * 0.05, 0.4))
        parts.append(s.tube('firewood', [foot, foot.lerp(top, 0.5), top], 0.036, wood))
    for i in range(16):
        a, r = rng.random() * math.tau, rng.random() * radius * 0.55
        parts.append(s.ball('coal', rng.uniform(0.025, 0.045), (math.cos(a) * r, math.sin(a) * r, 0.05), m.glow('#ff6a1f', 7), detail=8))
    return s.group('fire_place', parts, at)


def guitar(at, scale=1.0, rot=(0, 0, 0)):
    """Someone has brought music."""
    wood, dark = m.clay('#c9803f', 0.35, 0.05), m.clay('wood_dark', 0.4)
    parts = [s.cylinder('lower', 0.2, 0.09, (0, 0, 0.2), wood, 0.02, (math.pi / 2, 0, 0), sides=40),
             s.cylinder('upper', 0.15, 0.09, (0, 0, 0.45), wood, 0.02, (math.pi / 2, 0, 0), sides=40),
             s.box('waist', (0.24, 0.088, 0.2), (0, 0, 0.34), wood, 0.03),
             s.cylinder('hole', 0.06, 0.012, (0, -0.048, 0.38), m.clay('ink', 0.6), 0.002, (math.pi / 2, 0, 0)),
             s.ring('rose', 0.066, 0.007, (0, -0.05, 0.38), m.clay('cream', 0.5), (math.pi / 2, 0, 0)),
             s.box('bridge', (0.14, 0.02, 0.03), (0, -0.054, 0.17), dark, 0.006),
             s.box('neck', (0.056, 0.035, 0.56), (0, -0.035, 0.78), dark, 0.008),
             s.box('tuners', (0.095, 0.035, 0.15), (0, -0.03, 1.1), wood, 0.012, (0.12, 0, 0))]
    for i in range(4):
        x = (i - 1.5) * 0.011
        parts.append(s.tube('string', [(x, -0.062, 0.17), (x, -0.058, 1.05)], 0.0022, m.metal('gold', 0.3), sides=2))
    handle = s.group('guitar', parts, at, 0, scale)
    handle.rotation_euler = rot
    return handle
