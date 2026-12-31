"""Lamps, gifts, fences and the golden year."""
import math
import os
import random

import bpy

from kit import materials as m
from kit import shapes as s
from kit import snow, stage

FONT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'fonts', 'SansitaSwashed-ExtraBold.ttf'))


def street_lamp(at=(0, 0, 0), height=1.5, energy=26, lit=True):
    iron = m.clay('charcoal', 0.45)
    parts = [s.cylinder('foot', 0.09, 0.12, (0, 0, 0.06), iron, 0.02, top=0.06),
             s.cylinder('pole', 0.032, height, (0, 0, height / 2), iron, 0.0, sides=14),
             s.box('glass', (0.17, 0.17, 0.22), (0, 0, height + 0.12), m.glow('#ffc06a', 12), 0.02, top=1.25),
             s.box('collar', (0.21, 0.21, 0.035), (0, 0, height), iron, 0.01),
             s.cylinder('hat', 0.19, 0.12, (0, 0, height + 0.29), iron, 0.015, top=0.03, sides=4)]
    bpy.context.view_layer.update()
    parts.append(snow.cover(parts[-1], 0.07, 0.03, slope=0.25, smooth=8))
    handle = s.group('lamp', [p for p in parts if p], at, 0.4)
    if lit:
        light = stage.lamp((0, 0, height + 0.12), '#ffae5c', energy, 0.1)
        light.parent = handle
    return handle


def gift(at=(0, 0, 0), size=(0.5, 0.5, 0.42), paper='berry', ribbon='cream', rot=0.0, scale=1.0, frosted=False):
    w, d, h = size
    wrap, band = m.clay(paper, 0.5), m.clay(ribbon, 0.4)
    lid = s.box('lid', (w * 1.1, d * 1.1, h * 0.24), (0, 0, h * 0.9), wrap, 0.025)
    parts = [s.box('box', (w, d, h * 0.86), (0, 0, h * 0.43), wrap, 0.025), lid]
    for a, b in ((w * 1.115, 0.17), (0.17, d * 1.115)):
        along = a > b
        parts.append(s.box('band', (a if along else w * 0.17, d * 0.17 if along else b, h * 0.255), (0, 0, h * 0.9), band, 0.012))
        parts.append(s.box('band', ((a - 0.1 * w) if along else w * 0.17, d * 0.17 if along else (b - 0.1 * d), h * 0.87), (0, 0, h * 0.43), band, 0.012))
    top = h * 1.02
    for side in (-1, 1):
        loop = []
        for i in range(17):
            a = i / 16 * math.tau
            loop.append((side * (1 - math.cos(a)) * w * 0.17, math.sin(a) * d * 0.09, top + 0.03 + (1 - math.cos(a)) * h * 0.13 + abs(math.sin(a)) * h * 0.1))
        parts.append(s.tube('bow', loop, w * 0.045, band))
        tail = [(side * w * t * 0.42, -d * 0.12 * t * 2, top + 0.02 - h * 0.05 * t) for t in (0, 0.35, 0.7, 1)]
        parts.append(s.tube('tail', tail, w * 0.032, band))
    parts.append(s.ball('knot', w * 0.075, (0, 0, top + 0.035), band, (1, 1, 0.8)))
    if frosted:
        bpy.context.view_layer.update()
        parts.append(snow.cover(lid, 0.05, 0.025, smooth=6))
    return s.group('gift', [p for p in parts if p], at, rot, scale)


def year(body, at=(0, 0, 0), size=3.0, depth=0.55, material=None, snow_depth=0.16, rot=0.0):
    """The year, for example '2028', as big golden numbers with snow resting on them."""
    letters = s.text('year', body, size, depth, (0, 0, 0), material or m.metal('gold', 0.3), font=FONT, bevel=size * 0.022)
    bpy.context.view_layer.update()
    parts = [letters, snow.cover(letters, snow_depth, size * 0.018, slope=0.55, smooth=10)]
    return s.group('year', [p for p in parts if p], at, rot)


def fence(start, end, posts=7, height=0.42, seed=2):
    rng = random.Random(seed)
    parts = []
    wood = m.clay('wood')
    spots = [tuple(a + (b - a) * i / (posts - 1) for a, b in zip(start, end)) for i in range(posts)]
    for x, y, z in spots:
        parts.append(s.box('post', (0.085, 0.085, height), (x, y, z + height / 2), wood, 0.02, (0, rng.uniform(-0.07, 0.07), 0)))
    for level in (0.42, 0.78):
        parts.append(s.tube('rail', [(x, y, z + height * level) for x, y, z in spots], 0.024, wood))
    bpy.context.view_layer.update()
    caps = [snow.cover(p, 0.06, 0.024, slope=0.5, smooth=5) for p in parts[:posts]]
    rail = snow.cover(parts[-1], 0.04, 0.022, slope=0.2, smooth=5)
    return s.group('fence', parts + [c for c in caps + [rail] if c])
