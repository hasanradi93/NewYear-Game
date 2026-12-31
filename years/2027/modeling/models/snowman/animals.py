"""Silly sleepers under the snow: a hedgehog, a mouse who lives in a teacup and a frog with a wool hat."""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

from kit import materials as m
from kit import shapes as s
from kit.bodies import melt
from models.snowman import forms as f


def _spikes(centre, radii, count, allowed, length=0.16, seed=3):
    """Soft cones all over a round back. `allowed(direction)` keeps the face free."""
    rng = random.Random(seed)
    tones = [m.clay('#6e4430', 0.7), m.clay('#8d5b3c', 0.7), m.clay('#c49a6c', 0.7)]
    builds = [bmesh.new() for _ in tones]
    for i in range(count):
        z = 1 - 2 * (i + 0.5) / count
        a = i * 2.39996
        flat = math.sqrt(1 - z * z)
        out = Vector((math.cos(a) * flat, math.sin(a) * flat, z))
        if not allowed(out):
            continue
        lean = (out + Vector((rng.uniform(-0.18, 0.18), 0.22 + rng.uniform(-0.1, 0.1), 0.1 + rng.uniform(-0.12, 0.12)))).normalized()
        long = length * rng.uniform(0.85, 1.2)
        place = Vector(centre) + Vector((out.x * radii[0], out.y * radii[1], out.z * radii[2])) + lean * long * 0.36
        turn = lean.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        bmesh.ops.create_cone(builds[i % 3 if rng.random() < 0.75 else 2], cap_ends=True, segments=7, radius1=0.052, radius2=0.006, depth=long, matrix=Matrix.Translation(place) @ turn)
    parts = []
    for build, tone in zip(builds, tones):
        mesh = bpy.data.meshes.new('spikes')
        build.to_mesh(mesh)
        build.free()
        mesh.materials.append(tone)
        mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
        obj = bpy.data.objects.new('spikes', mesh)
        bpy.context.scene.collection.objects.link(obj)
        parts.append(obj)
    return parts


def hedgehog(state='sleep'):
    cream, dark = m.clay('#f0d3a8', 0.7), m.clay('#4a2f24', 0.7)
    spikes = _spikes((0, 0.04, 0.44), (0.55, 0.50, 0.44), 430, lambda d: d.z > -0.62 and not (d.y < -0.52 and d.z < 0.62 and abs(d.x) < 0.74))
    parts = spikes + [s.ball('back', 0.54, (0, 0.05, 0.43), dark, (1.0, 0.92, 0.80), detail=40)]
    face = [s.ball('face', 0.35, (0, -0.33, 0.35), cream, (1.12, 0.72, 0.90), detail=40), s.ball('snout', 0.17, (0, -0.60, 0.28), cream, (1.0, 1.15, 0.86), detail=32)]
    parts.append(melt(face, 0.02, 8))
    parts.append(s.ball('nose', 0.075, (0, -0.80, 0.33), m.clay('#231a24', 0.18, 0), (1.15, 0.9, 0.9), detail=24))
    for side in (-1, 1):
        parts.append(s.ball('ear', 0.105, (side * 0.31, -0.30, 0.66), m.clay('#c98f6b', 0.7), (1, 0.55, 1), (0, side * 0.3, 0), detail=24))
        parts.append(s.ball('cheek', 0.075, (side * 0.24, -0.56, 0.24), m.clay('#f29a86', 0.8, 0), (1.1, 0.35, 0.75), (0, 0, side * 0.5), detail=20))
        parts.append(s.ball('foot', 0.10, (side * 0.22, -0.45, 0.05), m.clay('#c98f6b', 0.7), (1, 1.35, 0.6), detail=20))
    if state == 'sleep':
        parts += [f.arc((side * 0.17, -0.585, 0.44), 0.15, '#33201c', -0.9, 0.02) for side in (-1, 1)]
        parts.append(f.arc((0, -0.72, 0.185), 0.09, '#33201c', -0.7, 0.014))
        cap = f.lathe('cap', [(0.0, 0.0), (0.30, 0.0), (0.31, 0.10), (0.24, 0.24), (0.13, 0.40), (0.05, 0.56), (0.0, 0.58)], m.clay('mint', 0.85, 0.3), (0.05, -0.08, 0.80), (0.12, 0.42, 0), bend=0.55)
        brim = s.ring('brim', 0.30, 0.065, (0.055, -0.08, 0.83), m.clay('cream', 0.9, 0.3), (0.12, 0.42, 0))
        parts += [cap, brim, s.ball('pompom', 0.105, (0.50, -0.14, 1.27), m.clay('cream', 0.9, 0.5), detail=24)]
    else:
        parts += [f.arc((side * 0.18, -0.58, 0.45), 0.16, '#33201c', 0.95, 0.022) for side in (-1, 1)]
        parts.append(s.ball('mouth', 0.105, (0, -0.735, 0.155), m.clay('#7a2436', 0.6, 0), (0.95, 0.55, 1.15), (0.3, 0, 0), detail=28))
        parts.append(s.ball('tongue', 0.06, (0, -0.785, 0.10), m.clay('#ef8a8e', 0.5, 0), (1, 0.5, 0.7), detail=20))
    return parts


def hedgehog_ball():
    """Rolled up tight, only the feet still show."""
    parts = _spikes((0, 0, 0), (0.50, 0.50, 0.50), 560, lambda d: d.y < 0.9, 0.17, 8)
    parts.append(s.ball('back', 0.51, (0, 0, 0), m.clay('#4a2f24', 0.7), detail=40))
    for x, z, turn in ((0.52, 0.20, 0.35), (0.44, 0.38, 0.7), (-0.52, -0.20, 0.35), (-0.44, -0.38, 0.7)):
        parts.append(s.ball('foot', 0.115, (x, -0.24, z), m.clay('#d79b74', 0.7), (1.35, 0.9, 0.85), (0, -turn, 0), detail=20))
    return parts


def teacup():
    china, stripe = m.clay('#fbf3e4', 0.22, 0), m.clay('#2f7f8c', 0.3, 0)
    wall = [(0.0, 0.06), (0.24, 0.06), (0.40, 0.16), (0.52, 0.36), (0.57, 0.62), (0.585, 0.64), (0.555, 0.64), (0.50, 0.38), (0.0, 0.36)]
    parts = [f.lathe('cup', wall, china), f.lathe('saucer', [(0.0, 0.0), (0.40, 0.0), (0.74, 0.09), (0.76, 0.115), (0.70, 0.11), (0.38, 0.05), (0.0, 0.05)], china)]
    parts.append(f.lathe('tea', [(0.0, 0.50), (0.535, 0.50)], m.clay('#9c5a2a', 0.12, 0)))
    parts += [s.ring('line', 0.578, 0.013, (0, 0, 0.59), stripe), s.ring('line', 0.735, 0.012, (0, 0, 0.115), stripe)]
    for i in range(11):
        a = i / 11 * math.tau
        parts.append(s.ball('dot', 0.045, (math.cos(a) * 0.525, math.sin(a) * 0.525, 0.37), m.clay('berry', 0.35, 0), detail=16))
    loop = s.flow([(0.54, 0, 0.54), (0.80, 0, 0.56), (0.86, 0, 0.36), (0.70, 0, 0.22), (0.46, 0, 0.22)], 10)
    return parts + [s.tube('handle', loop, 0.045, china)]


def mouse():
    """Only the upper half is ever seen, the rest is in the tea."""
    fur, pink = m.clay('#b3a6bd', 0.8, 0.2), m.clay('#f3a6a4', 0.7, 0)
    parts = [melt([s.ball('head', 0.36, (0, -0.02, 0.36), fur, (1.12, 1.0, 0.94), detail=40), s.ball('snout', 0.17, (0, -0.32, 0.27), fur, (1.05, 1.0, 0.8), detail=32),
                     s.ball('belly', 0.33, (0, 0.06, -0.06), fur, (1, 0.9, 1.2), detail=32)], 0.022, 8)]
    parts.append(s.ball('nose', 0.062, (0, -0.505, 0.31), pink, (1.2, 0.9, 0.9), detail=20))
    for side in (-1, 1):
        parts.append(s.ball('ear', 0.25, (side * 0.36, 0.05, 0.70), fur, (1.0, 0.3, 1.0), (0, side * 0.2, side * 0.3), detail=36))
        parts.append(s.ball('inner', 0.175, (side * 0.355, -0.03, 0.70), pink, (1.0, 0.2, 1.0), (0, side * 0.2, side * 0.3), detail=32))
        parts += f.bead((side * 0.155, -0.325, 0.44), 0.070, (0.95, 0.6, 1.2), shine=0.32)
        parts.append(s.ball('cheek', 0.065, (side * 0.25, -0.28, 0.30), pink, (1.1, 0.4, 0.75), (0, 0, side * 0.7), detail=16))
        parts.append(s.ball('paw', 0.085, (side * 0.24, -0.50, 0.03), fur, (1, 0.9, 0.8), detail=20))
        for lift in (-0.10, 0.06):
            parts.append(s.tube('whisker', [(side * 0.08, -0.45, 0.27), (side * 0.40, -0.45, 0.27 + lift)], 0.006, m.clay('#6d6378', 0.6, 0)))
    parts += [s.box('teeth', (0.055, 0.02, 0.06), (0, -0.475, 0.205), m.clay('#fffaf0', 0.3, 0), 0.01), f.arc((0, -0.475, 0.235), 0.12, '#4a3a50', -0.6, 0.010)]
    return parts


def frog(state='sit'):
    green, light = m.clay('#7fb04a', 0.42, 0.1), m.clay('#d8e39a', 0.5, 0.05)
    parts = [melt([s.ball('body', 0.46, (0, 0.04, 0.38), green, (1.14, 0.95, 0.84), detail=44), s.ball('head', 0.40, (0, -0.10, 0.66), green, (1.26, 0.92, 0.72), detail=44)]
                    + [s.ball('lid', 0.165, (side * 0.27, -0.14, 0.92), green, detail=28) for side in (-1, 1)]
                    + [s.ball('leg', 0.25, (side * 0.45, 0.02, 0.20), green, (0.85, 1.25, 0.86), detail=28) for side in (-1, 1)], 0.022, 7)]
    parts.append(s.ball('belly', 0.34, (0, -0.24, 0.34), light, (1.0, 0.72, 0.92), detail=36))
    for side in (-1, 1):
        parts.append(s.ball('white', 0.125, (side * 0.275, -0.215, 0.935), m.clay('#fffbe8', 0.2, 0), (1, 0.8, 1), detail=32))
        parts += f.bead((side * 0.255, -0.312, 0.93), 0.066, (1.0, 0.45, 1.25), shine=0.32)
        parts.append(s.ball('cheek', 0.08, (side * 0.37, -0.385, 0.62), m.clay('#f09a7a', 0.8, 0), (1.05, 0.4, 0.7), (0, 0, side * 0.6), detail=20))
        parts.append(s.tube('arm', s.flow([(side * 0.26, -0.34, 0.36), (side * 0.30, -0.46, 0.18), (side * 0.27, -0.48, 0.04)], 6), 0.062, green))
        for toe in (-0.09, 0.0, 0.09):
            parts.append(s.ball('toe', 0.052, (side * 0.27 + toe, -0.555, 0.03), green, (0.8, 1.25, 0.6), detail=14))
            parts.append(s.ball('toe', 0.075, (side * 0.50 + toe, -0.34 + abs(toe) * 0.5, 0.045), green, (0.8, 1.7, 0.6), detail=14))
    if state == 'croak':
        parts.append(s.ball('throat', 0.27, (0, -0.48, 0.45), m.clay('#eef0ae', 0.25, 0), (1.12, 0.92, 0.95), detail=40))
        parts.append(f.smile((0, -0.10, 0.66), (0.504, 0.368, 0.288), 0.34, 0.05, 0.03, '#45561f', 0.018))
    else:
        parts.append(f.smile((0, -0.10, 0.66), (0.504, 0.368, 0.288), 0.72, 0.045, 0.115, '#45561f', 0.018))
    wool = m.clay('#d9603f', 0.9, 0.4)
    ribs = lambda a: 1 + 0.035 * math.cos(a * 16)
    hat = [f.lathe('hat', [(0.0, 0.34), (0.10, 0.33), (0.19, 0.25), (0.235, 0.12), (0.235, 0.0), (0.0, 0.0)], wool, (0.0, -0.02, 0.965), (0.05, 0.14, 0), 96, waves=ribs),
           f.lathe('roll', [(0.18, 0.0), (0.27, 0.0), (0.285, 0.05), (0.27, 0.10), (0.18, 0.10)], m.clay('cream', 0.9, 0.3), (-0.005, -0.02, 0.945), (0.05, 0.14, 0), 96, waves=ribs),
           s.ball('pompom', 0.105, (0.055, -0.02, 1.33), m.clay('cream', 0.9, 0.5), detail=24)]
    return parts + hat
