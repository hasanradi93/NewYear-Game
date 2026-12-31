"""The clock tower with its empty sign, the bakery and the other houses of the panorama.

Every builder returns its handle and `marks`: named points in its own space that the game needs later.
"""
import math

import bpy

from kit import materials as m
from kit import shapes as s
from kit import snow
from models.village import buildings
from models.mice.forms import flow
from models.village.props import FONT

DIGITS = '2027'
SLOTS = (-0.93, -0.31, 0.31, 0.93)


def _snowy(obj, thickness, detail, **options):
    bpy.context.view_layer.update()
    return snow.cover(obj, thickness, detail, **options)


def clock_tower(at, rot, scale=1.0):
    wall, timber, stone = m.clay('cream'), m.clay('wood_dark'), m.clay('stone')
    parts = [s.box('base', (2.25, 2.25, 0.3), (0, 0, 0.15), stone, 0.05), s.box('body', (1.8, 1.8, 2.6), (0, 0, 1.55), wall, 0.03),
             s.box('storey', (1.86, 1.86, 1.12), (0, 0, 3.46), wall, 0.03)]
    for x in (-1, 1):
        parts.append(s.box('corner', (0.13, 0.13, 3.72), (x * 0.9, -0.9, 2.14), timber, 0.02))
        parts.append(s.box('corner', (0.13, 0.13, 3.72), (x * 0.9, 0.9, 2.14), timber, 0.02))
    for z, wide, thick in ((2.88, 2.1, 0.13), (4.05, 2.2, 0.14)):
        ledge = s.box('ledge', (wide, wide, thick), (0, 0, z), timber, 0.02)
        parts += [ledge, _snowy(ledge, 0.09, 0.035, smooth=8)]
    parts += _face((0, -0.95, 3.46), 0.46)
    parts += _tower_door()
    parts += _sign_board()
    for x in (-1, 1):
        for y in (-1, 1):
            parts.append(s.box('post', (0.14, 0.14, 0.72), (x * 0.74, y * 0.74, 4.46), timber, 0.02))
    parts.append(s.box('beam', (1.7, 0.12, 0.12), (0, 0, 4.78), timber, 0.02))
    roof = s.cylinder('roof', 1.62, 1.42, (0, 0, 5.51), m.clay('berry'), 0.03, (0, 0, math.pi / 4), top=0.07, sides=4)
    roof.data.polygons.foreach_set('use_smooth', [False] * len(roof.data.polygons))
    parts += [roof, _snowy(roof, 0.12, 0.045, slope=0.2, smooth=9), s.ball('tip', 0.12, (0, 0, 6.33), m.metal('gold', 0.3), detail=20)]
    for x in (-0.52, 0.52):
        parts += buildings.window(x, -0.91, 1.12, 0.3, 0.42, True, 'wood')
    marks = {'clock': (0, -1.0, 3.46), 'bell': (0, -0.2, 4.74), 'ledge_left': (-0.72, -1.0, 4.15), 'ledge_right': (0.72, -1.0, 4.15),
             'tip': (0, 0, 6.42), 'door': (0, -1.0, 0.3), 'board_left': (-1.12, -1.06, 2.62), 'board_right': (1.12, -1.06, 2.62), 'board': (0, -1.09, 2.19)}
    marks.update({f'hook{i}': (x, -1.1, 2.19) for i, x in enumerate(SLOTS)})
    return s.group('tower', [p for p in parts if p], at, rot, scale), marks


def _face(at, radius):
    """A glowing clock without hands. The game turns the hands."""
    x, y, z = at
    parts = [s.cylinder('face', radius, 0.05, at, m.glow('#ffeec2', 1.05), 0.0, (math.pi / 2, 0, 0), sides=48),
             s.ring('rim', radius * 1.05, 0.055, (x, y - 0.02, z), m.metal('gold', 0.3), (math.pi / 2, 0, 0))]
    for hour in range(12):
        a = hour / 12 * math.tau
        big = hour % 3 == 0
        parts.append(s.box('tick', (0.045 if big else 0.026, 0.02, 0.11 if big else 0.06), (x + math.sin(a) * radius * 0.8, y - 0.035, z + math.cos(a) * radius * 0.8), m.clay('#6b3b2a', 0.5, 0), 0.006, (0, a, 0)))
    return parts


def _tower_door():
    wood, frame = m.clay('berry'), m.clay('wood_dark')
    step = s.box('step', (1.0, 0.42, 0.16), (0, -1.3, 0.08), m.clay('stone'), 0.03)
    parts = [s.box('frame', (0.66, 0.1, 0.82), (0, -0.91, 0.7), frame, 0.02), s.cylinder('frame', 0.33, 0.1, (0, -0.91, 1.11), frame, 0.02, (math.pi / 2, 0, 0)),
             s.box('door', (0.52, 0.1, 0.8), (0, -0.95, 0.69), wood, 0.02), s.cylinder('door', 0.26, 0.1, (0, -0.95, 1.09), wood, 0.02, (math.pi / 2, 0, 0)),
             s.ball('knob', 0.035, (0.17, -1.02, 0.7), m.metal()), step, _snowy(step, 0.05, 0.03, smooth=5)]
    for x in (-0.13, 0.0, 0.13):
        parts.append(s.box('plank', (0.012, 0.02, 0.98), (x, -1.0, 0.79), m.clay('berry_dark'), 0))
    return parts


def _sign_board():
    """Four hooks, and dark empty places in the wood where the numbers used to hang."""
    dark, pale, iron = m.clay('#7a4a30', 0.6), m.clay('#3f1f18', 0.9, 0), m.metal('#a9b0c8', 0.3)
    board = s.box('board', (2.66, 0.11, 0.86), (0, -1.0, 2.19), dark, 0.05)
    parts = [board, _snowy(board, 0.10, 0.035, smooth=8)]
    for z in (1.79, 2.59):
        parts.append(s.box('trim', (2.72, 0.13, 0.055), (0, -1.0, z), m.clay('wood'), 0.02))
    for body, x in zip(DIGITS, SLOTS):
        parts.append(s.text('ghost', body, 0.72, 0.004, (x, -1.058, 1.93), pale, font=FONT, bevel=0.0))
        parts.append(s.tube('hook', flow([(x, -1.05, 2.545), (x, -1.13, 2.54), (x, -1.15, 2.49), (x, -1.12, 2.46)], 5), 0.017, iron))
    for x in (-1.2, 1.2):
        parts.append(s.tube('rope', [(x, -1.0, 2.6), (x * 0.76, -1.0, 2.86)], 0.022, m.clay('mustard')))
    return parts


def bakery(at, rot, scale=1.0):
    wide, deep, tall = 2.35, 1.7, 1.32
    front = -deep / 2
    shell = buildings.house('bakery', (0, 0, 0), 0, 1, (wide, deep, tall), 'coral', 'plum', 'pine', chimney=1, upstairs=True, wreathed=False, snow_depth=0.13)
    timber, cream = m.clay('wood_dark'), m.clay('cream')
    parts = [shell]
    parts += [s.box('frame', (1.12, 0.14, 0.86), (0.5, front - 0.04, 0.72), cream, 0.03), s.box('shop', (1.0, 0.04, 0.74), (0.5, front - 0.12, 0.72), m.glow('#ffb35c', 1.25), 0),
              s.box('sill', (1.24, 0.26, 0.06), (0.5, front - 0.14, 0.27), cream, 0.02)]
    for z in (0.34, 0.68):
        parts.append(s.box('shelf', (1.0, 0.16, 0.03), (0.5, front - 0.17, z), timber, 0.008))
    crust, cocoa, pink = m.clay('#c47a35', 0.5), m.clay('#7a4326', 0.5), m.clay('rose', 0.4)
    for i, x in enumerate((0.13, 0.36, 0.62, 0.86)):
        parts.append(s.ball('loaf', 0.105, (x, front - 0.19, 0.43), crust if i % 2 else cocoa, (1.05, 0.7, 0.8), detail=16))
        parts.append(s.cylinder('cake', 0.07, 0.09, (x + 0.03, front - 0.19, 0.745), pink if i % 2 else crust, 0.02, top=0.085, sides=16))
        parts.append(s.ball('cream', 0.075, (x + 0.03, front - 0.19, 0.81), cream, (1, 1, 0.75), detail=14))
    parts += _doorway(-0.56, front) + _awning(wide, front, 1.36)
    lamp_arm = flow([(wide / 2 - 0.05, front + 0.05, 1.98), (wide / 2 + 0.4, front - 0.06, 2.06), (wide / 2 + 0.92, front - 0.1, 2.0)], 6)
    iron = m.clay('charcoal', 0.45)
    parts += [s.tube('arm', lamp_arm, 0.032, iron), s.tube('brace', [(wide / 2, front + 0.02, 1.62), (wide / 2 + 0.42, front - 0.05, 2.02)], 0.022, iron)]
    marks = {'bakery_door': (-0.56, front - 0.13, 0.13), 'sign': (wide / 2 + 0.66, front - 0.09, 2.03), 'chimney_top': (wide * 0.27, deep * 0.16, 2.95), 'awning': (0.0, front - 0.5, 1.45),
             'bakery_ridge': (0, front - 0.12, 2.86), 'bakery_roof': (wide * 0.22, front + 0.3, 2.2)}
    return s.group('bakery', [p for p in parts if p], at, rot, scale), marks


def _doorway(x, front):
    """A warm open doorway. The door itself is a separate picture that swings in the game."""
    return [s.box('door_frame', (0.76, 0.16, 1.1), (x, front - 0.03, 0.66), m.clay('cream'), 0.025), s.box('inside', (0.62, 0.03, 1.0), (x, front - 0.115, 0.62), m.glow('#e88a3c', 0.55), 0),
            s.box('step', (0.9, 0.3, 0.1), (x, front - 0.2, 0.06), m.clay('stone'), 0.025)]


def _awning(wide, front, z):
    """Red and white cloth with round flaps."""
    parts, stripes = [], 11
    step = (wide + 0.1) / stripes
    tilt = 0.52
    for i in range(stripes):
        x = -wide / 2 - 0.05 + step * (i + 0.5)
        cloth = m.clay('berry' if i % 2 == 0 else 'cream', 0.7)
        parts.append(s.box('cloth', (step * 1.01, 0.62, 0.035), (x, front - 0.28, z), cloth, 0.008, (tilt, 0, 0)))
        parts.append(s.cylinder('flap', step * 0.5, 0.03, (x, front - 0.555, z - 0.165), cloth, 0.006, (math.pi / 2, 0, 0), sides=18))
    lid = s.box('lid', (wide + 0.1, 0.42, 0.02), (0, front - 0.2, z + 0.07), m.snow(), 0.0, (tilt, 0, 0))
    parts += [lid, _snowy(lid, 0.09, 0.03, smooth=8)]
    return parts
