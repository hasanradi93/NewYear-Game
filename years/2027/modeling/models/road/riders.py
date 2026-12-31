"""Everything that travels on or in the car: the huge gift with its ropes, a hat of snow, and the dog."""
import math

import bpy

from kit import materials as m
from kit import shapes as s
from kit import snow
from models.road import shapes as r

GIFT = (1.8, 1.72, 1.24)
LID = 0.3


def _ribbon(w, d, h, band):
    """A cross of ribbon over the box, a little proud of the paper."""
    parts = []
    for across in (True, False):
        wide, deep = (w + 0.05, 0.34) if across else (0.34, d + 0.05)
        parts.append(s.box('band', (wide, deep, h * 0.98), (0, 0, h * 0.49), band, 0.02))
        lid = (w + 0.21, 0.36) if across else (0.36, d + 0.21)
        parts.append(s.box('band', (*lid, LID + 0.04), (0, 0, h + 0.01), band, 0.02))
    return parts


def bow(z, size, band, shade):
    """Two fat loops, two tails and a knot."""
    parts = []
    for side in (-1, 1):
        loop = []
        for i in range(13):
            a = i / 12 * math.tau
            out = (1 - math.cos(a)) / 2
            loop.append((side * out * 0.78 * size, math.sin(a) * 0.13 * size * (0.3 + out), z + 0.1 * size + out * 0.42 * size + math.sin(a) * 0.17 * size))
        parts.append(s.tube('loop', loop, 0.105 * size, band, sides=2))
        tail = [(side * t * 0.62 * size, -0.42 * t * size, z + 0.12 * size - 0.1 * size * t * t) for t in (0, 0.3, 0.6, 0.85, 1)]
        parts.append(s.tube('tail', tail, 0.085 * size, shade, sides=2))
    parts.append(s.ball('knot', 0.2 * size, (0, 0, z + 0.14 * size), band, (1, 0.95, 0.85), detail=12))
    return parts


def gift():
    """Stands on the origin, which is the middle of the roof rack."""
    w, d, h = GIFT
    paper, dot, band, shade = m.clay('#2394a0', 0.45), m.clay('#bfe6d6', 0.5), m.clay('gold', 0.4), m.clay('mustard', 0.45)
    parts = [s.box('box', (w, d, h), (0, 0, h / 2), paper, 0.05), s.box('lid', (w + 0.16, d + 0.16, LID), (0, 0, h), paper, 0.05)]
    parts += _ribbon(w, d, h, band) + bow(h + LID / 2, 1.12, band, shade)
    spots = [(-0.66, 0.22), (-0.42, 0.52), (-0.7, 0.8), (-0.4, 0.94), (0.42, 0.2), (0.7, 0.46), (0.42, 0.72), (0.7, 0.94)]
    for u, v in spots:
        parts.append(r.disc(0.08, (u, -d / 2 - 0.012, v), (math.pi / 2, 0, 0), dot))
        parts.append(r.disc(0.08, (u, d / 2 + 0.012, v), (-math.pi / 2, 0, 0), dot))
        for side in (-1, 1):
            parts.append(r.disc(0.08, (side * (w / 2 + 0.012), u, v), (0, side * math.pi / 2, 0), dot))
    rope = m.clay('cream', 0.8)
    for y in (-0.5, 0.5):
        edge, top = w / 2, h + LID / 2
        path = [(-0.62, y, -0.08), (-edge - 0.05, y, 0.16), (-edge - 0.06, y, h - 0.2), (-edge - 0.13, y, h - 0.1), (-edge - 0.13, y, top - 0.05), (-edge, y, top + 0.05),
                (edge, y, top + 0.05), (edge + 0.13, y, top - 0.05), (edge + 0.13, y, h - 0.1), (edge + 0.06, y, h - 0.2), (edge + 0.05, y, 0.16), (0.62, y, -0.08)]
        parts.append(s.tube('rope', path, 0.035, rope))
    return parts


def snow_hat():
    """A heap of snow that lands on the gift. Same origin as the gift."""
    w, d, h = GIFT
    lid = s.box('lid', (w + 0.3, d + 0.3, LID), (0, 0, h + 0.03), m.snow(), 0.12)
    bpy.context.view_layer.update()
    cap = snow.cover(lid, 0.3, 0.075, slope=0.1, smooth=14)
    bpy.data.objects.remove(lid)
    heap = s.ball('heap', 0.62, (0.05, 0.05, h + 0.32), m.snow(), (1.1, 1.05, 0.62), detail=14)
    return [cap, heap]


def dog_head():
    """Looks to +Y. The neck is at the origin."""
    fur, light, dark = m.clay('#c9803f', 0.7), m.clay('cream', 0.7), m.clay('ink', 0.3, 0)
    parts = [s.ball('head', 0.31, (0, 0, 0.12), fur, (1, 0.96, 0.94), detail=20),
             s.ball('muzzle', 0.185, (0, 0.24, 0.04), light, (1.05, 1.0, 0.82), detail=16),
             s.ball('nose', 0.066, (0, 0.415, 0.095), dark, (1.25, 0.8, 0.9), detail=10),
             s.ball('blaze', 0.13, (0, 0.215, 0.27), light, (0.5, 0.62, 1.1), detail=12),
             s.ball('tongue', 0.075, (0.05, 0.31, -0.09), m.clay('rose', 0.4), (0.8, 0.9, 0.42), detail=10),
             s.cylinder('neck', 0.2, 0.3, (0, -0.05, -0.17), fur, 0.0, (0.25, 0, 0), sides=14),
             s.ring('scarf', 0.215, 0.075, (0, -0.02, -0.15), m.clay('mustard'), (0.12, 0, 0), sides=16),
             s.ball('knot', 0.09, (0.15, 0.17, -0.17), m.clay('mustard'), detail=10)]
    for side in (-1, 1):
        parts.append(s.ball('eye', 0.046, (side * 0.125, 0.262, 0.19), dark, (0.9, 0.7, 1.15), detail=10))
        parts.append(s.ball('shine', 0.014, (side * 0.125 + 0.014, 0.296, 0.212), m.glow('#ffffff', 3), detail=6))
    return parts


def dog_ear():
    """Hangs from the origin, sideways to +X. The game flips it for the other side."""
    fur = m.clay('#7a4424', 0.7)
    return [s.ball('ear', 0.2, (0.075, -0.02, -0.15), fur, (0.42, 0.72, 1.12), (0, -0.32, 0), detail=14)]


def scarf_tail():
    """The loose end of the scarf, flying backwards along -Y."""
    parts = []
    for i in range(4):
        parts.append(s.box('cloth', (0.05, 0.2, 0.15 + i * 0.012), (0, -0.1 - i * 0.185, 0), m.clay('mustard' if i % 2 == 0 else 'cream'), 0.02))
    return parts
