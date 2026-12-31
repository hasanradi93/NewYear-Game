"""What grows and lives in the box: pines with lights, a cabin, a snowman, a frozen pond, a berry bush."""
import math
import random

import bpy

from kit import materials as m
from kit import shapes as s
from kit import snow
from models.box import forms as f
from models.box import paint
from models.box import tiles as box_tiles

COLOURS = ('#ffd27a', '#ff7a66', '#ffd27a', '#7fe0b4', '#ffc168', '#9cc4ff')


def _ring(radius, z, teeth, wave, drop, turn):
    points = []
    for i in range(teeth * 2):
        a, out = turn + i / (teeth * 2) * math.tau, i % 2 == 0
        reach = radius * (1 + wave * (0.5 if out else -0.5))
        points.append((math.cos(a) * reach, math.sin(a) * reach, z - (drop if out else 0)))
    return points


def fir(at, height, seed=1, layers=3, width=0.38, teeth=7, lights=0, lit=False, snowy=1.0, colour='pine'):
    """Dark branches under thick white caps, with a few little lamps."""
    rng, (x, y, z0) = random.Random(seed), at
    green, parts = m.clay(colour), [s.cylinder('trunk', height * 0.055, height * 0.2, (x, y, z0 + height * 0.07), m.clay('wood_dark'), 0, sides=7)]
    crown, base = height * 0.88, height * 0.12
    for i in range(layers):
        t = i / layers
        radius, tall, z = height * width * (1 - t * 0.68), crown * (0.5 - t * 0.09), base + crown * t * 0.84
        count, turn, hem = max(5, teeth - i), rng.random() * math.tau, height * 0.055
        low = 0.4 - 0.26 * snowy
        branches = [_ring(radius * 0.2, z + tall * 0.12, count, 0, 0, turn), _ring(radius, z, count, 0.2, hem, turn), _ring(radius * 0.72, z + tall * 0.4, count, 0.05, 0, turn)]
        caps = [_ring(radius * (1.06 - 0.78 * part), z + tall * part + 0.02 * height, count, wave, drop, turn)
                for part, wave, drop in ((low, 0.13, hem * 1.1), (low + 0.12, 0.05, 0), (0.64, 0, 0), (0.92, 0, 0))]
        caps.append(_ring(height * (0.012 if i == layers - 1 else 0.05), z + tall * (1.2 if i == layers - 1 else 1.06), count, 0, 0, turn))
        parts += [f.skin('branches', branches, [green], at=(x, y, z0)), f.skin('frost', caps, [m.snow()], at=(x, y, z0))]
    for i in range(lights):
        t = (i + 0.5) / lights
        a, reach = t * 2.6 * math.tau + seed, height * width * 0.97 * (1 - t) ** 0.9 + 0.035
        parts.append(f.bulb((x + math.cos(a) * reach, y + math.sin(a) * reach, z0 + height * (0.14 + 0.78 * t)), 0.024, paint.lamp(lit, COLOURS[i % 6])))
    return parts


def pine(lit=False, steps=12):
    return box_tiles.meadow(steps, 1) + fir((0, 0.02, 0.03), 0.92, 3, 4, 0.36, 8, 13, lit, 0.66) + [f.lump('heap', (0.1, 0.08, 0.06), m.snow(), (0.3, -0.28, 0.03), 2)]


def grove(lit=False, steps=12):
    """Three smaller trees, low enough to look over."""
    return (box_tiles.meadow(steps, 2) + fir((-0.17, 0.1, 0.03), 0.66, 5, 3, 0.36, 7, 7, lit, 0.62) + fir((0.2, 0.17, 0.03), 0.5, 8, 3, 0.38, 6, 5, lit, 0.62)
            + fir((0.1, -0.21, 0.03), 0.36, 2, 2, 0.42, 6, 0, lit, 0.62))


def bush(lit=False, steps=12):
    """Berries, a log and snow: the lowest thing in the garden."""
    rng, berry, parts = random.Random(4), m.clay('berry', 0.3, 0), box_tiles.meadow(steps, 3)
    for x, y, r in ((-0.12, 0.1, 0.17), (0.11, 0.16, 0.14), (0.02, -0.02, 0.13)):
        parts += [f.lump('bush', (r, r * 0.92, r * 1.05), m.clay('pine'), (x, y, 0.03), x * 9, 0.22, 10), f.lump('cap', (r * 0.86, r * 0.8, r * 0.52), m.snow(), (x, y, 0.03 + r * 0.66), y * 7, 0.2, 9)]
        for _ in range(4):
            a = rng.uniform(math.pi, math.tau)
            parts.append(s.ball('berry', 0.021, (x + math.cos(a) * r, y + math.sin(a) * r, 0.03 + r * rng.uniform(0.25, 0.6)), berry, detail=6))
    log = s.cylinder('log', 0.055, 0.3, (0.14, -0.26, 0.07), m.clay('wood'), 0.008, (0, math.pi / 2, 0.25), sides=9)
    return parts + [log, f.lump('cap', (0.13, 0.05, 0.035), m.snow(), (0.14, -0.26, 0.11), 3)]


def pond(lit=False, steps=16):
    """Clear ice that hides a few stars."""
    ice = m.clay('#8fc6ee', 0.16, 0)
    parts = box_tiles.meadow(steps, 4)

    def blob(radius, z, shift=0.0):
        return [(math.cos(a) * radius * (1 + 0.1 * math.sin(a * 2 + 1)), math.sin(a) * radius * (0.82 + 0.08 * math.cos(a * 3)), z) for a in (i / 22 * math.tau for i in range(22))]
    parts.append(f.skin('ice', [blob(0.33, 0.045), blob(0.315, 0.062), blob(0.16, 0.063), blob(0.001, 0.063)], [ice]))
    parts.append(f.skin('bank', [blob(0.42, 0.045), blob(0.385, 0.082), blob(0.345, 0.086), blob(0.312, 0.056)], [m.snow()]))
    for x, y, r in ((-0.13, 0.06, 0.05), (0.1, -0.07, 0.042), (0.14, 0.1, 0.032)):
        points = [(x + math.cos(i / 10 * math.tau + 0.3) * r * (1 if i % 2 else 0.45), y + math.sin(i / 10 * math.tau + 0.3) * r * (1 if i % 2 else 0.45), 0.066) for i in range(10)]
        mesh = bpy.data.meshes.new('star')
        mesh.from_pydata(points, [], [tuple(range(10))])
        parts.append(f.link('star', mesh, [paint.lamp(lit, '#ffd27a')], False))
    for x, y, tall in ((-0.3, 0.22, 0.24), (-0.25, 0.27, 0.3), (-0.34, 0.27, 0.18)):
        parts += [s.cylinder('reed', 0.008, tall, (x, y, 0.05 + tall / 2), m.clay('mustard'), 0, sides=5), s.ball('head', 0.02, (x, y, 0.05 + tall), m.clay('wood_dark'), (1, 1, 2), detail=6)]
    return parts


def snowman(lit=False, steps=12):
    white, coal = m.snow('#f4f8ff'), m.clay('ink', 0.4, 0)
    parts = box_tiles.meadow(steps, 5)
    parts += [s.ball('belly', 0.185, (0, 0.03, 0.18), white, (1, 1, 0.92), detail=16), s.ball('head', 0.135, (0, 0.02, 0.43), white, detail=16)]
    parts.append(s.ring('scarf', 0.108, 0.036, (0, 0.02, 0.33), m.clay('teal'), sides=12))
    parts.append(s.box('end', (0.06, 0.03, 0.15), (0.07, -0.12, 0.25), m.clay('teal'), 0.01, (0.25, 0.15, 0.1)))
    parts.append(s.cylinder('nose', 0.026, 0.12, (0, -0.155, 0.43), m.clay('carrot'), 0, (math.pi / 2, 0, 0), sides=7, top=0.004))
    for side in (-1, 1):
        parts.append(s.ball('eye', 0.018, (side * 0.047, -0.107, 0.47), coal, detail=8))
        parts.append(s.tube('arm', [(side * 0.15, 0.02, 0.24), (side * 0.27, -0.03, 0.34), (side * 0.32, -0.04, 0.42)], 0.011, m.clay('wood_dark')))
    for z in (0.14, 0.22):
        parts.append(s.ball('button', 0.016, (0, -0.155, z), coal, detail=6))
    felt = m.clay('berry')
    parts += [s.cylinder('brim', 0.125, 0.022, (0.01, 0.03, 0.535), felt, 0, (0, 0.14, 0), sides=14), s.cylinder('hat', 0.082, 0.12, (0.02, 0.03, 0.6), felt, 0, (0, 0.14, 0), sides=14, top=0.075)]
    parts.append(f.lump('cap', (0.078, 0.078, 0.045), m.snow(), (0.03, 0.03, 0.655), 2))
    return parts + box_tiles.lantern((-0.31, -0.2), lit, 0.95)


def cabin(lit=False, steps=12):
    """One warm room, a chimney and a roof with far too much snow."""
    wall, trim = m.clay('coral'), m.clay('cream')
    shine = paint.lamp(lit, '#ffb45c')
    w, d, h, z = 0.5, 0.42, 0.27, 0.03
    parts = box_tiles.meadow(steps, 6)
    parts += [s.box('walls', (w, d, h), (0, 0.06, z + h / 2), wall, 0.012), s.prism('gable', w - 0.01, d - 0.01, 0.25, (0, 0.06, z + h - 0.005), wall, 0)]
    for side in (-1, 1):
        parts.append(s.box('roof', (0.42, d + 0.16, 0.035), (side * 0.158, 0.06, z + h + 0.105), m.clay('berry_dark'), 0.008, (0, side * 0.76, 0)))
        parts.append(s.box('snow', (0.4, d + 0.13, 0.07), (side * 0.165, 0.06, z + h + 0.158), m.snow(), 0.03, (0, side * 0.76, 0), segments=2))
    parts.append(f.lump('ridge', (0.07, d / 2 + 0.07, 0.06), m.snow(), (0, 0.06, z + h + 0.285), 1, 0.05, 10))
    parts += [s.box('chimney', (0.1, 0.1, 0.26), (0.15, 0.14, z + h + 0.27), m.clay('#a8503c'), 0.01), f.lump('cap', (0.064, 0.064, 0.045), m.snow(), (0.15, 0.14, z + h + 0.395), 2)]
    front = 0.06 - d / 2
    parts += [s.box('frame', (0.15, 0.03, 0.21), (-0.11, front, z + 0.1), trim, 0.006), s.box('door', (0.115, 0.03, 0.18), (-0.11, front - 0.008, z + 0.09), m.clay('pine'), 0.006)]
    for x, zz, size in ((0.11, z + 0.15, 0.13), (0, z + h + 0.09, 0.09)):
        parts += [s.box('frame', (size + 0.035, 0.03, size + 0.035), (x, front, zz), trim, 0.005), s.box('pane', (size, 0.012, size), (x, front - 0.016, zz), shine, 0),
                  s.box('bar', (0.014, 0.012, size), (x, front - 0.022, zz), trim, 0), s.box('bar', (size, 0.012, 0.014), (x, front - 0.022, zz), trim, 0)]
    return parts + [f.lump('step', (0.13, 0.08, 0.035), m.snow(), (-0.11, front - 0.06, 0.03), 4)] + box_tiles.lantern((0.33, -0.26), lit, 0.85)


GARDEN = {'pine': pine, 'grove': grove, 'bush': bush, 'pond': pond, 'snowman': snowman, 'cabin': cabin}
