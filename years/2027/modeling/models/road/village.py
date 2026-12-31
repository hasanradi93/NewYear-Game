"""The sleepy village: three houses in any colour, a clock tower, the 2027 gate and strings of lights."""
import math

import bpy

from kit import materials as m
from kit import shapes as s
from kit import snow
from models.village import buildings
from models.road import shapes as r
from models.village.props import FONT
from models.road.woods import BULBS, bulb

WALL, ROOF = 0, 1
FRAME = 'cream'


def pane(x, y, z, width, height, facing=0, glow='#ffb45c'):
    """A window with a wooden frame. `facing` 0 looks to -Y, 1 to +X, -1 to -X."""
    def place(name, u, out, v, a, b, c, material):
        size, spot = ((a, b, c), (x + u, y - out, z + v)) if facing == 0 else ((b, a, c), (x + out * facing, y + u, z + v))
        return s.box(name, size, spot, material, 0.0)
    wood, bar = m.clay(FRAME), 0.11
    parts = [place('glass', 0, 0.01, 0, width, 0.04, height, m.glow(glow, 5))]
    for u, v, a, c in ((0, height / 2, width + bar * 2, bar), (-width / 2, 0, bar, height), (width / 2, 0, bar, height), (0, 0, bar * 0.6, height), (0, 0.04, width, bar * 0.6)):
        parts.append(place('frame', u, 0.05, v, a, 0.12, c, wood))
    parts.append(place('sill', 0, 0.1, -height / 2 - 0.02, width + 0.4, 0.26, 0.12, wood))
    parts.append(place('snow', 0, 0.12, -height / 2 + 0.08, width + 0.34, 0.24, 0.12, m.snow()))
    return parts


def lights(start, end, sag, count, size=0.085):
    """A drooping string of coloured bulbs."""
    spots = []
    for i in range(count):
        t = (i + 0.5) / count
        spots.append(tuple(a + (b - a) * t - (sag * 4 * t * (1 - t) if axis == 2 else 0) for axis, (a, b) in enumerate(zip(start, end))))
    wire = s.tube('wire', [start, *spots, end], 0.018, m.clay('charcoal', 0.8, 0), sides=0)
    return [wire] + [bulb((x, y, z - 0.07), size, BULBS[i % len(BULBS)]) for i, (x, y, z) in enumerate(spots)]


def front_door(x, y, z, colour, high=1.75, wide=0.95):
    parts = [s.box('frame', (wide + 0.24, 0.14, high + 0.12), (x, y - 0.02, z + high / 2 + 0.04), m.clay(FRAME), 0.0), s.box('door', (wide, 0.12, high), (x, y - 0.07, z + high / 2), colour, 0.03),
             s.ball('knob', 0.07, (x + wide * 0.32, y - 0.17, z + high * 0.48), m.metal(), detail=6), s.ring('wreath', 0.23, 0.08, (x, y - 0.17, z + high * 0.7), m.clay('pine'), (math.pi / 2, 0, 0), sides=9),
             s.ball('bow', 0.09, (x, y - 0.24, z + high * 0.7 - 0.22), m.clay('berry'), (1.5, 0.6, 0.8), detail=6), s.box('step', (wide + 0.6, 0.7, 0.2), (x, y - 0.35, 0.1), m.clay('stone'), 0.04)]
    parts.append(s.box('snow', (wide + 0.5, 0.6, 0.08), (x, y - 0.34, 0.23), m.snow(), 0.03))
    return parts


def roof(w, d, base, rise, over=0.62, thick=0.24, deep=0.3):
    """One folded roof with melted-looking snow on it."""
    wide = w + over * 2
    top = buildings._chevron('roof', wide, d + over * 1.6, rise * wide / w, thick, (0, 0, base - over / w * rise * 2 / 2 + 0.12), r.key(ROOF))
    white = snow.cover(top, deep, 0.13, slope=0.3, smooth=12)
    white.modifiers.new('fewer', 'DECIMATE').ratio = 0.3
    return [top, white]


def chimney(x, y, z, high=1.5):
    stack = s.box('chimney', (0.72, 0.72, high), (x, y, z), m.clay('coral'), 0.05)
    return [stack, r.lump('cap', (0.46, 0.46, 0.34), m.snow(), (x, y, z + high / 2 - 0.02), 3, 0.1, 9)]


def cottage(w=4.8, d=4.2, h=3.0, slope=0.56, stack=1, attic=True, door_side=-1, floor=0.52, extra=None):
    """The house of the welcome picture, rebuilt for the game. The front looks to -Y."""
    rise, front = w * slope, -d / 2
    wall = r.key(WALL)
    parts = [s.box('base', (w + 0.3, d + 0.3, 0.32), (0, 0, 0.16), m.clay('stone'), 0.05), s.box('walls', (w, d, h), (0, 0, 0.3 + h / 2), wall, 0.05), s.prism('gable', w - 0.04, d - 0.04, rise - 0.08, (0, 0, 0.3 + h - 0.02), wall, 0.0)]
    parts += roof(w, d, 0.3 + h, rise) + chimney(stack * w * 0.27, d * 0.12, 0.3 + h + rise * 0.8)
    parts.append(s.box('beam', (w + 0.1, 0.14, 0.2), (0, front - 0.05, 0.3 + h - 0.05), m.clay('wood_dark'), 0.0))
    parts += front_door(door_side * w * 0.22, front, 0.3, r.key(ROOF))
    parts += pane(-door_side * w * 0.22, front, 0.3 + h * floor, 1.05, 1.1)
    if attic:
        parts += pane(0, front, 0.3 + h + rise * 0.3, 0.8, 0.8)
    for side in (-1, 1):
        parts += pane(side * w / 2, 0, 0.3 + h * floor, 1.1, 1.1, side)
    edge, eave, ridge = front - 0.56, 0.3 + h - 0.32, 0.3 + h + rise + 0.02
    parts += lights((-w / 2 - 0.42, edge, eave), (0, edge, ridge), 0.12, 7) + lights((0, edge, ridge), (w / 2 + 0.42, edge, eave), 0.12, 7)
    return parts + (extra(w, front, h, rise) if extra else [])


def tall_house():
    """Two floors under a steep roof."""
    def extra(w, front, h, _rise):
        return pane(-w * 0.23, front, 0.3 + h * 0.78, 0.8, 0.95) + pane(w * 0.23, front, 0.3 + h * 0.78, 0.8, 0.95)
    return cottage(4.2, 3.9, 4.7, 0.72, -1, True, 1, 0.34, extra)


def wide_house():
    """A low house with a big shop window."""
    def extra(w, front, h, _rise):
        shade = [s.box('awning', (w * 0.5, 0.95, 0.12), (w * 0.2, front - 0.45, 0.3 + h * 0.93), r.key(ROOF), 0.0, (0.35, 0, 0)), s.box('snow', (w * 0.5, 0.9, 0.12), (w * 0.2, front - 0.44, 0.42 + h * 0.93), m.snow(), 0.04, (0.35, 0, 0))]
        return shade + pane(-w * 0.005, front, 0.3 + h * 0.52, 0.95, 1.1)
    return cottage(6.0, 4.0, 2.7, 0.42, 1, True, -1, 0.52, extra)


def clock_tower(at_night=(11, 53)):
    """The village clock. It shows a few minutes before midnight."""
    stone, trim = m.clay('#c9a07e'), m.clay('cream')
    parts = [s.box('base', (3.2, 3.2, 0.5), (0, 0, 0.25), m.clay('stone'), 0.06), s.box('tower', (2.6, 2.6, 7.4), (0, 0, 4.0), stone, 0.06, top=0.94), s.box('belt', (2.9, 2.9, 0.26), (0, 0, 5.1), trim, 0.03), s.box('crown', (3.0, 3.0, 0.3), (0, 0, 7.75), trim, 0.03)]
    parts += pane(0, -1.27, 3.6, 0.7, 1.2) + front_door(0, -1.29, 0.45, m.clay('teal'), 1.7, 0.95)
    spire = s.cylinder('spire', 2.25, 2.9, (0, 0, 9.3), m.clay('teal'), 0.0, (0, 0, math.pi / 4), top=0.1, sides=4)
    bpy.context.view_layer.update()
    white = snow.cover(spire, 0.26, 0.15, slope=0.2, smooth=10)
    white.modifiers.new('fewer', 'DECIMATE').ratio = 0.35
    parts += [spire, white, s.ball('tip', 0.2, (0, 0, 10.95), m.metal(), detail=8)]
    face = (0, -1.27, 6.45)
    parts += [s.cylinder('dial', 0.98, 0.14, face, m.glow('#ffeec2', 4), 0.0, (math.pi / 2, 0, 0), sides=20), s.ring('rim', 0.99, 0.1, (0, -1.35, 6.45), m.metal(), (math.pi / 2, 0, 0), sides=11)]
    dark = m.clay('ink', 0.6, 0)
    for turn, long, wide in ((at_night[0] / 12 + at_night[1] / 720, 0.52, 0.13), (at_night[1] / 60, 0.78, 0.09)):
        a = turn * math.tau
        parts.append(s.box('hand', (wide, 0.03, long), (math.sin(a) * long * 0.45, -1.37, 6.45 + math.cos(a) * long * 0.45), dark, 0.0, (0, a, 0)))
    for i in range(12):
        a = i / 12 * math.tau
        parts.append(s.box('mark', (0.07, 0.03, 0.14), (math.sin(a) * 0.8, -1.35, 6.45 + math.cos(a) * 0.8), dark, 0.0, (0, a, 0)))
    return parts


def gate():
    """The arch over the road that carries the year."""
    red, cream, gold = m.clay('berry'), m.clay('cream'), m.clay('gold', 0.35, 0)
    parts, half, high = [], 5.3, 5.2
    for side in (-1, 1):
        for i in range(6):
            parts.append(s.cylinder('post', 0.36, high / 6 + 0.02, (side * half, 0, high * (i + 0.5) / 6), red if i % 2 == 0 else cream, 0.0, sides=10))
        parts += [s.ball('ball', 0.5, (side * half, 0, high + 0.32), gold, detail=10), r.lump('snow', (0.95, 0.9, 0.55), m.snow(), (side * half, 0, 0), side + 3, 0.15, 10)]
    arch = [(half * math.cos(a), 0, high - 0.4 + 1.9 * math.sin(a)) for a in (math.pi * i / 14 for i in range(15))]
    beam = s.tube('beam', arch, 0.26, m.clay('teal'), sides=1)
    parts += [beam, s.tube('snow', [(x, 0, z + 0.2) for x, _, z in arch[2:-2]], 0.2, m.snow(), sides=1)]
    for i in range(1, 28):
        a = math.pi * i / 28
        parts.append(bulb((half * math.cos(a) * 0.985, -0.3, high - 0.46 + 1.9 * math.sin(a)), 0.13, BULBS[i % len(BULBS)]))
    year = s.text('year', '2027', 2.7, 0.42, (0, 0.1, high + 1.72), m.glow('#ffbf45', 2), font=FONT, bevel=0.0)
    border = s.text('border', '2027', 2.7, 0.34, (0, 0.3, high + 1.72), red, font=FONT, bevel=0.0)
    border.data.offset = 0.085  # a red frame around the shining numbers
    for word in (year, border):
        word.data.resolution_u = 2
    return parts + [year, border]


def garland():
    """Lights across the road between two poles."""
    parts = []
    for side in (-1, 1):
        parts += [s.cylinder('pole', 0.09, 5.4, (side * 5.4, 0, 2.7), m.clay('wood_dark'), 0.0, sides=6), r.lump('cap', (0.16, 0.16, 0.2), m.snow(), (side * 5.4, 0, 5.36), 1, 0.05, 6)]
    return parts + lights((-5.4, 0, 5.2), (5.4, 0, 5.2), 0.95, 15, 0.15)
