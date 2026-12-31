"""The snowman himself. The game moves his parts as cut-out pictures, the key art shows him whole."""
import math

import bmesh
import bpy
from mathutils import Vector

from kit import materials as m
from kit import shapes as s
from kit import snow
from models import snowman_clothes as clothes
from models import snowman_forms as f

NECK = 1.80
"""Height of the neck above his feet."""
SHOULDER = (0.98, -0.16, 1.40)
HAT_AT = (0.02, 0.0, 1.50)
HEAD_AT = 0.82


def body():
    return [f.packed('body', 1.16, (0, 0, 0.98), (1.06, 1.0, 0.93), 3.0)]


def head(at=(0, 0, 0)):
    return [f.packed('head', 0.98, (at[0], at[1], at[2] + HEAD_AT), (1.08, 1.0, 0.93), 8.0, 0.022)]


def heap(at=(0, 0, 0)):
    """Night snow that settled on his head while he slept."""
    base = f.packed('under', 0.98, (at[0], at[1], at[2] + HEAD_AT), (1.08, 1.0, 0.93), 8.0, 0.022)
    bpy.context.view_layer.update()
    cap = snow.cover(base, 0.26, 0.045, slope=0.70, material=m.snow('#ffffff'), smooth=16)
    bpy.context.view_layer.update()
    lumps = [f.packed('lump', r, (at[0] + x, at[1] + y, at[2] + z), (1.15, 1, 0.72), k, 0.07, m.snow('#ffffff'), 48)
             for x, y, z, r, k in ((-0.22, -0.05, 1.83, 0.34, 1), (0.26, 0.0, 1.80, 0.28, 2), (0.02, -0.1, 1.98, 0.24, 3))]
    bpy.data.objects.remove(base)
    return [cap] + lumps


def arm(at=(0, 0, 0), rot=(0, 0, 0)):
    """A twig that starts at the shoulder and points along +X."""
    wood = m.clay('#6b4229', 0.8, 0.5)
    main = f.smooth_path([(-0.12, 0, 0), (0.22, 0, 0.05), (0.52, 0, 0.0), (0.86, 0, 0.06)], 8)
    parts = [s.tube('twig', main, 0.052, wood)]
    for start, end, r in (((0.60, 0, 0.01), (0.84, 0, 0.26), 0.034), ((0.66, 0, 0.02), (0.92, 0, -0.14), 0.032), ((0.30, 0, 0.04), (0.40, 0, 0.18), 0.03)):
        middle = tuple((a + b) / 2 + (0.03 if i == 2 else 0) for i, (a, b) in enumerate(zip(start, end)))
        parts.append(s.tube('finger', f.smooth_path([start, middle, end], 6), r, wood))
    handle = s.group('arm', parts, at)
    handle.rotation_euler = rot
    return handle


def brow(at=(0, 0, 0), rot=0.0):
    wood = m.clay('#5b3524', 0.8, 0.4)
    line = f.smooth_path([(-0.15, 0, -0.02), (-0.03, -0.01, 0.025), (0.15, 0, -0.01)], 8)
    twig = s.tube('brow', line, 0.034, wood)
    handle = s.group('brow', [twig], at)
    handle.rotation_euler = (0, rot, 0)
    return handle


def _on_head(x, z, out=0.0):
    """A point on the front of the head, so parts of the face touch the snow."""
    rx, ry, rz = 0.98 * 1.08, 0.98, 0.98 * 0.93
    inside = max(0.0, 1 - (x / rx) ** 2 - (z / rz) ** 2)
    return Vector((x, -ry * math.sqrt(inside) - out, z + HEAD_AT))


def _patch(name, spot, material, rows=12, cols=30):
    """A thin patch of colour that follows the round head. `spot(u, v)` returns x, z and the distance from the snow."""
    build = bmesh.new()
    grid = [[build.verts.new(_on_head(*spot(u / cols * 2 - 1, v / rows))) for u in range(cols + 1)] for v in range(rows + 1)]
    for low, high in zip(grid, grid[1:]):
        for k in range(cols):
            build.faces.new((low[k], low[k + 1], high[k + 1], high[k]))
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    mesh.materials.append(material)
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def laugh(wide=0.33, deep=0.36, at=-0.30, out=0.034):
    """A wide open laughing mouth with a tongue. `out` keeps it above the dents of the snow."""
    top = lambda x: at + 0.10 * (x / wide) ** 2
    low = lambda x: top(x) - deep * max(0.0, 1 - (x / wide) ** 2) ** 0.62
    mouth = _patch('mouth', lambda u, v: (u * wide, top(u * wide) + (low(u * wide) - top(u * wide)) * v, out), m.clay('#a02a42', 0.7, 0))

    def soft(u, v):
        x = u * 0.215
        floor = low(x) + 0.018
        return x, floor + 0.17 * max(0.0, 1 - u * u) ** 0.5 * (1 - v), out + 0.008

    tongue = _patch('tongue', soft, m.clay('#ff9aa0', 0.5, 0))
    edge = [_on_head(x, top(x), out) for x in (i / 16 * 2 * wide - wide for i in range(17))]
    edge += [_on_head(x, low(x), out) for x in (wide - i / 24 * 2 * wide for i in range(25))]
    return [mouth, tongue, s.tube('lip', edge, 0.013, m.clay('#4a1428', 0.6, 0))]


def cheek(at, size=0.17):
    pink = m.clay('#ff9d98', 0.8, 0)
    return s.ball('cheek', size, at, pink, (1.15, 0.28, 0.82), (0, 0, at[0] * 0.75), detail=32)


def eye(side):
    """A calm dark eye with a big and a small light in it."""
    at, turn = _on_head(side * 0.36, 0.17), side * 0.36
    parts = f.bead(tuple(at), 0.155, (0.88, 0.55, 1.22), (0, 0, turn), 0.30)
    ink = parts[0].data.materials[0].node_tree.nodes['Principled BSDF'].inputs
    ink['Roughness'].default_value, ink['Coat Weight'].default_value = 0.24, 0.2
    x, y = 0.052, -0.072
    spot = (at.x + x * math.cos(turn) - y * math.sin(turn), at.y + x * math.sin(turn) + y * math.cos(turn), at.z - 0.085)
    return parts + [s.ball('shine', 0.024, spot, m.glow('#bcd4ff', 1.2), (1, 0.4, 1.1), (0, 0, turn), detail=16)]


def happy_face():
    """Used in still pictures. In the game the face is drawn live."""
    parts = []
    for side in (-1, 1):
        parts += eye(side)
        parts.append(cheek(tuple(_on_head(side * 0.62, -0.17, -0.035))))
        parts.append(brow(tuple(_on_head(side * 0.38, 0.50, 0.02)), side * 0.10))
    parts += laugh()
    parts.append(clothes.carrot(tuple(_on_head(0.02, -0.03, -0.03)), (0, 0.05, -1.14), 0.88, 0.165))
    return parts


def whole(at=(0, 0, 0), turn=0.0, tilt=0.06, left=0.75, right=0.45, dressed=True):
    """The happy snowman in all his clothes. `left` and `right` raise the arms."""
    top = head() + happy_face()
    top.append(clothes.hat(HAT_AT, (0.0, -0.13, 0.0), 0.98))
    head_group = s.group('head', top, (0, 0, NECK))
    head_group.rotation_euler = (0.0, tilt, 0.0)
    parts = body() + [head_group, clothes.scarf_wrap((0, -0.02, NECK + 0.02), 0.68), clothes.scarf_tail((0.38, -0.86, NECK - 0.16))]
    parts[-1].rotation_euler = (-0.20, -0.10, 0.25)
    for z in (1.32, 0.96, 0.60):
        depth = 1.16 * math.sqrt(max(0.0, 1 - ((z - 0.98) / (1.16 * 0.93)) ** 2))
        parts.append(clothes.button((0.0, -depth - 0.012, z), (math.pi / 2 - (z - 0.98) * 0.62, 0, 0), 0.155))
    for side, lift in ((-1, left), (1, right)):
        x, y, z = SHOULDER
        turned = math.pi if side < 0 else 0.0
        parts.append(arm((side * x, y, z), (0, -lift, turned)))
        reach = 0.90
        hand = (side * (x + math.cos(lift) * reach), y, z + math.sin(lift) * reach)
        parts.append(clothes.mitten(hand, (0, -lift - 0.12, turned), 0.92))
    return s.group('snowman', parts, at, turn)
