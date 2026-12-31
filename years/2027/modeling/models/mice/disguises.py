"""The twelve disguises. Each one follows the bones of a 2, a 0 or a 7, so it reads as a number at the second look.

The spot (0, 0, 0) is where the thing stands on the snow, or where it hangs from.
"""
import math
import random

import bpy

from kit import materials as m
from kit import shapes as s
from kit.shapes import flow
from kit import snow
from models.mice.forms import NUMBERS, oval, pipe


def _bones(number, wide=1.0, tall=1.0, depth=0.0, lift=0.0, shift=0.0, steps=9):
    return flow([(x * wide + shift, depth, z * tall + lift) for x, z in NUMBERS[number]], steps)


def _snowy(obj, thickness=0.06, detail=0.022, **options):
    bpy.context.view_layer.update()
    return snow.cover(obj, thickness, detail, **options)


def swan():
    """2: a proud neck, a long low body."""
    white, orange = m.clay('#fbf6ee', 0.55, 0.05), m.clay('#f08a2c', 0.45, 0)
    line = _bones(2, 1.05, 1.06)
    bend = 6 * 9
    neck = line[2:bend + 1]
    parts = [pipe('neck', neck, [0.085 + 0.05 * max(0.0, i / len(neck) - 0.45) for i in range(len(neck))], white, 22), s.ball('head', 0.118, neck[0], white, (1.08, 0.95, 0.95), detail=28)]
    x, _, z = neck[0]
    parts += [s.cylinder('beak', 0.058, 0.17, (x - 0.115, -0.02, z - 0.065), orange, 0.0, (0, -2.05, 0), top=0.022, sides=18), s.ball('mask', 0.05, (x - 0.05, -0.045, z - 0.01), m.clay('ink', 0.3, 0), (1.1, 1.15, 0.8), detail=16),
              s.ball('eye', 0.022, (x - 0.005, -0.112, z + 0.035), m.clay('ink', 0.15, 0), detail=14)]
    parts.append(s.ball('body', 0.3, (0.12, 0.02, 0.145), white, (1.52, 0.95, 0.52), (0, -0.05, 0), detail=36))
    for i, (px, pz, long) in enumerate(((0.16, 0.20, 0.25), (0.26, 0.225, 0.23), (0.36, 0.26, 0.19))):
        parts.append(s.ball('wing', long, (px, -0.17 + i * 0.012, pz), white, (1.12, 0.32, 0.42), (0, -0.32 - i * 0.12, 0), detail=24))
    parts.append(s.cylinder('tail', 0.10, 0.26, (0.58, 0.02, 0.265), white, 0.02, (0, 0.95, 0), top=0.012, sides=16))
    return parts


def cat_tail():
    """2: hangs from the wall. It starts at the left end of the number, where the cat sits."""
    line = [(x + 0.27, y, z - 0.74) for x, y, z in _bones(2, 1.02, 1.0)]
    ginger, dark, cream = m.clay('#e0843a', 0.8, 0.2), m.clay('#b85d1f', 0.8, 0.2), m.clay('cream', 0.8, 0.2)
    thick = [0.070 + 0.022 * min(1.0, i / 24) for i in range(len(line))]
    thick[-4:] = [0.088, 0.078, 0.060, 0.026]
    tail = pipe('tail', line, thick, ginger, 22)
    tail.data.materials.append(dark)
    tail.data.materials.append(cream)
    for polygon in tail.data.polygons:
        ring = min(polygon.vertices) // 22
        polygon.material_index = 2 if ring > len(line) - 14 else 1 if ring % 13 in (5, 6, 7) else 0
    return [tail]


def stove_pipe():
    """2: a crooked copper pipe on a brick chimney."""
    copper, dark = m.metal('#e08d4f', 0.32), m.clay('#8b4a2b', 0.5, 0)
    line = _bones(2, 1.05, 1.0, lift=0.52)
    parts = chimney_stack() + [pipe('pipe', line, 0.088, copper, 26)]
    for i in (3, 16, 29, 42, 55, 70):
        a, b = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]
        along = (b - a).normalized()
        middle = line[i]
        parts.append(pipe('joint', [middle - along * 0.026, middle + along * 0.026], 0.108, dark, 24))
    along = (line[0] - line[3]).normalized()
    parts.append(pipe('mouth', [line[0], line[0] + along * 0.05, line[0] + along * 0.10], [0.088, 0.105, 0.135], copper, 26))
    return parts


def chimney_stack(tall=0.52):
    brick, dark = m.clay('coral', 0.7), m.clay('#b5533f', 0.7)
    parts = [s.box('stack', (0.62, 0.42, tall), (0.05, 0, tall / 2 - 0.02), brick, 0.03)]
    for row in range(3):
        for i in range(3):
            parts.append(s.box('brick', (0.175, 0.03, 0.10), (-0.155 + i * 0.205 + (0.0 if row % 2 else 0.03), -0.212, 0.10 + row * 0.145), dark, 0.012))
    rim = s.box('rim', (0.72, 0.5, 0.07), (0.05, 0, tall - 0.02), dark, 0.02)
    foot = s.ball('foot', 0.42, (0.05, -0.02, -0.05), m.snow(), (1.25, 0.85, 0.34), detail=28)
    return parts + [rim, _snowy(rim, 0.07, 0.024), foot]


def sled():
    """2: the red runner of a proud little sled."""
    red, wood = m.clay('berry', 0.35, 0), m.clay('wood', 0.6)
    line = _bones(2, 1.05, 1.0, -0.19) + [(0.72, -0.19, 0.045)]
    back = [(p[0], 0.20, p[2]) for p in line]
    parts = [pipe('runner', line, 0.066, red, 22), pipe('runner', back, 0.05, m.clay('berry_dark', 0.4, 0), 18), s.ball('curl', 0.105, line[0], m.metal('gold', 0.3), detail=24)]
    for y in (-0.13, 0.0, 0.13):
        parts.append(s.box('seat', (0.76, 0.115, 0.045), (0.42, y, 0.27), wood, 0.015))
    for x in (0.12, 0.66):
        for y in (-0.17, 0.18):
            parts.append(s.cylinder('leg', 0.026, 0.22, (x, y, 0.16), wood, 0.005, sides=12))
    pillow = s.box('pillow', (0.7, 0.3, 0.03), (0.42, 0, 0.29), m.snow(), 0.01)
    return parts + [pillow, _snowy(pillow, 0.10, 0.024, smooth=8)]


def _station():
    """The little board by the pond where useful things hang."""
    board, frame = m.clay('teal', 0.65), m.clay('cream', 0.6)
    parts = [s.box('board', (1.02, 0.08, 1.12), (0, 0, 0.80), board, 0.02)]
    for x in (-0.53, 0.53):
        parts.append(s.box('post', (0.09, 0.12, 1.42), (x, 0, 0.71), frame, 0.02))
    roof = s.box('roof', (1.36, 0.36, 0.06), (0, -0.02, 1.43), m.clay('berry'), 0.02, (0.16, 0, 0))
    heap = s.ball('heap', 0.62, (0, 0.03, -0.03), m.snow(), (1.25, 0.45, 0.26), detail=28)
    return parts + [roof, _snowy(roof, 0.11, 0.03, smooth=9), heap]


def life_ring():
    """0: red and white, on its board by the pond."""
    line = oval(0.66, 0.90, 0.80, -0.13)
    body = pipe('ring', line + [line[0]], 0.108, m.clay('#fdf8ef', 0.35, 0), 24)
    body.data.materials.append(m.clay('berry', 0.35, 0))
    for polygon in body.data.polygons:
        ring = min(polygon.vertices) // 24
        polygon.material_index = 1 if (ring + 3) % 14 < 6 else 0
    rope = [(x * 1.36, y - 0.02, 0.80 + (z - 0.80) * 1.27) for x, y, z in line]
    parts = _station() + [body]
    for start in (4, 18, 32, 46):
        parts.append(s.tube('rope', rope[start:start + 7] if start + 7 < 56 else rope[start:] + rope[:1], 0.018, m.clay('mustard')))
    return parts


def doughnut():
    """0: the bakery sign, bigger than the baker."""
    line = oval(0.60, 0.80, -0.68)
    dough, pink = m.clay('#c98545', 0.6, 0.1), m.clay('#f08fa6', 0.25, 0)
    parts = [pipe('dough', line + [line[0]], 0.150, dough, 28)]
    icing = [(x, y - 0.052, z) for x, y, z in line]
    parts.append(pipe('icing', icing + [icing[0]], [0.128 + 0.016 * math.sin(i * 1.35) + 0.008 * math.sin(i * 2.9) for i in range(56)] + [0.128], pink, 28))
    rng = random.Random(6)
    colours = [m.clay(tone, 0.35, 0) for tone in ('#fff6e0', '#f2b53f', '#7fd0c0', '#c8283f', '#7ea6d8')]
    for i in range(46):
        x, y, z = line[(i * 11) % 56]
        a = rng.uniform(-0.75, 0.75)
        out = (x / 0.30, (z + 0.68) / 0.40)
        parts.append(s.cylinder('sprinkle', 0.0125, 0.062, (x + out[0] * math.sin(a) * 0.10, y - 0.055 - math.cos(a) * 0.130, z + out[1] * math.sin(a) * 0.10), colours[i % 5], 0.006, (math.pi / 2 * rng.uniform(0.86, 1.14), rng.uniform(0, 3.1), rng.uniform(0, 3.1)), sides=10))
    for x in (-0.13, 0.13):
        parts.append(s.tube('chain', [(x * 0.4, 0, 0.0), (x, 0, -0.20)], 0.018, m.clay('charcoal', 0.45)))
    crest = pipe('crest', [p for p in line if p[2] > -0.42], 0.14, dough, 20)
    cap = _snowy(crest, 0.07, 0.024, slope=0.55)
    bpy.data.objects.remove(crest)
    return parts + [cap]


def wreath():
    """0: pine, berries and a big red bow. The middle hangs on the wall."""
    line = oval(0.66, 0.88)
    rng = random.Random(2)
    greens = [m.clay(tone, 0.7) for tone in ('pine', '#2b8465', 'pine_dark')]
    parts = [pipe('ring', line + [line[0]], 0.095, greens[2], 18)]
    for i in range(210):
        x, _, z = line[i % 56]
        a = rng.uniform(0, math.tau)
        out = (math.cos(a) * x / 0.33 * 0.115, -0.03 - abs(math.sin(a)) * 0.10, math.cos(a) * z / 0.44 * 0.115)
        parts.append(s.cylinder('needle', 0.024, 0.15, (x + out[0], out[1], z + out[2]), greens[i % 3], 0.0, (rng.uniform(-0.6, 0.6) + (1.2 if i % 2 else -0.4), rng.uniform(0, 6.2), 0), top=0.006, sides=7))
    for i in range(12):
        x, _, z = line[(i * 56 // 12 + 2) % 56]
        parts.append(s.ball('berry', 0.044, (x * rng.uniform(0.95, 1.08), -0.15, z * rng.uniform(0.95, 1.05)), m.clay('berry', 0.22, 0) if i % 3 else m.metal('gold', 0.25), detail=18))
    return parts + bow((0, -0.17, -0.43), 0.30)


def bow(at, size):
    red, dark = m.clay('berry', 0.4, 0), m.clay('berry_dark', 0.4, 0)
    x, y, z = at
    parts = [s.ball('knot', size * 0.24, (x, y - 0.03, z), dark, (1, 0.8, 1), detail=18)]
    for side in (-1, 1):
        loop = flow([(x, y, z), (x + side * size * 0.55, y - 0.03, z + size * 0.42), (x + side * size * 0.95, y - 0.02, z + size * 0.12), (x + side * size * 0.6, y - 0.03, z - size * 0.18), (x, y, z)], 6)
        parts.append(pipe('loop', loop, size * 0.125, red, 14))
        parts.append(pipe('end', flow([(x, y, z), (x + side * size * 0.32, y - 0.02, z - size * 0.5), (x + side * size * 0.48, y - 0.01, z - size * 0.95)], 5), [size * 0.09 + i * size * 0.008 for i in range(11)], red, 12))
    return parts


def tyre_swing():
    """0: an old tyre on a rope. The knot on the branch is the pivot."""
    rubber, light = m.clay('#2c3450', 0.55, 0.3), m.clay('#46507a', 0.6, 0)
    line = oval(0.60, 0.80, -1.18)
    parts = [pipe('tyre', line + [line[0]], 0.142, rubber, 26)]
    for side in (-1, 1):
        rim = [(x * 1.17, side * 0.112, -1.18 + (z + 1.18) * 1.13) for x, _, z in line]
        parts.append(pipe('rim', rim + [rim[0]], 0.024, light, 10))
    for i in range(28):
        x, _, z = line[i * 2]
        parts.append(s.box('tread', (0.05, 0.22, 0.035), (x * 1.46, 0, -1.18 + (z + 1.18) * 1.345), light, 0.01, (0, math.atan2(x / 0.30, (z + 1.18) / 0.40), 0)))
    crest = pipe('crest', [p for p in line if p[2] > -0.90], 0.135, rubber, 18)
    low = pipe('low', [(x * 0.95, 0, z) for x, _, z in line if z < -1.50], 0.13, rubber, 18)
    caps = [_snowy(crest, 0.09, 0.025, slope=0.5), _snowy(low, 0.055, 0.025, slope=0.62)]
    for extra in (crest, low):
        bpy.data.objects.remove(extra)
    return parts + caps + [s.tube('rope', [(0, 0, 0.05), (0, 0, -0.68)], 0.032, m.clay('mustard', 0.8)), s.ball('knot', 0.065, (0, 0, -0.62), m.clay('mustard', 0.8), detail=16)]
