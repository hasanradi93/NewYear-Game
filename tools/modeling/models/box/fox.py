"""The little fox: a chubby clay toy made of a few pieces, so the game can move every one of them.

It looks to -Y and stands on z = 0. SPOTS are the joints; the game uses the same numbers in fox/fox-body.ts.
"""
import math

from mathutils import Vector

from kit import materials as m
from kit import shapes as s
from models.box import forms as f
from models.box import paint
from models.box import tiles as box_tiles

SPOTS = {'body': (0, 0, 0.245), 'head': (0, -0.15, 0.365), 'ear': (0.118, -0.045, 0.235), 'front_leg': (0.074, -0.115, 0.17),
         'back_leg': (0.08, 0.125, 0.17), 'tail': (0, 0.165, 0.275), 'lantern': (0.33, -0.06, 0.735)}
"""Ears are placed inside the head, everything else inside the fox."""
FUR, CREAM, SOCK, SCARF = '#e2702a', '#fff0dc', '#5a2c1e', '#1f7a62'


def _lathe(name, spine, radii, materials, pick, sides=14, flat=1.0, wave=None):
    """Rings around a curved line, for tails, ears and legs."""
    rings, points = [], [Vector(p) for p in spine]
    for i, (point, radius) in enumerate(zip(points, radii)):
        along = (points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized()
        side = Vector((1, 0, 0))
        up = along.cross(side).normalized()
        ring = []
        for k in range(sides):
            a = k / sides * math.tau
            shift = along * (wave(i, k) if wave else 0)
            ring.append(tuple(point + side * math.cos(a) * radius + up * math.sin(a) * radius * flat + shift))
        rings.append(ring)
    return f.skin(name, rings, materials, pick, caps=(True, True))


def body():
    fur, cream, leather, wood = paint.fur(FUR), paint.fur(CREAM), m.clay('#6b3b22', 0.6), paint.wood(paint.MAPLE)
    parts = [s.ball('body', 0.152, (0, 0, 0), fur, (0.95, 1.3, 0.96), detail=20), s.ball('chest', 0.12, (0, -0.088, -0.016), cream, (0.98, 1.0, 1.06), detail=16)]
    parts.append(s.ring('scarf', 0.108, 0.037, (0, -0.135, 0.1), m.clay(SCARF), (0.62, 0, 0), sides=18))
    parts.append(s.box('end', (0.075, 0.03, 0.15), (-0.085, -0.225, 0.02), m.clay(SCARF), 0.012, (-0.12, 0.2, 0.25)))
    parts.append(s.box('hem', (0.078, 0.033, 0.026), (-0.098, -0.218, -0.048), m.clay('cream'), 0.008, (-0.12, 0.2, 0.25)))
    parts += [s.box('bag', (0.17, 0.12, 0.1), (0, 0.045, 0.165), leather, 0.024, (0.08, 0, 0)), s.box('flap', (0.176, 0.126, 0.035), (0, 0.045, 0.205), m.clay('#8a4f2c', 0.6), 0.014, (0.08, 0, 0))]
    parts.append(s.cylinder('roll', 0.036, 0.2, (0, 0.045, 0.247), m.clay('cream'), 0.008, (0, math.pi / 2, 0), sides=10))
    tip = Vector(SPOTS['lantern']) - Vector(SPOTS['body'])
    pole = [(0.09, 0.05, 0.13), (0.115, 0.045, 0.27), (0.16, 0.03, 0.4), (0.23, -0.005, 0.485), (0.29, -0.04, 0.507), tuple(tip)]
    parts += [s.tube('pole', pole, 0.0125, wood), s.ball('knob', 0.02, tuple(tip), m.metal(), detail=8)]
    return parts


def head():
    fur, cream, ink = paint.fur(FUR), paint.fur(CREAM), m.clay('#1a1420', 0.25, 0)
    y, z = -0.045, 0.118  # the middle of the skull, seen from the neck
    parts = [s.ball('skull', 0.2, (0, y, z), fur, (1.0, 0.84, 0.78), detail=22)]
    for side in (-1, 1):
        parts.append(s.ball('cheek', 0.12, (side * 0.092, y - 0.045, z - 0.056), cream, (1.0, 0.98, 0.72), (0, side * 0.2, 0), detail=16))
        parts.append(s.ball('tuft', 0.075, (side * 0.182, y - 0.005, z - 0.06), cream, (1.05, 0.62, 0.5), (0, side * 0.42, 0), detail=10))
    parts += [s.ball('muzzle', 0.075, (0, y - 0.135, z - 0.062), cream, (0.98, 1.3, 0.74), detail=14), s.ball('bridge', 0.06, (0, y - 0.108, z - 0.018), fur, (0.86, 1.5, 0.66), (0.24, 0, 0), detail=12)]
    parts.append(s.ball('nose', 0.029, (0, y - 0.232, z - 0.044), ink, (1.2, 0.85, 0.85), detail=10))
    smile = [(side * 0.036 * t, y - 0.212 + 0.012 * t * t, z - 0.085 - 0.012 * math.sin(t * math.pi) + 0.006 * t) for side in (-1, 1) for t in ((1, 0.66, 0.33, 0) if side < 0 else (0.33, 0.66, 1))]
    parts.append(s.tube('smile', smile, 0.0052, ink))
    return parts


def eyes():
    """Origin between the eyes. The game squeezes them for a blink."""
    ink, white, parts = m.clay('#1a1420', 0.12, 0), m.glow('#ffffff', 3), []
    for side in (-1, 1):
        parts += [s.ball('eye', 0.04, (side * 0.09, 0, 0), ink, (0.9, 0.55, 1.14), (0, 0, side * 0.3), detail=12),
                  s.ball('shine', 0.0125, (side * 0.09 + 0.012, -0.019, 0.019), white, (1, 0.5, 1), detail=7), s.ball('shine', 0.006, (side * 0.09 - 0.013, -0.02, -0.018), white, (1, 0.5, 1), detail=6)]
    return parts


def joy():
    """Happy closed eyes."""
    ink = m.clay('#1a1420', 0.3, 0)
    return [s.tube('lash', [(side * 0.09 + math.cos(a) * 0.036, -0.012 + abs(math.cos(a)) * 0.012, math.sin(a) * 0.032 - 0.01) for a in (math.pi * k / 7 for k in range(8))], 0.0085, ink) for side in (-1, 1)]


EYES = (0, -0.184, 0.142)
"""Between the eyes, inside the head."""


def ear():
    """The left ear as the player sees it on the right. The other one is its mirror image."""
    fur, cream, dark = paint.fur(FUR), paint.fur('#f7c9a8'), paint.fur(SOCK)
    spine = [(0, 0.004, -0.045), (0.008, 0.0, 0.02), (0.018, -0.002, 0.075), (0.027, 0.0, 0.125), (0.034, 0.004, 0.165), (0.037, 0.007, 0.182)]
    outer = _lathe('ear', spine, [0.07, 0.072, 0.06, 0.04, 0.017, 0.004], [fur, dark], lambda row, _: int(row >= 3), 12, 0.6)
    inner = _lathe('inner', [(0.004, -0.026, -0.02), (0.012, -0.027, 0.03), (0.02, -0.024, 0.08), (0.027, -0.014, 0.12)], [0.04, 0.043, 0.032, 0.006], [cream], lambda row, _: 0, 10, 0.5)
    return [outer, inner]


def leg():
    fur, dark = paint.fur(FUR), paint.fur(SOCK)
    parts = [_lathe('leg', [(0, 0, 0.03), (0, 0, -0.03), (0, 0, -0.07), (0, 0, -0.12), (0, -0.002, -0.155), (0, -0.004, -0.17)], [0.052, 0.054, 0.048, 0.044, 0.046, 0.036], [fur, dark], lambda row, _: int(row >= 2), 11)]
    return parts + [s.ball('paw', 0.045, (0, -0.02, -0.148), dark, (1, 1.2, 0.52), detail=10)]


def tail():
    fur, cream = paint.fur(FUR), paint.fur(CREAM)
    spine = [(0, -0.02, 0.0), (0, 0.05, 0.004), (0, 0.12, 0.022), (0, 0.19, 0.058), (0, 0.25, 0.112), (0, 0.29, 0.18), (0, 0.305, 0.25), (0, 0.296, 0.315), (0, 0.27, 0.37), (0, 0.25, 0.392)]
    return [_lathe('tail', spine, [0.03, 0.046, 0.072, 0.096, 0.11, 0.113, 0.102, 0.077, 0.036, 0.006], [fur, cream], lambda row, _: int(row >= 5), 14, 0.94,
                   lambda ring, k: 0.02 * (1 if k % 2 else -1) if ring == 5 else 0)]


def lantern(lit=False):
    """Hangs on the pole: its origin is the ring at the top."""
    brass = m.metal('gold', 0.3)
    parts = [s.ring('ring', 0.02, 0.005, (0, 0, -0.016), brass, (math.pi / 2, 0, 0), sides=8), s.cylinder('roof', 0.066, 0.05, (0, 0, -0.06), brass, 0, sides=10, top=0.018),
             s.cylinder('brim', 0.07, 0.012, (0, 0, -0.088), brass, 0, sides=10), s.cylinder('glass', 0.05, 0.1, (0, 0, -0.143), paint.lamp(lit, '#ffd07a'), 0, sides=10, top=0.052),
             s.cylinder('plate', 0.06, 0.02, (0, 0, -0.2), brass, 0, sides=10)]
    for i in range(4):
        a = i / 4 * math.tau + math.pi / 4
        parts.append(s.cylinder('bar', 0.006, 0.1, (math.cos(a) * 0.053, math.sin(a) * 0.053, -0.143), brass, 0, sides=5))
    return parts


def standing(at=(0, 0, 0), rot=0.0, scale=1.0, turn=0.0, tilt=0.0, nod=0.0, step=0.0, tail_turn=0.35, tail_lean=0.0, happy=False, lit=True):
    """The whole fox in one pose, for pictures."""
    def put(parts, spot, angles=(0, 0, 0), mirror=False):
        handle = s.group('joint', parts, spot)
        handle.rotation_euler = angles
        handle.scale.x = -1 if mirror else 1
        return handle
    face = put(head() + [put(joy() if happy else eyes(), EYES), put(ear(), SPOTS['ear'], (0, 0.16, 0)), put(ear(), (-SPOTS['ear'][0], *SPOTS['ear'][1:]), (0, -0.16, 0), True)], SPOTS['head'], (nod, tilt, turn))
    pieces = [put(body(), SPOTS['body']), face, put(tail(), SPOTS['tail'], (tail_lean, 0, tail_turn)), put(lantern(lit), SPOTS['lantern'], (0.06, 0.05, 0))]
    for joint, swing in (('front_leg', step), ('back_leg', -step)):
        x, y, z = SPOTS[joint]
        pieces += [put(leg(), (x, y, z), (swing, 0, 0)), put(leg(), (-x, y, z), (-swing, 0, 0))]
    return s.group('fox', pieces, at, rot, scale)
