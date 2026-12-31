"""The little red car, its far too big gift, and the dog who loves the wind. Front looks to +Y, 1 unit is about a metre."""
import math

from kit import materials as m
from kit import shapes as s
from models.road import shapes as r
from models.village.props import FONT

# y, half width, bottom, top, squareness
BODY = [(-1.68, 0.40, 0.52, 0.84, 2.3), (-1.61, 0.68, 0.41, 1.00, 2.6), (-1.42, 0.86, 0.33, 1.13, 2.9), (-1.05, 0.95, 0.30, 1.20, 3.1),
        (-0.45, 0.98, 0.29, 1.21, 3.2), (0.35, 0.98, 0.29, 1.18, 3.2), (0.95, 0.95, 0.30, 1.11, 3.0), (1.36, 0.86, 0.33, 1.01, 2.8),
        (1.56, 0.68, 0.41, 0.89, 2.6), (1.64, 0.40, 0.52, 0.76, 2.3)]
# z, half width, back, front, squareness
CABIN = [(1.04, 0.87, -1.34, 0.76, 3.6), (1.17, 0.855, -1.28, 0.64, 3.6), (1.36, 0.82, -1.19, 0.49, 3.5), (1.56, 0.765, -1.08, 0.33, 3.4),
         (1.65, 0.725, -1.01, 0.25, 3.2), (1.74, 0.62, -0.88, 0.12, 2.9), (1.785, 0.44, -0.68, -0.10, 2.5), (1.80, 0.16, -0.46, -0.32, 2.0)]
COLUMNS = 44
WINDOWS = {0, 1, 2, 3, 7, 8, 9, 10, 12, 13, 14, 18, 19, 20, 21}
"""Glass columns of the cabin from the middle of the windscreen backwards. The other side mirrors them."""
WHEELS = [(side * 0.87, y, 0.42) for y in (1.0, -1.0) for side in (-1, 1)]


def _shell(red, cream, warm):
    rings = []
    for y, half, low, high, power in BODY:
        rings.append([(x, y, z) for x, z in r.squircle(half, (high - low) / 2, power, 28, (0, (high + low) / 2))])
    body = r.skin('body', rings, lambda _row, _column, at: 1 if at.z < 0.44 else 0, [red, m.clay('berry_dark')])
    rings = []
    for z, half, back, front, power in CABIN:
        rings.append([(x, y, z) for x, y in r.squircle(half, (front - back) / 2, power, COLUMNS, (0, (front + back) / 2))])

    def paint(row, column, _at):
        if row >= 3:
            return 1
        return 2 if row > 0 and min(column, COLUMNS - 1 - column) in WINDOWS else 0

    cabin = r.skin('cabin', rings, paint, [red, cream, warm, cream], inset=(2, 3, 0.03, 0.03), caps=(False, True))
    return [body, cabin]


def _face(red, cream, dark):
    """Round lamps for eyes and a bumper that smiles."""
    parts = []
    for side in (-1, 1):
        at = (side * 0.6, 1.42, 0.93)
        parts += [s.cylinder('lamp', 0.27, 0.34, (at[0], at[1] - 0.06, at[2]), red, 0.05, (math.pi / 2, 0, 0), sides=20),
                  s.ring('lamp_ring', 0.235, 0.045, (at[0], at[1] + 0.13, at[2]), cream, (math.pi / 2, 0, 0), sides=15),
                  s.ball('lamp_light', 0.225, (at[0], at[1] + 0.11, at[2]), m.glow('#ffe9b8', 6), (1, 0.42, 1), detail=16),
                  s.ball('mirror', 0.12, (side * 1.03, 0.5, 1.24), red, (0.8, 0.55, 1), detail=12),
                  s.ball('blinker', 0.06, (side * 0.82, 1.37, 0.66), m.glow('#ff9d3c', 3), (1, 0.7, 1), detail=8)]
    smile = [(x, 1.72 - 0.34 * abs(x) ** 2.2, 0.44 + 0.19 * x * x) for x in (i / 6 * 0.86 for i in range(-6, 7))]
    parts.append(s.tube('smile', smile, 0.062, cream))
    grille = [(x, 1.665, 0.66 + 0.10 * (x / 0.3) ** 2) for x in (i / 4 * 0.3 for i in range(-4, 5))]
    parts.append(s.tube('grille', grille, 0.032, dark))
    parts.append(s.ball('nose', 0.075, (0, 1.63, 0.86), m.metal(), (1, 0.6, 1), detail=12))
    return parts


def _tail(cream, dark):
    parts = []
    for side in (-1, 1):
        parts += [s.cylinder('tail_ring', 0.15, 0.1, (side * 0.7, -1.50, 0.9), cream, 0.02, (math.pi / 2, 0, side * 0.3), sides=16),
                  s.ball('tail_light', 0.115, (side * 0.715, -1.55, 0.9), m.glow('#ff4538', 5), (1, 0.6, 1), detail=14)]
    bumper = [(x, -1.79 + 0.34 * abs(x) ** 2.2, 0.45 + 0.05 * x * x) for x in (i / 6 * 0.86 for i in range(-6, 7))]
    parts.append(s.tube('bumper', bumper, 0.062, cream))
    parts.append(s.cylinder('exhaust', 0.055, 0.3, (0.52, -1.72, 0.34), dark, 0.0, (math.pi / 2, 0, 0), sides=12))
    parts.append(s.box('plate', (0.8, 0.05, 0.31), (0, -1.70, 0.74), cream, 0.03, rot=(0.14, 0, 0)))
    parts.append(r.words('2027', 0.31, m.clay('ink', 0.6, 0), (0, -1.735, 0.735), (math.pi / 2 + 0.14, 0, 0), FONT))
    return parts


def body():
    red, cream, dark = m.clay('berry', 0.35), m.clay('cream', 0.5), m.clay('charcoal', 0.5)
    warm = m.glow('#f0a552', 3)
    parts = _shell(red, cream, warm) + _face(red, cream, dark) + _tail(cream, dark)
    for x, y, z in WHEELS:
        side = 1 if x > 0 else -1
        parts.append(s.cylinder('well', 0.47, 0.05, (side * 0.955, y, z + 0.02), dark, 0.0, (0, math.pi / 2, 0), sides=20))
        arch = [(side * 0.97, y + math.cos(a) * 0.5, z + 0.02 + math.sin(a) * 0.5) for a in (math.radians(d) for d in range(-14, 195, 26))]
        parts.append(s.tube('fender', arch, 0.095, red))
    # Friends on the back seat, seen as warm shadows in the rear window.
    for x, size, hat in ((-0.27, 0.15, 'teal'), (0.24, 0.125, 'mustard')):
        parts.append(s.ball('friend', size, (x, -1.215, 1.31), m.clay('#5a2c26', 0.8, 0), (1, 0.3, 1.05), detail=12))
        parts.append(s.ball('hat', size * 1.06, (x, -1.205, 1.375), m.clay(hat), (1, 0.34, 0.8), detail=12))
        parts.append(s.ball('pompom', size * 0.36, (x, -1.2, 1.375 + size * 0.9), cream, detail=8))
    wood = m.clay('wood')
    for y in (-0.72, 0.0):
        parts.append(s.box('rack', (1.36, 0.1, 0.07), (0, y, 1.87), wood, 0.02))
        for side in (-1, 1):
            parts.append(s.box('foot', (0.07, 0.08, 0.24), (side * 0.6, y, 1.75), dark, 0.0))
    return parts


def wheel():
    """One wheel standing at the origin, turning around X."""
    parts = [s.cylinder('tyre', 0.42, 0.3, (0, 0, 0), m.clay('charcoal', 0.8), 0.09, (0, math.pi / 2, 0), sides=22)]
    for side in (-1, 1):
        parts.append(s.cylinder('rim', 0.27, 0.05, (side * 0.145, 0, 0), m.clay('cream', 0.5), 0.0, (0, math.pi / 2, 0), sides=16))
        parts.append(s.ball('cap', 0.13, (side * 0.165, 0, 0), m.clay('berry', 0.4), (0.5, 1, 1), detail=10))
        for i in range(5):
            a = i / 5 * math.tau
            parts.append(r.disc(0.04, (side * 0.172, math.cos(a) * 0.2, math.sin(a) * 0.2), (0, side * math.pi / 2, 0), m.clay('stone'), 6))
    return parts
