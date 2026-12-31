"""Small moving things of the village and the golden numbers themselves."""
import math

import bpy

from kit import materials as m
from kit import shapes as s
from kit.shapes import flow
from kit import snow, stage
from kit.bodies import lathe, melt
from models.mice.forms import arc, pipe
from models.village.props import FONT, gift


def _snowy(obj, thickness=0.06, detail=0.022, **options):
    bpy.context.view_layer.update()
    return snow.cover(obj, thickness, detail, **options)


def gold():
    """Real gold looks black without a room around it, so this one carries a little light inside."""
    material = m.metal('#ffc244', 0.27)
    shader = material.node_tree.nodes['Principled BSDF']
    shader.inputs['Emission Color'].default_value = m.rgb('#ffa01c')
    shader.inputs['Emission Strength'].default_value = 0.20
    return material


def shop_lights():
    """Three bright windows that gold can mirror."""
    stage.panel((-2.6, -3.2, 2.6), (0, 0, 0), 2.6, '#fff0d0', 260)
    stage.panel((3.0, -3.0, 0.4), (0, 0, 0), 1.6, '#ffd9a0', 120)
    stage.panel((0.2, -3.4, -2.6), (0, 0, 0), 2.2, '#ff9a4a', 110)


def digit(body):
    """One golden number, one unit tall. The middle is the pivot."""
    shop_lights()
    text = s.text('digit', body, 1.30, 0.17, (0, 0.04, 0), gold(), font=FONT, bevel=0.042)
    bpy.context.view_layer.update()
    low, high = min(p[1] for p in text.bound_box), max(p[1] for p in text.bound_box)
    wide = (min(p[0] for p in text.bound_box) + max(p[0] for p in text.bound_box)) / 2
    text.location = (-wide, 0.04, -(low + high) / 2)
    return text


def little_sign():
    """The four hooks in small. It always hangs at the top of the screen."""
    dark, wood = m.clay('#7a4a30', 0.6, 0.3), m.clay('wood', 0.6, 0.2)
    board = s.box('board', (2.62, 0.12, 0.84), (0, 0, 0), dark, 0.09)
    parts = [board, _snowy(board, 0.11, 0.032, smooth=9)]
    for z in (-0.385, 0.385):
        parts.append(s.box('trim', (2.66, 0.15, 0.065), (0, 0, z), wood, 0.025))
    for body, x in zip('2027', (-0.93, -0.31, 0.31, 0.93)):
        parts.append(s.text('ghost', body, 0.80, 0.004, (x, -0.064, -0.30), m.clay('#3f1f18', 0.9, 0), font=FONT, bevel=0.0))
    for x in (-1.0, 1.0):
        parts.append(s.tube('rope', [(x, 0, 0.42), (x, 0, 1.5)], 0.028, m.clay('mustard', 0.8)))
    return parts


def bell():
    """Hangs from the beam of the clock tower."""
    shop_lights()
    return [lathe('bell', [(0, 0), (0.09, -0.012), (0.17, -0.10), (0.195, -0.26), (0.29, -0.43), (0.31, -0.48), (0.0, -0.45)], gold()), s.ball('clapper', 0.07, (0, 0, -0.51), m.clay('wood_dark', 0.4, 0), detail=18), s.box('yoke', (0.34, 0.10, 0.08), (0, 0, 0.03), m.clay('wood_dark'), 0.02)]


def door():
    """The bakery door. The hinge is on the left."""
    wood, cream = m.clay('pine', 0.55), m.clay('cream')
    parts = [s.box('door', (0.62, 0.06, 1.0), (0.31, 0, 0.5), wood, 0.02), s.box('glass', (0.36, 0.03, 0.36), (0.31, -0.025, 0.70), m.glow('#ffb45c', 3.2), 0), s.ball('knob', 0.035, (0.53, -0.06, 0.42), m.metal())]
    parts += [s.box('bar', (0.03, 0.04, 0.38), (0.31, -0.035, 0.70), cream, 0.006), s.box('bar', (0.38, 0.04, 0.03), (0.31, -0.035, 0.70), cream, 0.006), s.box('panel', (0.40, 0.03, 0.26), (0.31, -0.022, 0.26), m.clay('pine_dark', 0.55), 0.012)]
    return parts


def mailbox(full=False):
    red, dark = m.clay('berry', 0.35, 0), m.clay('berry_dark', 0.35, 0)
    parts = [s.cylinder('post', 0.05, 0.62, (0, 0, 0.31), m.clay('wood_dark'), 0.01, sides=16), s.box('box', (0.50, 0.38, 0.28), (0, 0, 0.72), red, 0.03), s.cylinder('top', 0.19, 0.50, (0, 0, 0.85), red, 0.02, (0, math.pi / 2, 0), sides=32)]
    top = s.cylinder('lid', 0.195, 0.50, (0, 0, 0.853), red, 0.0, (0, math.pi / 2, 0), sides=32)
    parts += [_snowy(top, 0.085, 0.026, slope=0.55), s.ball('drift', 0.26, (0, 0.02, -0.02), m.snow(), (1.25, 0.95, 0.32), detail=22)]
    slot = s.box('slot', (0.34, 0.03, 0.055 if not full else 0.15), (0, -0.195, 0.80 if not full else 0.79), m.clay('ink', 0.4, 0), 0.01)
    parts += [slot, s.box('plate', (0.40, 0.02, 0.03), (0, -0.2, 0.865), dark, 0.006), s.box('flag', (0.03, 0.10, 0.20), (0.275, -0.05, 0.93 if full else 0.80), m.clay('mustard', 0.4, 0), 0.008)]
    if full:
        for x, tilt in ((-0.07, 0.2), (0.06, -0.15)):
            parts.append(s.box('letter', (0.19, 0.012, 0.13), (x, -0.225, 0.82), m.clay('cream', 0.7, 0), 0.004, (0.2, tilt, 0)))
    return parts


def letter():
    parts = [s.box('paper', (0.44, 0.03, 0.30), (0, 0, 0), m.clay('#fff6e2', 0.7, 0), 0.012)]
    parts.append(s.tube('fold', [(-0.20, -0.02, 0.135), (0, -0.022, -0.02), (0.20, -0.02, 0.135)], 0.008, m.clay('#d9bf92', 0.7, 0)))
    return parts + [s.ball('seal', 0.048, (0, -0.02, -0.01), m.clay('berry', 0.3, 0), (1, 0.5, 1), detail=18)]


def snowman_body():
    white, coal = m.snow('#f4f7ff'), m.clay('ink', 0.5, 0)
    parts = [melt([s.ball('base', 0.42, (0, 0, 0.32), white, (1.08, 1, 0.90), detail=36), s.ball('chest', 0.30, (0, 0, 0.80), white, detail=32)], 0.028, 6)] + [s.ball('button', 0.034, (0, -0.285 - (0.02 if z < 0.75 else 0), z), coal, detail=14) for z in (0.90, 0.76)]
    for side in (-1, 1):
        parts.append(s.tube('arm', [(side * 0.25, 0, 0.86), (side * 0.50, -0.05, 0.98), (side * 0.66, -0.06, 1.18)], 0.026, m.clay('wood_dark')))
        parts.append(s.tube('twig', [(side * 0.55, -0.055, 1.05), (side * 0.72, -0.08, 1.04)], 0.018, m.clay('wood_dark')))
    wool = m.clay('teal', 0.85, 0.3)
    return parts + [s.ring('scarf', 0.215, 0.066, (0, -0.005, 1.035), wool, (0.06, 0, 0)), pipe('end', flow([(0.10, -0.21, 1.0), (0.15, -0.30, 0.86), (0.16, -0.315, 0.68)], 6), 0.062, wool, 14)]


def snowman_head():
    """The neck is the pivot, so it can wobble."""
    white, coal = m.snow('#f4f7ff'), m.clay('ink', 0.5, 0)
    parts = [s.ball('head', 0.245, (0, 0, 0.19), white, (1.04, 1, 0.96), detail=32), s.cylinder('nose', 0.046, 0.30, (0.03, -0.36, 0.175), m.clay('carrot', 0.5), 0.0, (math.pi / 2, 0, 0.12), top=0.006, sides=16), arc((0, -0.225, 0.085), 0.17, '#1b2036', -0.8, 0.015)]
    for side in (-1, 1):
        parts += [s.ball('eye', 0.032, (side * 0.088, -0.222, 0.245), coal, detail=16), s.ball('cheek', 0.042, (side * 0.155, -0.185, 0.135), m.clay('#f0a9a4', 0.8, 0), (1, 0.4, 0.8), detail=14)]
    felt = m.clay('plum', 0.7, 0.2)
    return parts + [s.cylinder('brim', 0.25, 0.035, (0.02, 0.01, 0.375), felt, 0.012, (0.05, 0.10, 0), sides=36), s.cylinder('hat', 0.165, 0.25, (0.035, 0.015, 0.50), felt, 0.025, (0.05, 0.10, 0), top=0.18, sides=32), s.cylinder('band', 0.172, 0.055, (0.025, 0.012, 0.415), m.clay('mustard', 0.6, 0), 0.005, (0.05, 0.10, 0), sides=32)]


def snow_lump(wide=0.62, tall=0.34):
    """A piece of roof snow, or the heap it becomes."""
    white = m.snow('#f4f7ff')
    return melt([s.ball('lump', wide * 0.55, (0, 0, tall * 0.35), white, (1.1, 0.8, tall / wide * 1.1), detail=24), s.ball('lump', wide * 0.34, (wide * 0.36, -0.02, tall * 0.22), white, (1.1, 0.9, 0.75), detail=20), s.ball('lump', wide * 0.36, (-wide * 0.36, 0, tall * 0.20), white, (1.1, 0.9, 0.7), detail=20)], 0.026, 9)


def moon(awake=False):
    """An old friend who sleeps most of the year."""
    pale = m.glow('#ffe9bd', 0.95)
    parts = [s.ball('moon', 1.0, (0, 0, 0), pale, detail=64)]
    for x, z, r in ((-0.48, 0.52, 0.16), (0.60, 0.36, 0.11), (0.42, -0.60, 0.14), (-0.62, -0.38, 0.10), (0.08, 0.76, 0.08)):
        y = -math.sqrt(max(0.05, 1 - x * x - z * z))
        parts.append(s.ball('crater', r, (x, y * 0.985, z), m.glow('#f1cf96', 0.80), (1, 0.12, 1), detail=22))
    if awake:
        parts += [s.ball('eye', 0.105, (side * 0.30, -0.985, 0.10), m.clay('#4a2f24', 0.2, 0), (0.85, 0.4, 1.25), detail=24) for side in (1,)] + [arc((-0.30, -1.0, 0.09), 0.28, '#4a2f24', 0.85, 0.034), arc((0, -1.03, -0.22), 0.52, '#4a2f24', -0.85, 0.034)]
    else:
        parts += [arc((side * 0.30, -1.0, 0.12), 0.28, '#4a2f24', -0.75, 0.032) for side in (-1, 1)] + [arc((0, -1.03, -0.24), 0.26, '#4a2f24', -0.7, 0.028)]
    return parts + [s.ball('cheek', 0.13, (side * 0.56, -0.86, -0.14), m.glow('#f3a889', 0.85), (1, 0.3, 0.75), (0, 0, side * 0.5), detail=20) for side in (-1, 1)]


def present(paper, ribbon):
    return gift((0, 0, 0), (0.52, 0.5, 0.44), paper, ribbon, 0.35)
