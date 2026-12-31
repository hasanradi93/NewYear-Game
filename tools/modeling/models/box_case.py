"""The precious box itself: walnut walls with mouldings, brass corners, a carved front and a lid.

It is built for a garden of four by four tiles. The game stretches the plain middle of every wall, so corners,
lock and carvings keep their shape while the box grows. See `stretch` in the game's drawing/toy-material.ts.
"""
import math

from kit import materials as m
from kit import shapes as s
from models import box_forms as f
from models import box_paint as paint

INNER, ROUND = 2.1, 0.22
RIM, FLOOR, FOOT = 0.17, -0.5, -1.12
WALL = 0.3
HEIGHT = 2 * (INNER + WALL)
"""The lid is as high as the box is deep."""


def moulding(name, half_x, half_y, profile, kinds, materials, caps=(False, False)):
    """A frame around the box. Kind 0 is walnut: its grain follows each wall, so left and right use material 1."""
    corner, side = 6, 4
    along_y = ([False] * (corner + side + corner) + [True] * side) * 2

    def pick(row, column):
        return kinds[row] or int(along_y[column])
    return f.turned_frame(name, half_x, half_y, ROUND, profile, materials, pick, corner, side, caps)


def walls():
    """Inside floor, inner wall, rim with a brass line, outer wall, plinth."""
    walnut_x, walnut_y = paint.wood(paint.WALNUT, 'x'), paint.wood(paint.WALNUT, 'y')
    oak, brass, velvet = paint.wood(paint.OAK), m.metal(), paint.fur('#1d2a5e')
    # kinds: 0 walnut (turned by wall), 2 oak, 3 brass, 4 velvet
    profile = [(0.0, FLOOR, 4), (0.0, -0.12, 2), (0.0, RIM - 0.05, 2), (0.012, RIM - 0.014, 2), (0.05, RIM, 0), (0.115, RIM + 0.004, 3), (0.13, RIM + 0.012, 3),
               (0.165, RIM + 0.012, 3), (0.18, RIM + 0.004, 0), (0.25, RIM, 0), (0.288, RIM - 0.016, 0), (0.3, RIM - 0.05, 0), (0.29, RIM - 0.11, 2),
               (0.262, RIM - 0.135, 0), (0.25, RIM - 0.17, 0), (0.25, -0.42, 0), (0.25, FOOT + 0.32, 2), (0.262, FOOT + 0.285, 2), (0.3, FOOT + 0.25, 0),
               (0.318, FOOT + 0.2, 0), (0.33, FOOT + 0.06, 0), (0.318, FOOT + 0.02, 0), (0.28, FOOT, 0)]
    body = moulding('walls', INNER, INNER, [(out, z) for out, z, _ in profile], [kind for *_, kind in profile], [walnut_x, walnut_y, oak, brass, velvet])
    body.data.flip_normals()  # the profile starts inside, so it runs the other way round
    floor = f.skin('floor', [[(x, y, FLOOR) for x, y in f.outline(INNER, INNER, ROUND, 6, 4)]], [velvet], caps=(True, False))
    floor.data.flip_normals()
    return [body, floor]


def _corner(sx, sy, straight, curved, out):
    """A brass sheet folded around one corner. One edge is straight, the other swings out to a point."""
    centre, reach, radius = INNER - ROUND, 0.3, ROUND + out
    arc = radius * math.pi / 2
    rows = []
    for row in range(3):
        points = []
        for i in range(15):
            u = i / 14 * 2 - 1
            along, tip = u * (arc / 2 + reach), curved + (straight - curved) * 0.6 * abs(u) ** 2
            if abs(along) <= arc / 2:
                x, y = math.cos(math.pi / 4 + along / radius) * radius, math.sin(math.pi / 4 + along / radius) * radius
            else:
                extra = abs(along) - arc / 2
                x, y = (radius, -extra) if along < 0 else (-extra, radius)
            points.append((sx * (centre + x), sy * (centre + y), tip + (straight - tip) * row / 2))
        rows.append(points if (sx * sy > 0) == (straight > curved) else points[::-1])
    sheet = f.skin('brass', rows, [m.metal('gold', 0.3)], closed=False)
    solid = sheet.modifiers.new('thick', 'SOLIDIFY')
    solid.thickness, solid.offset = 0.024, 1
    return sheet


def corners(back=True):
    brass, parts, flat = m.metal('gold', 0.3), [], INNER - ROUND
    for sx in (-1, 1):
        for sy in (-1, 1) if back else (-1,):
            parts += [_corner(sx, sy, RIM - 0.17, RIM - 0.66, 0.252), _corner(sx, sy, FOOT + 0.03, FOOT + 0.21, 0.334)]
            parts.append(s.ball('foot', 0.15, (sx * (INNER + 0.08), sy * (INNER + 0.08), FOOT - 0.06), brass, (1, 1, 0.75), detail=14))
            for along, z in ((0.22, RIM - 0.24), (0.05, RIM - 0.36)):
                parts.append(s.ball('rivet', 0.024, (sx * (flat - along), sy * (INNER + 0.274), z), brass, detail=7))
                parts.append(s.ball('rivet', 0.024, (sx * (INNER + 0.274), sy * (flat - along), z), brass, detail=7))
    return parts


def _leaf(x, z, angle, size, material, y):
    leaf = s.ball('leaf', size, (x + math.cos(angle) * size * 0.8, y, z + math.sin(angle) * size * 0.8), material, (1, 0.28, 0.46), (0, -angle, 0), detail=9)
    return leaf


def carving(front):
    """Holly scrolls on both sides of a brass lock. They stay in the rigid parts of the wall."""
    oak, parts, z = paint.wood(paint.MAPLE), [], (RIM - 0.17 + FOOT + 0.32) / 2
    for side in (-1, 1):
        stem = [(side * (0.32 + t * 0.52), front - 0.005, z + math.sin(t * math.pi * 2.0) * 0.085) for t in (i / 12 for i in range(13))]
        parts.append(s.tube('stem', stem, 0.014, oak))
        for i, (x, y, zz) in enumerate(stem[1::2]):
            up = 1 if i % 2 else -1
            angle = up * 1.0 if side > 0 else math.pi - up * 1.0
            parts.append(_leaf(x, zz, angle, 0.078, oak, y))
        for dx, dz in ((0.56, 0.0), (0.6, 0.035), (0.6, -0.035)):
            parts.append(s.ball('berry', 0.021, (side * (0.32 + dx), front - 0.018, z + dz), m.metal('gold', 0.3), detail=7))
    brass, ink = m.metal('gold', 0.3), m.clay('#2a1610', 0.6, 0)
    shield = [(math.cos(a) * 0.2 * (1 + 0.12 * math.cos(a * 4)), math.sin(a) * 0.225 * (1 + 0.1 * math.cos(a * 4))) for a in (i / 32 * math.tau for i in range(32))]
    rings = [[(x * k, front + out, z + zz * k) for x, zz in shield] for k, out in ((1.0, 0.02), (1.0, -0.022), (0.93, -0.036), (0.8, -0.03), (0.74, -0.036), (0.001, -0.04))]
    parts.append(f.skin('shield', rings, [brass]))
    parts += [s.cylinder('hole', 0.034, 0.012, (0, front - 0.044, z + 0.035), ink, 0, (math.pi / 2, 0, 0), sides=12), s.box('slot', (0.03, 0.012, 0.1), (0, front - 0.044, z - 0.03), ink, 0, top=0.5)]
    for i in range(6):
        a = i / 6 * math.tau + math.pi / 6
        parts.append(s.ball('stud', 0.014, (math.cos(a) * 0.165, front - 0.036, z + math.sin(a) * 0.185), brass, detail=6))
    return parts


def box(back=True):
    """`back` adds the brass on the far side, which the game never shows."""
    return walls() + corners(back) + carving(-(INNER + 0.25))
