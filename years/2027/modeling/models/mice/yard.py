"""Things that stand between the houses: a garden wall, a bench, the old tree with a strong branch, a well."""
import math
import random

import bpy

from kit import materials as m
from kit import shapes as s
from kit.shapes import flow
from kit import snow
from models.mice.forms import pipe


def _snowy(obj, thickness, detail, **options):
    bpy.context.view_layer.update()
    return snow.cover(obj, thickness, detail, **options)


def garden_wall(at, rot, length=1.9, tall=0.98):
    """Round stones under a thick white roof: the cat's favourite place."""
    rng = random.Random(8)
    tones = [m.clay(tone, 0.75) for tone in ('#7d869c', '#8e97ac', '#6d7690', '#99a0b4')]
    parts = [s.box('core', (length, 0.24, tall), (0, 0, tall / 2), m.clay('#5c6580'), 0.03)]
    rows = 4
    for row in range(rows):
        x = -length / 2 + (0.0 if row % 2 else 0.12)
        while x < length / 2 - 0.05:
            wide = rng.uniform(0.24, 0.40)
            wide = min(wide, length / 2 - x)
            parts.append(s.box('stone', (wide * 0.94, 0.34, tall / rows * 0.9), (x + wide / 2, 0, tall / rows * (row + 0.5)), rng.choice(tones), 0.05, segments=4))
            x += wide
    lid = s.box('lid', (length + 0.12, 0.42, 0.09), (0, 0, tall + 0.03), m.clay('#8e97ac'), 0.03)
    parts += [lid, _snowy(lid, 0.13, 0.035, smooth=9)]
    return s.group('wall', [p for p in parts if p], at, rot)


def bench(at, rot, scale=1.0):
    wood, iron = m.clay('wood'), m.clay('charcoal', 0.45)
    parts = [s.box('seat', (1.35, 0.13, 0.05), (0, y, 0.42), wood, 0.015) for y in (-0.16, 0, 0.16)]
    parts += [s.box('back', (1.35, 0.05, 0.11), (0, 0.27, z), wood, 0.015, (-0.14, 0, 0)) for z in (0.64, 0.8)]
    for x in (-0.55, 0.55):
        parts.append(s.tube('leg', flow([(x, -0.22, 0), (x, -0.2, 0.38), (x, 0.1, 0.4), (x, 0.24, 0.5), (x, 0.3, 0.88)], 6), 0.03, iron))
        parts.append(s.tube('leg', [(x, 0.24, 0), (x, 0.2, 0.42)], 0.03, iron))
    pillow = s.box('pillow', (1.3, 0.42, 0.04), (0, 0, 0.45), m.snow(), 0.02)
    parts += [pillow, _snowy(pillow, 0.15, 0.035, smooth=10), _snowy(parts[4], 0.09, 0.03, slope=0.5, smooth=6)]
    return s.group('bench', [p for p in parts if p], at, rot, scale)


def old_tree(at, rot, scale=1.0):
    """A bare tree. Its long branch points to the left and carries the swing, the owl sits near the trunk."""
    bark = m.clay('#6b4636', 0.8, 0.5)
    trunk = flow([(0.16, 0, -0.1), (0.06, 0, 0.5), (0.0, 0, 1.2), (0.06, 0, 1.9), (0.18, 0.02, 2.6), (0.24, 0.05, 3.15)], 7)
    parts = [pipe('trunk', trunk, [0.27 * (1 - i / len(trunk)) ** 0.7 + 0.045 for i in range(len(trunk))], bark)]
    for foot in (-1, 1):
        parts.append(pipe('root', flow([(0.14 + foot * 0.05, -0.03, 0.42), (0.14 + foot * 0.25, -0.1, 0.12), (0.14 + foot * 0.5, -0.16, -0.05)], 5), [0.13 - i * 0.008 for i in range(11)], bark))
    branches = (([(0.02, 0, 1.78), (-0.42, -0.04, 2.12), (-0.95, -0.08, 2.24), (-1.55, -0.1, 2.36)], 0.125),
                ([(0.05, 0, 2.15), (0.5, 0, 2.42), (0.85, 0.02, 2.86), (1.0, 0.04, 3.2)], 0.09),
                ([(0.14, 0, 2.5), (-0.18, 0.02, 2.82), (-0.42, 0.02, 3.25)], 0.07), ([(-0.95, -0.08, 2.24), (-1.2, -0.08, 2.52), (-1.3, -0.06, 2.82)], 0.05),
                ([(0.66, 0, 2.62), (1.0, 0, 2.66), (1.28, 0, 2.86)], 0.045))
    for points, thick in branches:
        line = flow(points, 7)
        limb = pipe('branch', line, [thick * (1 - 0.72 * i / len(line)) for i in range(len(line))], bark, 14)
        parts += [limb, _snowy(limb, 0.075, 0.028, slope=0.35, smooth=6)]
    handle = s.group('old_tree', [p for p in parts if p], at, rot, scale)
    return handle, {'swing': (-1.08, -0.09, 2.2), 'perch': (-0.42, -0.07, 2.27)}


def well(at, rot, scale=1.0):
    """A small stone well with a roof."""
    stone, wood = m.clay('stone'), m.clay('wood_dark')
    parts = [s.cylinder('ring', 0.42, 0.55, (0, 0, 0.27), stone, 0.04, sides=22), s.cylinder('water', 0.33, 0.02, (0, 0, 0.55), m.clay('ink'), 0)]
    for row in range(3):
        for i in range(9):
            a = (i + row * 0.5) / 9 * math.tau
            parts.append(s.box('stone', (0.25, 0.08, 0.155), (math.cos(a) * 0.42, math.sin(a) * 0.42, 0.1 + row * 0.18), m.clay('#8e97ac' if (i + row) % 3 else '#6d7690', 0.75), 0.03, (0, 0, a + math.pi / 2)))
    for x in (-0.42, 0.42):
        parts.append(s.box('post', (0.08, 0.08, 1.0), (x, 0, 0.95), wood, 0.015))
    parts.append(s.cylinder('roller', 0.05, 0.9, (0, 0, 1.12), m.clay('wood'), 0.01, (0, math.pi / 2, 0)))
    parts.append(s.tube('rope', [(0.05, 0, 1.12), (0.05, 0, 0.78)], 0.018, m.clay('mustard')))
    parts.append(s.cylinder('bucket', 0.09, 0.15, (0.05, 0, 0.7), m.clay('coral'), 0.012, top=0.115))
    roof = s.prism('roof', 1.24, 0.8, 0.42, (0, 0, 1.42), m.clay('teal'), 0.03)
    parts += [roof, _snowy(roof, 0.12, 0.035, slope=0.3, smooth=9)]
    return s.group('well', [p for p in parts if p], at, rot, scale)


def candle_jar(at, scale=1.0):
    """A candle in a glass, half sunk into the snow."""
    parts = [s.cylinder('jar', 0.085, 0.17, (0, 0, 0.09), m.glow('#ffb04a', 3.4), 0.02, sides=20), s.cylinder('neck', 0.075, 0.025, (0, 0, 0.185), m.clay('mustard', 0.4), 0.006, sides=20)]
    parts.append(s.ball('cap', 0.08, (0, 0, 0.20), m.snow(), (1.1, 1.1, 0.45), detail=18))
    parts.append(s.ring('rim', 0.15, 0.045, (0, 0, 0.015), m.snow(), sides=24))
    return s.group('jar', parts, at, 0, scale)
