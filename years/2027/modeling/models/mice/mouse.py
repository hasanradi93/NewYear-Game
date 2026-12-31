"""The thieves: chubby mice with big ears and red scarves. They look towards -Y, `turn` shows them from the side."""
import math

import bmesh
import bpy
from mathutils import Vector

from kit import materials as m
from kit import shapes as s
from kit.bodies import melt
from kit.shapes import flow
from models.mice.forms import arc, eye, pipe

FUR, BELLY, PINK = '#d2ac97', '#fbeedd', '#f5a19d'
HEAD = Vector((0, -0.03, 0.70))


def _head(eyes='open', mouth='smile'):
    fur, pink = m.clay(FUR, 0.8, 0.15), m.clay(PINK, 0.7, 0)
    x, y, z = HEAD
    parts = [melt([s.ball('head', 0.30, (x, y, z), fur, (1.12, 0.98, 0.95), detail=36), s.ball('snout', 0.145, (x, y - 0.25, z - 0.075), fur, (1.12, 1.0, 0.80), detail=28)], 0.022, 7)]
    parts.append(s.ball('nose', 0.052, (x, y - 0.405, z - 0.04), pink, (1.2, 0.9, 0.9), detail=20))
    for side in (-1, 1):
        ear = Vector((x + side * 0.285, y + 0.05, z + 0.27))
        parts.append(s.ball('ear', 0.205, ear, fur, (1.0, 0.3, 1.0), (0.1, side * 0.2, side * 0.22), detail=32))
        parts.append(s.ball('inner', 0.145, ear + Vector((side * -0.004, -0.058, -0.006)), pink, (1.0, 0.18, 1.0), (0.1, side * 0.2, side * 0.22), detail=28))
        look = (x + side * 0.135, y - 0.258, z + 0.055)
        if eyes == 'happy':
            parts.append(arc((look[0], look[1] - 0.02, look[2] - 0.01), 0.125, '#33201c', 1.0, 0.017))
        else:
            parts += eye(look, 0.062 if eyes == 'open' else 0.078)
        parts.append(s.ball('cheek', 0.058, (x + side * 0.215, y - 0.215, z - 0.065), pink, (1.0, 0.4, 0.75), (0, 0, side * 0.7), detail=16))
        for lift in (-0.055, 0.035):
            parts.append(s.tube('whisker', [(x + side * 0.09, y - 0.35, z - 0.075), (x + side * 0.31, y - 0.33, z - 0.075 + lift)], 0.0055, m.clay('#5d4a48', 0.6, 0)))
    if mouth == 'open':
        parts.append(s.ball('mouth', 0.062, (x, y - 0.335, z - 0.165), m.clay('#7a2436', 0.6, 0), (0.95, 0.5, 1.15), detail=22))
        parts.append(s.ball('tongue', 0.038, (x, y - 0.36, z - 0.195), m.clay('#ef8a8e', 0.5, 0), (1, 0.5, 0.7), detail=14))
    else:
        parts.append(arc((x, y - 0.372, z - 0.118), 0.12, '#5a3a3a', -0.7, 0.010))
    parts.append(s.box('teeth', (0.05, 0.022, 0.05), (x, y - 0.372, z - 0.142), m.clay('#fffaf0', 0.3, 0), 0.008))
    return parts


def _scarf(tails):
    wool = m.clay('berry', 0.85, 0.35)
    parts = [s.ring('scarf', 0.158, 0.066, (0, -0.01, 0.47), wool, (0.08, 0, 0)), s.ring('scarf', 0.172, 0.052, (0, -0.02, 0.425), wool, (0.14, 0.06, 0))]
    for points in tails:
        line = flow(points, 7)
        tail = pipe('tail', line, [0.058 + 0.022 * i / len(line) for i in range(len(line))], wool, 14)
        parts.append(tail)
        end, before = line[-1], line[-4]
        along = (end - before).normalized()
        across = along.cross(Vector((0, 1, 0))).normalized()
        for k in (-1, 0, 1):
            root = end + across * k * 0.045
            parts.append(s.tube('fringe', [root, root + along * 0.075], 0.016, m.clay('cream', 0.85, 0.2), sides=3))
    return parts


def _limb(points, thick, colour=FUR):
    line = flow(points, 6)
    return pipe('limb', line, thick, m.clay(colour, 0.8, 0.15), 14)


def _body(lean=0.0):
    fur = m.clay(FUR, 0.8, 0.15)
    return [s.ball('body', 0.225, (0, 0.03, 0.27), fur, (1.0, 0.95, 1.16), detail=32), s.ball('belly', 0.185, (0, -0.055, 0.255), m.clay(BELLY, 0.8, 0.1), (0.92, 0.85, 1.12), detail=28)]


def _tail(points):
    line = flow(points, 8)
    return pipe('mouse_tail', line, [0.030 * (1 - 0.72 * i / len(line)) + 0.004 for i in range(len(line))], m.clay(PINK, 0.7, 0), 10)


def _paw(at, size=0.062):
    return s.ball('paw', size, at, m.clay(PINK, 0.7, 0), (1, 1, 0.9), detail=18)


def _foot(at, turn=0.0):
    return s.ball('foot', 0.082, at, m.clay(PINK, 0.7, 0), (0.85, 1.5, 0.62), (turn, 0, 0), detail=18)


def standing(arms, eyes='open', mouth='smile', tilt=0.0, tail=1, tails=None, feet=((-0.12, -0.08, 0.045), (0.12, -0.08, 0.045))):
    """Seen from the front. `arms` are lists of points from the shoulder to the paw."""
    parts = _body() + _scarf(tails or [[(0.10, -0.15, 0.44), (0.15, -0.23, 0.34), (0.17, -0.235, 0.20)]])
    parts.append(_tail([(0, 0.2, 0.12), (tail * 0.3, 0.25, 0.06), (tail * 0.5, 0.2, 0.2), (tail * 0.45, 0.2, 0.42), (tail * 0.58, 0.2, 0.52)]))
    for points in arms:
        parts += [_limb(points, 0.052), _paw(points[-1])]
    parts += [_foot(foot) for foot in feet]
    face = _head(eyes, mouth)
    handle = s.group('head', face)
    handle.location = HEAD
    for part in face:
        part.location = part.location - HEAD
    handle.rotation_euler = (0, tilt, 0)
    return parts


def giggle():
    return standing([[(-0.18, -0.03, 0.40), (-0.26, -0.24, 0.42), (-0.075, -0.44, 0.545)], [(0.18, -0.03, 0.40), (0.26, -0.24, 0.42), (0.075, -0.44, 0.545)]], 'happy', 'smile', 0.16)


def squeak():
    return standing([[(-0.18, 0, 0.40), (-0.36, -0.06, 0.50), (-0.47, -0.10, 0.70)], [(0.18, 0, 0.40), (0.36, -0.06, 0.50), (0.47, -0.10, 0.70)]], 'wide', 'open', -0.06,
                    feet=((-0.17, -0.10, 0.03), (0.17, -0.10, 0.03)))


def cheer():
    return standing([[(-0.18, 0, 0.40), (-0.36, -0.06, 0.52), (-0.42, -0.10, 0.76)], [(0.18, 0, 0.40), (0.36, -0.06, 0.52), (0.42, -0.10, 0.76)]], 'happy', 'open', 0.08)


def flag():
    """Proud owner of the smallest flag in the village."""
    parts = standing([[(-0.18, 0, 0.40), (-0.32, -0.10, 0.34), (-0.20, -0.21, 0.26)], [(0.18, 0, 0.40), (0.36, -0.08, 0.46), (0.45, -0.12, 0.62)]], 'happy', 'smile', -0.10, tail=-1)
    parts.append(s.tube('stick', [(0.45, -0.13, 0.40), (0.45, -0.13, 1.34)], 0.017, m.clay('wood', 0.6)))
    cloth, wave = m.clay('berry', 0.6, 0.1), []
    for i in range(9):
        t = i / 8
        wave.append((0.47 + t * 0.44, -0.13 + 0.035 * math.sin(t * 6.2), 1.20 - t * 0.10))
    mesh = bmesh.new()
    tops = [mesh.verts.new((x, y, z + 0.13 * (1 - i / 8) + 0.012)) for i, (x, y, z) in enumerate(wave)]
    lows = [mesh.verts.new((x, y, z - 0.13 * (1 - i / 8) - 0.012)) for i, (x, y, z) in enumerate(wave)]
    for i in range(8):
        mesh.faces.new((lows[i], lows[i + 1], tops[i + 1], tops[i]))
    data = bpy.data.meshes.new('flag')
    mesh.to_mesh(data)
    mesh.free()
    data.materials.append(cloth)
    sail = bpy.data.objects.new('flag', data)
    bpy.context.scene.collection.objects.link(sail)
    thick = sail.modifiers.new('thick', 'SOLIDIFY')
    thick.thickness = 0.02
    return parts + [sail, s.ball('knob', 0.035, (0.45, -0.13, 1.36), m.metal('gold', 0.3), detail=16)]


def peek():
    """Only what shows above an edge. The edge is at height 0."""
    parts = _body() + _scarf([[(0.12, -0.14, 0.44), (0.20, -0.22, 0.38), (0.24, -0.24, 0.30)]]) + _head('open', 'smile')
    for part in parts:
        part.location.z -= 0.44
    bpy.context.view_layer.update()
    for part in parts:
        if part.type == 'MESH' and part.name.split('.')[0] in ('body', 'belly', 'scarf'):
            cut = bmesh.new()
            cut.from_mesh(part.data)
            cut.transform(part.matrix_world)
            bmesh.ops.bisect_plane(cut, geom=cut.verts[:] + cut.edges[:] + cut.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, -1), clear_outer=True)
            cut.transform(part.matrix_world.inverted())
            cut.to_mesh(part.data)
            cut.free()
    for side in (-1, 1):
        parts.append(s.ball('paw', 0.075, (side * 0.27, -0.27, 0.0), m.clay(PINK, 0.7, 0), (1.05, 0.8, 0.8), detail=20))
        for toe in (-0.045, 0, 0.045):
            parts.append(s.ball('toe', 0.03, (side * 0.27 + toe, -0.315, -0.035), m.clay(PINK, 0.7, 0), (0.8, 0.8, 1.3), detail=12))
    return parts


def run(step=0, turn=1.02):
    """Running to the right with one arm on the loot behind its back. Two steps make a gallop."""
    stretched = step == 0
    scarf = [[(0.02, 0.15, 0.47), (0.05, 0.36, 0.53), (0.04, 0.58, 0.47 if stretched else 0.55), (0.05, 0.80, 0.56 if stretched else 0.50)], [(-0.05, 0.15, 0.44), (-0.08, 0.33, 0.40), (-0.05, 0.50, 0.36 if stretched else 0.42)]]
    parts = _body() + _scarf(scarf) + _head('open', 'open' if stretched else 'smile')
    parts.append(_tail([(0, 0.2, 0.16), (0.02, 0.42, 0.10), (0.02, 0.62, 0.2 if stretched else 0.12), (0.03, 0.84, 0.16 if stretched else 0.3)]))
    front, back = ((0.10, -0.33, 0.10), (-0.10, 0.36, 0.13)) if stretched else ((0.10, 0.02, 0.05), (-0.10, -0.06, 0.12))
    for hip, foot in (((0.10, 0.0, 0.18), front), ((-0.10, 0.06, 0.18), back)):
        parts += [_limb([hip, ((hip[0] + foot[0]) / 2, (hip[1] + foot[1]) / 2, foot[2] + 0.03), foot], 0.055), _foot((foot[0], foot[1] - 0.03, foot[2] - 0.03), 0.35 if foot is front and stretched else -0.45 if stretched else 0)]
    swing = (-0.22, -0.30, 0.44) if stretched else (-0.24, -0.12, 0.28)
    parts += [_limb([(-0.17, 0, 0.40), (-0.25, -0.10, 0.36), swing], 0.05), _paw(swing)]
    parts += [_limb([(0.17, 0.02, 0.41), (0.27, 0.10, 0.44), (0.20, 0.24, 0.56)], 0.05), _paw((0.20, 0.25, 0.58))]
    whole = s.group('mouse', parts, (0, 0, 0.05 if stretched else 0.0), turn)
    whole.rotation_euler = (0, 0.10 if stretched else 0.02, turn)
    return whole
