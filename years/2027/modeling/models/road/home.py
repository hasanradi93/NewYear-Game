"""Home: the house at the end of the road. The door is separate, so somebody can open it."""
import math

from kit import materials as m
from kit import shapes as s
from models.road import shapes as r
from models.road import village as v

WIDE, DEEP, HIGH = 7.0, 5.0, 3.5
FRONT = -DEEP / 2
FLOOR = 0.55
DOOR = (1.35, 2.2)
HINGE = (-DOOR[0] / 2, FRONT - 0.1, FLOOR)


def _roof(w, d, base, rise, colour, **options):
    top, white = v.roof(w, d, base, rise, **options)
    top.data.materials[0] = m.clay(colour)
    return [top, white]


def _porch():
    wood, cream = m.clay('wood'), m.clay('cream')
    parts = [s.box('deck', (3.7, 2.0, FLOOR), (0, FRONT - 1.0, FLOOR / 2), wood, 0.05), s.box('deck_snow', (3.5, 0.5, 0.1), (0, FRONT - 1.72, FLOOR + 0.03), m.snow(), 0.04)]
    for i in range(2):
        parts.append(s.box('step', (2.0, 0.55, 0.2), (0, FRONT - 2.2 - i * 0.45, 0.32 - i * 0.2), m.clay('stone'), 0.03))
    top = FLOOR + 2.75
    for side in (-1, 1):
        parts.append(s.box('post', (0.2, 0.2, 2.75), (side * 1.62, FRONT - 1.8, FLOOR + 1.37), cream, 0.03))
        parts.append(s.box('rail', (0.1, 1.6, 0.12), (side * 1.62, FRONT - 0.95, FLOOR + 0.85), cream, 0.0))
    parts += _roof(3.9, 2.2, top, 1.15, 'berry', over=0.25, thick=0.2, deep=0.26)
    for piece in parts[-2:]:
        piece.location.y += FRONT - 1.0
    parts.append(s.prism('gable', 3.7, 1.9, 1.0, (0, FRONT - 1.0, top - 0.02), cream, 0.0))
    parts += v.lights((-2.1, FRONT - 2.24, top - 0.1), (0, FRONT - 2.24, top + 1.14), 0.08, 6, 0.1)
    parts += v.lights((0, FRONT - 2.24, top + 1.14), (2.1, FRONT - 2.24, top - 0.1), 0.08, 6, 0.1)
    return parts


def _annex():
    """A lower room on the right."""
    x, w, d, h = 5.0, 3.6, 3.8, 2.6
    walls = m.clay('cream')
    parts = [s.box('base', (w + 0.3, d + 0.3, 0.32), (x, 0.3, 0.16), m.clay('stone'), 0.05), s.box('walls', (w, d, h), (x, 0.3, 0.3 + h / 2), walls, 0.05),
             s.prism('gable', w - 0.04, d - 0.04, 1.75, (x, 0.3, 0.28 + h), walls, 0.0)]
    roof = _roof(w, d, 0.3 + h, 1.8, 'berry', over=0.45)
    for piece in roof:
        piece.location.x += x
        piece.location.y += 0.3
    return parts + roof + v.pane(x, 0.3 - d / 2, 0.3 + h * 0.52, 1.5, 1.2) + v.pane(x, 0.3 - d / 2, 0.3 + h + 0.62, 0.6, 0.6)


def house():
    walls = m.clay('cream')
    rise = WIDE * 0.56
    parts = [s.box('base', (WIDE + 0.3, DEEP + 0.3, 0.4), (0, 0, 0.2), m.clay('stone'), 0.05), s.box('walls', (WIDE, DEEP, HIGH), (0, 0, 0.3 + HIGH / 2), walls, 0.05),
             s.prism('gable', WIDE - 0.04, DEEP - 0.04, rise - 0.08, (0, 0, 0.28 + HIGH), walls, 0.0), s.box('beam', (WIDE + 0.1, 0.14, 0.24), (0, FRONT - 0.05, 0.25 + HIGH), m.clay('wood_dark'), 0.0)]
    parts += _roof(WIDE, DEEP, 0.3 + HIGH, rise, 'berry', over=0.75, deep=0.36) + v.chimney(1.9, 0.6, 0.3 + HIGH + rise * 0.85, 1.9)
    for side in (-1, 1):
        parts += v.pane(side * 2.5, FRONT, 0.3 + HIGH * 0.52, 1.15, 1.3) + v.pane(side * 0.95, FRONT, 0.3 + HIGH + rise * 0.27, 0.85, 0.95)
    parts += v.pane(0, FRONT, 0.3 + HIGH + rise * 0.62, 0.55, 0.55) + v.pane(-WIDE / 2, 0, 0.3 + HIGH * 0.52, 1.2, 1.3, -1)
    edge, eave, ridge = FRONT - 0.68, HIGH - 0.22, 0.32 + HIGH + rise
    parts += v.lights((-WIDE / 2 - 0.55, edge, eave), (0, edge, ridge), 0.14, 11, 0.1) + v.lights((0, edge, ridge), (WIDE / 2 + 0.55, edge, eave), 0.14, 11, 0.1)
    wide, high = DOOR
    trim = m.clay('wood')
    parts.append(s.box('hall', (wide, 0.04, high), (0, FRONT - 0.03, FLOOR + high / 2), m.glow('#ffd58c', 6), 0.0))
    parts.append(s.box('trim', (wide + 0.4, 0.16, 0.2), (0, FRONT - 0.06, FLOOR + high + 0.1), trim, 0.0))
    for side in (-1, 1):
        parts.append(s.box('trim', (0.2, 0.16, high), (side * (wide / 2 + 0.1), FRONT - 0.06, FLOOR + high / 2), trim, 0.0))
    return parts + _porch() + _annex()


def door():
    """The origin is the lower hinge. In the game it stands at HINGE."""
    wide, high = DOOR
    x = wide / 2
    return [s.box('door', (wide, 0.12, high), (x, 0, high / 2), m.clay('pine'), 0.03), s.ball('knob', 0.08, (x + wide * 0.36, -0.1, high * 0.45), m.metal(), detail=8),
            s.box('panel', (wide * 0.66, 0.05, high * 0.3), (x, -0.06, high * 0.22), m.clay('#2a7d62'), 0.03), s.ring('wreath', 0.3, 0.1, (x, -0.12, high * 0.68), m.clay('#3f9a74'), (math.pi / 2, 0, 0), sides=12),
            s.ball('bow', 0.12, (x, -0.22, high * 0.68 - 0.3), m.clay('berry'), (1.6, 0.6, 0.8), detail=8)]


def letter_box():
    """A red letter box. This is the Winter Post, after all."""
    red = m.clay('berry')
    return [s.box('post', (0.16, 0.16, 1.1), (0, 0, 0.55), m.clay('wood'), 0.0), s.box('box', (0.62, 0.9, 0.42), (0, 0, 1.28), red, 0.04), s.cylinder('top', 0.31, 0.9, (0, 0, 1.49), red, 0.0, (math.pi / 2, 0, 0), sides=12),
            r.lump('cap', (0.36, 0.5, 0.26), m.snow(), (0, 0, 1.74), 2, 0.08, 9), s.box('flag', (0.05, 0.1, 0.5), (0.36, 0.1, 1.6), m.clay('gold'), 0.0), s.box('slot', (0.4, 0.04, 0.08), (0, -0.46, 1.36), m.clay('cream'), 0.0)]
