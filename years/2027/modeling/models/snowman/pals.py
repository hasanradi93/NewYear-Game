"""More friends of the snowman: a mole with glasses, a fish in the ice, the robin who helps the player."""
import math
import random

from mathutils import noise, Vector

from kit import materials as m
from kit import shapes as s
from kit.bodies import melt
from models.snowman import forms as f


def mole(state='look'):
    fur, pink = m.clay('#6d5470', 0.85, 0.3), m.clay('#f2a29a', 0.6, 0)
    parts = [melt([s.ball('body', 0.44, (0, 0.04, 0.10), fur, (1.0, 0.92, 1.25), detail=40), s.ball('head', 0.40, (0, -0.05, 0.52), fur, (1.08, 1.0, 0.92), detail=40),
                     s.ball('snout', 0.19, (0, -0.42, 0.44), fur, (1.1, 1.15, 0.85), detail=32)], 0.022, 8)]
    parts.append(s.ball('nose', 0.10, (0, -0.645, 0.49), m.clay('#ff8f8a', 0.35, 0), (1.2, 0.85, 0.95), detail=28))
    gold = m.metal('gold', 0.25)
    for side in (-1, 1):
        x, y, z = side * 0.20, -0.455, 0.665
        parts.append(s.ball('white', 0.165, (x, y + 0.085, z), m.clay('#fffdf2', 0.2, 0), (1, 0.60, 1), detail=36))
        if state == 'look':
            parts += f.bead((x - side * 0.035, y + 0.0, z + 0.0), 0.062, (1, 0.35, 1.15), shine=0.34)
        else:
            parts.append(f.arc((x, y - 0.005, z - 0.02), 0.17, '#2b1f33', 1.0, 0.02))
        parts.append(s.ring('glass', 0.178, 0.026, (x, y - 0.02, z), gold, (math.pi / 2, 0, side * 0.12)))
        parts.append(s.tube('strap', [(side * 0.365, y - 0.0, z), (side * 0.44, y + 0.30, z + 0.02)], 0.02, gold))
        parts.append(s.ball('cheek', 0.075, (side * 0.27, -0.375, 0.44), m.clay('#e88a92', 0.8, 0), (1.1, 0.4, 0.75), (0, 0, side * 0.6), detail=20))
        palm = [s.ball('hand', 0.13, (side * 0.40, -0.36, 0.12), pink, (1.1, 0.7, 0.9), detail=24)]
        palm += [s.ball('finger', 0.048, (side * 0.40 + k * 0.075, -0.45, 0.05 - abs(k) * 0.02), pink, (0.8, 0.9, 1.5), detail=14) for k in (-1, 0, 1)]
        parts += palm
        parts.append(s.ball('ear', 0.07, (side * 0.40, 0.0, 0.70), pink, (0.6, 0.6, 1), detail=16))
    parts.append(s.tube('bridge', [(-0.03, -0.44, 0.685), (0.03, -0.44, 0.685)], 0.022, gold))
    parts += [s.box('tooth', (0.055, 0.025, 0.075), (side * 0.031, -0.575, 0.335), m.clay('#fffaf0', 0.3, 0), 0.012) for side in (-1, 1)]
    for lean in (-0.5, 0.0, 0.45):
        parts.append(s.tube('hair', s.flow([(lean * 0.08, -0.05, 0.86), (lean * 0.2, -0.06, 0.97), (lean * 0.44, -0.08, 1.03)], 5), 0.017, fur))
    return parts


def molehill():
    """The front of his front door: earth with a little snow."""
    rng = random.Random(4)
    earth = [m.clay('#7a5236', 0.95, 0.6), m.clay('#8f6442', 0.95, 0.6), m.clay('#64422c', 0.95, 0.6)]
    parts = []
    for i in range(74):
        a = math.pi * (1.0 + (i % 37 + rng.random()) / 37)
        out = rng.uniform(0.46, 0.72)
        size = rng.uniform(0.07, 0.145) * (1.15 - (out - 0.46))
        spot = (math.cos(a) * out * 1.1, math.sin(a) * out * 0.72, rng.uniform(0.0, 0.16) * (1.5 - out))
        parts.append(f.packed('soil', size, spot, (1.1, 1, 0.8), i, 0.25, rng.choice(earth), 14))
    for i in range(9):
        a = math.pi * (1.08 + 0.84 * rng.random())
        parts.append(f.packed('snow', rng.uniform(0.04, 0.085), (math.cos(a) * 0.72, math.sin(a) * 0.5 - 0.06, 0.12), (1.3, 1, 0.6), i, 0.1, m.snow('#ffffff'), 14))
    return parts


def fish(state='blub'):
    coral, fin = m.clay('#f0743f', 0.3, 0), m.clay('#ffb25a', 0.35, 0)
    puffed = 1.12 if state == 'puff' else 1.0
    parts = [s.ball('body', 0.42, (0, 0, 0), coral, (1.16 * puffed, 0.80 * puffed, 1.0 * puffed), detail=48)]
    parts.append(s.ball('belly', 0.36, (-0.05, -0.08, -0.10), m.clay('#ffd9a0', 0.35, 0), (1.08 * puffed, 0.80 * puffed, 0.86 * puffed), detail=40))
    for lift, size in ((0.17, 0.22), (-0.17, 0.20)):
        parts.append(s.ball('tail', size, (0.62, 0.02, lift), fin, (1.25, 0.25, 0.72), (0, -lift * 3.0, 0), detail=28))
    parts.append(s.ball('top', 0.24, (0.05, 0.0, 0.42 * puffed), fin, (1.1, 0.25, 0.72), (0, 0.35, 0), detail=28))
    parts.append(s.ball('side', 0.14, (0.16, -0.37 * puffed, -0.10), fin, (1.25, 0.3, 0.75), (0, 0.5, 0.25), detail=24))
    eye = (-0.20, -0.29 * puffed, 0.14)
    parts.append(s.ball('white', 0.145, eye, m.clay('#fffdf4', 0.18, 0), (1, 0.55, 1.05), (0, 0, -0.4), detail=36))
    parts += f.bead((eye[0] - 0.035, eye[1] - 0.07, eye[2] + 0.005), 0.075, (1, 0.35, 1.1), (0, 0, -0.4), 0.34)
    for lift in (0.055, -0.055):
        parts.append(s.ball('lip', 0.078, (-0.475 * puffed, -0.10, -0.04 + lift), m.clay('#ff8f86', 0.25, 0), (0.95, 1.2, 0.75), detail=24))
    parts.append(s.ball('cheek', 0.07, (-0.10, -0.345 * puffed, -0.07), m.clay('#ff9d8a', 0.6, 0), (1.1, 0.35, 0.8), (0, 0, -0.1), detail=20))
    for i, (x, z) in enumerate(((0.12, 0.20), (0.27, 0.10), (0.24, 0.26), (0.36, 0.0))):
        parts.append(f.arc((x, -0.325 * puffed + x * 0.36, z), 0.10, '#d95a2c', -0.7, 0.010))
    return parts


def _shore(a, seed=2.0):
    return 1 + 0.10 * noise.noise(Vector((math.cos(a) * 1.4, math.sin(a) * 1.4, seed)))


def pond():
    """A round hole in the ice."""
    ice = m.clay('#cfe6f8', 0.12, 0)
    ice.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 0.6
    ring = [(0.52, -0.02), (0.55, 0.06), (0.62, 0.085), (0.82, 0.07), (0.92, 0.03), (0.95, -0.02)]
    water = m.glass('#1d5f86')
    parts = [f.lathe('ice', ring, ice, waves=_shore), f.lathe('water', [(0.0, 0.0), (0.60, 0.0)], water)]
    for radius, turn in ((0.36, 0.3), (0.22, 1.2)):
        wave = [(math.cos(a) * radius, math.sin(a) * radius, 0.004) for a in (turn + i * 0.16 for i in range(12))]
        parts.append(s.tube('ripple', wave, 0.010, m.clay('#9fd2ea', 0.2, 0)))
    for a, long in ((0.6, 0.22), (2.5, 0.18), (4.4, 0.25)):
        parts.append(s.tube('crack', [(math.cos(a) * 0.62, math.sin(a) * 0.62, 0.088), (math.cos(a + 0.12) * (0.62 + long * 0.5), math.sin(a + 0.12) * (0.62 + long * 0.5), 0.082), (math.cos(a) * (0.62 + long), math.sin(a) * (0.62 + long), 0.065)], 0.008, m.clay('#ffffff', 0.4, 0)))
    return parts


ROBIN = {'back': '#8a6148', 'breast': '#ee6a2c', 'belly': '#fff3df', 'wing': '#74503c'}
BLUEBIRD = {'back': '#4f86c9', 'breast': '#f3b23f', 'belly': '#fff6e4', 'wing': '#3a69a8'}


def bird(state='sit', coat=ROBIN, turn=-0.62):
    """A round little bird. `sit` stands on its feet, `up` and `down` are the two halves of a wing beat."""
    back, breast, belly, wing = (m.clay(coat[k], 0.8, 0.15) for k in ('back', 'breast', 'belly', 'wing'))
    flying = state != 'sit'
    parts = [melt([s.ball('body', 0.33, (0, 0.03, 0.44), back, (1.0, 1.10, 1.0), detail=40), s.ball('head', 0.25, (0, -0.10, 0.75), back, (1.04, 1.0, 0.98), detail=36)], 0.02, 6)]
    parts.append(s.ball('breast', 0.29, (0, -0.115, 0.54), breast, (0.93, 0.93, 1.02), detail=36))
    parts.append(s.ball('face', 0.19, (0, -0.215, 0.72), breast, (1.06, 0.82, 0.90), detail=32))
    parts.append(s.ball('belly', 0.24, (0, -0.10, 0.33), belly, (1.02, 1.0, 0.85), detail=32))
    beak = f.lathe('beak', [(0.0, 0.0), (0.052, 0.0), (0.035, 0.08), (0.0, 0.155)], m.clay('#f0a03a', 0.4, 0), (0, -0.345, 0.735), (math.pi / 2, 0, 0), 20)
    parts.append(beak)
    for side in (-1, 1):
        parts += f.bead((side * 0.128, -0.292, 0.812), 0.046, (0.8, 0.7, 1.15), shine=0.36)
        if flying:
            lift = 0.95 if state == 'up' else -0.55
            for k, (reach, size) in enumerate(((0.24, 0.20), (0.42, 0.17), (0.57, 0.12))):
                spot = (side * (0.20 + reach * math.cos(lift)), 0.08 + k * 0.03, 0.55 + reach * math.sin(lift))
                parts.append(s.ball('wing', size, spot, wing, (1.15, 0.85, 0.26), (0, -side * lift, 0), detail=24))
        else:
            parts.append(s.ball('wing', 0.24, (side * 0.30, 0.08, 0.46), wing, (0.28, 1.12, 0.82), (0.45, 0, side * 0.10), detail=32))
            leg = m.clay('#c9853f', 0.6, 0)
            parts.append(s.tube('leg', [(side * 0.09, -0.05, 0.20), (side * 0.10, -0.07, 0.01)], 0.017, leg))
            parts += [s.tube('toe', [(side * 0.10, -0.07, 0.015), (side * 0.10 + k * 0.05, -0.155, 0.01)], 0.014, leg) for k in (-1, 0, 1)]
    parts.append(s.box('tail', (0.15, 0.34, 0.045), (0, 0.44, 0.45 if flying else 0.36), wing, 0.02, (0.35 if not flying else 0.1, 0, 0)))
    handle = s.group('bird', parts, rot=turn)
    if flying:
        handle.rotation_euler = (-0.22, 0, turn)
        handle.location = (0, 0, -0.5)
    return handle


def crumb(seed):
    return [f.packed('crumb', 0.3, (0, 0, 0), (1.12, 1, 0.86), seed * 3.7, 0.34, m.snow('#ffffff'), 32)]


def snowball():
    return [f.packed('snowball', 0.42, (0, 0, 0), (1, 1, 1), 5, 0.06, m.snow('#ffffff'), 64)]
