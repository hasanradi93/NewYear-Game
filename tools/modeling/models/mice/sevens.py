"""Four things that are secretly a 7, and what stands in their places when the 7 hides somewhere else."""
import math


from kit import materials as m
from kit import shapes as s
from kit.bodies import lathe
from kit.shapes import flow
from models.mice.disguises import _snowy, chimney_stack, _station
from models.mice.forms import arc, pipe, striped


def _drift(size=0.3, at=(0, 0, 0)):
    return s.ball('drift', size, (at[0], at[1] + 0.02, at[2] - 0.03), m.snow(), (1.3, 0.9, 0.34), detail=24)


def _straight(tall, wide=0.31, foot=-0.08, sharp=0.06):
    """A 7 with a firm corner: the flat top from left to right, then the long leg."""
    top = tall * 0.965
    corner = [(wide - sharp, 0, top), (wide - sharp * 0.25, 0, top - sharp * 0.2), (wide - sharp * 0.15, 0, top - sharp * 1.2)]
    leg = [(wide + (foot - wide) * t, 0, top - sharp * 1.2 - (top - sharp * 1.2) * t) for t in (i / 12 for i in range(1, 13))]
    flat = [(-wide + (2 * wide - sharp) * t, 0, top) for t in (i / 10 for i in range(10))]
    return flat + corner + leg


def lantern(at, size=0.24):
    x, y, z = at
    iron = m.clay('charcoal', 0.45)
    hat = s.cylinder('hat', size * 0.86, size * 0.55, (x, y, z + size * 0.85), iron, 0.012, (0, 0, 0.4), top=size * 0.12, sides=6)
    return [s.box('glass', (size, size, size * 1.2), (x, y, z), m.glow('#ffc06a', 9), 0.03, (0, 0, 0.4), top=1.22), s.box('floor', (size * 1.1, size * 1.1, 0.03), (x, y, z - size * 0.62), iron, 0.01, (0, 0, 0.4)), hat, _snowy(hat, 0.055, 0.022, slope=0.25)]


def lamp():
    """7: a street lamp with a long arm."""
    iron = m.clay('#2b3350', 0.42)
    line = _straight(1.62, 0.47, -0.10, 0.12)
    parts = [pipe('arm', line, 0.062, iron, 22), s.cylinder('foot', 0.16, 0.16, (-0.10, 0, 0.06), iron, 0.03, top=0.09, sides=24), _drift(0.3, (-0.10, 0, 0))]
    parts += [s.ball('tip', 0.085, line[0], iron, detail=20), s.tube('hook', [(-0.40, 0, 1.52), (-0.40, 0, 1.38)], 0.022, iron)] + lantern((-0.40, 0, 1.17))
    parts.append(_snowy(pipe_top(line, iron, 0.055), 0.075, 0.026, slope=0.45))
    return parts


def pipe_top(line, material, thick):
    """The flat top of the 7 alone, so that only this part gets snow."""
    return pipe('flat', line[:11], thick, material, 18)


def candy_cane():
    """7: the biggest sweet in front of the bakery."""
    line = _straight(1.36, 0.40, -0.10, 0.10)
    return [striped('cane', flow(line, 3), 0.098, '#fff4ea', 'berry', 0.17, 0.35), s.ball('end', 0.099, line[0], m.clay('#fff4ea', 0.3, 0), detail=24), _drift(0.32, (-0.10, 0, 0)),
            _snowy(pipe_top(line, m.clay('cream'), 0.09), 0.065, 0.026, slope=0.55)]


def hockey_stick():
    """7: somebody left the ice in a hurry."""
    wood, tape = m.clay('#d9a05c', 0.5), m.clay('berry', 0.6, 0)
    line = _straight(1.42, 0.36, -0.12, 0.14)
    parts = [pipe('shaft', line[9:], 0.048, wood, 18)]
    parts.append(s.box('blade', (0.60, 0.075, 0.165), (-0.02, 0, 1.352), wood, 0.03))
    for x in (-0.27, -0.17, -0.07):
        parts.append(s.box('tape', (0.055, 0.085, 0.175), (x, 0, 1.352), tape, 0.012))
    foot = line[-4]
    parts.append(pipe('grip', line[-4:], 0.056, tape, 18))
    parts += [_drift(0.24, (-0.12, 0, 0)), _snowy(s.box('ledge', (0.56, 0.07, 0.02), (-0.03, 0, 1.43), wood, 0.004), 0.055, 0.022, slope=0.4)]
    return parts


def signpost():
    """7: points into the forest. The mice have signed it."""
    wood, dark = m.clay('#b57a48', 0.7, 0.4), m.clay('wood_dark', 0.6, 0)
    leg = [(0.30 - 0.40 * t, 0.02, 1.42 * (1 - t)) for t in (i / 10 for i in range(11))]
    parts = [pipe('post', leg, 0.072, m.clay('#8d5a36', 0.7, 0.4), 18)]
    plank = s.box('plank', (0.74, 0.10, 0.235), (0.02, -0.03, 1.335), wood, 0.025)
    tip = s.prism('tip', 0.235, 0.10, 0.19, (-0.335, -0.03, 1.335), wood, 0.012, (0, -math.pi / 2, 0))
    parts += [plank, tip, _snowy(plank, 0.08, 0.026, slope=0.5), _drift(0.32, (-0.10, 0, 0))]
    parts.append(s.ball('pad', 0.045, (0.04, -0.085, 1.315), dark, (1.15, 0.25, 0.85), detail=16))
    for x, z in ((-0.03, 1.365), (0.015, 1.392), (0.066, 1.392), (0.11, 1.365)):
        parts.append(s.ball('toe', 0.0175, (x, -0.085, z), dark, (1, 0.4, 1.2), detail=10))
    return parts


def skates():
    """On the board by the pond, instead of the ring."""
    white, steel = m.clay('#fdf4e6', 0.5), m.metal('#b9c4dc', 0.25)
    parts = _station()
    for x, tilt in ((-0.19, 0.10), (0.20, -0.08)):
        boot = [s.box('shaft', (0.17, 0.12, 0.30), (0, 0, 0.0), white, 0.05), s.ball('toe', 0.105, (-0.115, 0, -0.145), white, (1.45, 0.72, 0.78), detail=22), s.box('blade', (0.40, 0.022, 0.035), (-0.075, 0, -0.27), steel, 0.01),
                s.box('stand', (0.03, 0.025, 0.06), (-0.17, 0, -0.235), steel, 0), s.box('stand', (0.03, 0.025, 0.06), (0.03, 0, -0.235), steel, 0), s.ring('fur', 0.075, 0.03, (0, 0, 0.155), m.clay('berry', 0.8, 0.2))]
        shoe = s.group('skate', boot, (x, -0.15, 0.80))
        shoe.rotation_euler = (0, tilt, 0)
        parts += [s.tube('lace', [(x, -0.12, 0.98), (0.0, -0.08, 1.27)], 0.014, m.clay('berry')), shoe]
    return parts


def cupcake():
    """The bakery sign on days without doughnuts."""
    paper, cream = m.clay('teal', 0.5, 0), m.clay('#fbe3d3', 0.45, 0)
    parts = [lathe('cup', [(0, -1.0), (0.22, -1.0), (0.31, -0.66), (0.0, -0.66)], paper)]
    for i, (radius, z) in enumerate(((0.33, -0.62), (0.26, -0.49), (0.18, -0.38), (0.10, -0.29))):
        parts.append(s.ball('cream', radius, (0.015 * (i % 2), 0, z), cream, (1, 1, 0.42), detail=28))
    parts += [s.ball('cherry', 0.085, (0.02, -0.02, -0.19), m.clay('berry', 0.15, 0), detail=22), s.tube('chain', [(0, 0, 0), (0, 0, -0.14)], 0.018, m.clay('charcoal', 0.45))]
    return parts


def gingerbread():
    dough, icing = m.clay('#b8703a', 0.7, 0.2), m.clay('#fff6e6', 0.4, 0)
    parts = [s.ball('head', 0.235, (0, 0, 0.93), dough, (1.05, 0.34, 1.0), detail=30), s.ball('trunk', 0.24, (0, 0, 0.55), dough, (1, 0.33, 1.2), detail=30)]
    for side in (-1, 1):
        parts += [pipe('arm', [(side * 0.12, 0, 0.66), (side * 0.40, 0, 0.74)], 0.092, dough, 18), s.ball('hand', 0.105, (side * 0.42, 0, 0.75), dough, (1, 0.8, 1), detail=20), pipe('leg', [(side * 0.09, 0, 0.42), (side * 0.17, 0, 0.12)], 0.105, dough, 18),
                  s.ball('foot', 0.12, (side * 0.18, 0, 0.11), dough, (1, 0.8, 1), detail=20), s.ball('eye', 0.03, (side * 0.085, -0.085, 0.965), icing, detail=14), s.tube('cuff', [(side * 0.355, -0.085, 0.64), (side * 0.325, -0.095, 0.73), (side * 0.345, -0.085, 0.83)], 0.016, icing)]
    parts += [arc((0, -0.09, 0.885), 0.17, '#fff6e6', -0.8, 0.016), _drift(0.34)]
    return parts + [s.ball('button', 0.036, (0, -0.095, z), m.clay('berry', 0.3, 0), detail=14) for z in (0.68, 0.54, 0.40)]


def bells():
    gold = m.metal('gold', 0.24)
    parts = []
    from models.mice.disguises import bow
    for side in (-1, 1):
        bell = [lathe('bell', [(0, 0), (0.07, -0.01), (0.12, -0.08), (0.14, -0.20), (0.205, -0.32), (0.215, -0.355), (0.0, -0.33)], gold), s.ball('clapper', 0.05, (0, 0, -0.385), m.clay('wood_dark', 0.4, 0), detail=16)]
        handle = s.group('bell', bell, (side * 0.13, -0.02, 0.10))
        handle.rotation_euler = (0, -side * 0.32, 0)
        parts.append(handle)
    return parts + bow((0, -0.12, 0.12), 0.38)


def plain_chimney():
    parts = chimney_stack()
    parts.append(lathe('pot', [(0.0, 0.5), (0.17, 0.5), (0.14, 0.62), (0.13, 0.80), (0.165, 0.84), (0.165, 0.88), (0.10, 0.88), (0.10, 0.80), (0.0, 0.78)], m.clay('coral', 0.6), (0.05, 0, 0)))
    return parts


def straight_lamp():
    iron = m.clay('#2b3350', 0.42)
    return [s.cylinder('pole', 0.05, 1.3, (0, 0, 0.65), iron, 0, sides=18), s.cylinder('foot', 0.15, 0.16, (0, 0, 0.06), iron, 0.03, top=0.08, sides=24), _drift(0.3)] + lantern((0, 0, 1.47), 0.27)


def birdhouse():
    """Hangs from the old branch."""
    roof = s.prism('roof', 0.62, 0.46, 0.26, (0, 0, -0.95), m.clay('berry'), 0.02)
    return [s.tube('rope', [(0, 0, 0.05), (0, 0, -0.70)], 0.024, m.clay('mustard', 0.8)), s.box('house', (0.40, 0.34, 0.42), (0, 0, -1.14), m.clay('mint'), 0.03), roof, _snowy(roof, 0.09, 0.026, slope=0.3), s.box('door', (0.13, 0.02, 0.17), (0, -0.172, -1.10), m.clay('ink'), 0.03),
            s.cylinder('perch', 0.018, 0.14, (0, -0.22, -1.22), m.clay('wood'), 0.0, (math.pi / 2, 0, 0), sides=10)]
