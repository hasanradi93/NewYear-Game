"""The gift in pieces that can jump apart, the golden year inside it, and a firefly that helps."""
import math

from kit import materials as m
from kit import shapes as s
from kit import snow
from models.box import forms as f
from models.box import paint
from models.village import nature
from models.village.props import FONT

WIDE, HIGH = 0.4, 0.28


def body():
    red, band, dark = m.clay('berry', 0.45), m.clay('#ffdf9a', 0.4), m.clay('#5f1020', 0.8, 0)
    w, h, t = WIDE / 2, HIGH, 0.022
    profile = [(-0.02, 0.0), (0, 0.02), (0, h - 0.012), (-0.006, h), (-t, h), (-t, 0.05)]
    parts = [f.turned_frame('box', w, w, 0.035, profile, [red, dark], lambda row, _: 1 if row == 4 else 0, corner=2, caps=(True, True))]
    parts[0].data.polygons[-1].material_index = 1
    for wide, deep in ((WIDE + 0.014, 0.085), (0.085, WIDE + 0.014)):
        parts.append(s.box('band', (wide, deep, h - 0.012), (0, 0, (h - 0.012) / 2), band, 0.004))
    # The bands would close the open box, so they only cover its walls.
    for part in parts[1:]:
        hole = part.modifiers.new('hollow', 'BOOLEAN')
        hole.object = _cutter()
        hole.solver = 'EXACT'
    return parts


def _cutter():
    import bpy
    known = bpy.data.objects.get('cutter')
    if known:
        return known
    cut = s.box('cutter', (WIDE - 0.05, WIDE - 0.05, 1.0), (0, 0, 0.56), None, 0)
    cut.hide_render = True
    return cut


def cover():
    """The lid of the gift. Its origin is the middle of its lower edge."""
    red, band = m.clay('berry', 0.45), m.clay('#ffdf9a', 0.4)
    w = WIDE + 0.045
    parts = [s.box('lid', (w, w, 0.085), (0, 0, 0.042), red, 0.014)]
    for wide, deep in ((w + 0.012, 0.09), (0.09, w + 0.012)):
        parts.append(s.box('band', (wide, deep, 0.093), (0, 0, 0.043), band, 0.006))
    return parts


def bow():
    """One half of the bow, to the right. The game mirrors it for the left half."""
    band = m.clay('#ffdf9a', 0.4)
    loop = []
    for i in range(15):
        a = i / 14 * math.tau
        loop.append(((1 - math.cos(a)) * 0.09, math.sin(a) * 0.045, 0.012 + (1 - math.cos(a)) * 0.05 + abs(math.sin(a)) * 0.045))
    tail = [(0.17 * t, -0.075 * t - 0.02 * math.sin(t * 3), 0.012 + 0.018 * math.sin(t * 5)) for t in (0, 0.3, 0.6, 1)]
    return [s.tube('loop', loop, 0.023, band), s.tube('tail', tail, 0.018, band), s.ball('knot', 0.034, (0, 0, 0.028), band, (1, 1, 0.8), detail=9)]


def year():
    """The golden 2027 that turns in the light. The middle of the numbers is the origin."""
    gold = m.metal('gold', 0.25)
    letters = s.text('year', '2027', 1.0, 0.17, (0, 0, -0.33), gold, font=FONT, bevel=0.028)
    letters.data.resolution_u = 3
    letters.data.bevel_resolution = 1
    import bpy
    bpy.context.view_layer.update()
    white = snow.cover(letters, 0.05, 0.03, slope=0.6, smooth=6)
    return [part for part in (letters, white) if part]


def star():
    """A small brass star with soft edges."""
    return [nature.star((0, 0, 0), 0.5, m.metal('gold', 0.25), 0.4)]


def firefly():
    """A round little beetle with a lamp. It looks to -Y."""
    shell, ink = m.clay('#3a4478', 0.4, 0), m.clay('ink', 0.4, 0)
    parts = [s.ball('lamp', 0.05, (0, 0.045, 0.0), paint.lamp(False, '#fff0a0'), (0.95, 1.25, 0.9), detail=10), s.ball('body', 0.042, (0, -0.02, 0.008), shell, detail=10),
             s.ball('head', 0.034, (0, -0.066, 0.014), ink, detail=9)]
    for side in (-1, 1):
        parts += [s.ball('eye', 0.0115, (side * 0.017, -0.092, 0.024), m.glow('#ffffff', 2), detail=6), s.tube('feeler', [(side * 0.01, -0.08, 0.04), (side * 0.03, -0.1, 0.075)], 0.004, ink)]
    return parts


def wing():
    """The right wing of the firefly, flat, with its root at the origin."""
    white = m.glow('#cfe6ff', 1)
    return [s.ball('wing', 0.05, (0.05, 0.02, 0), white, (1.2, 0.62, 0.06), detail=9)]
