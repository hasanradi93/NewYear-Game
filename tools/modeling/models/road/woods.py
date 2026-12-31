"""The winter forest beside the road, built with few points: pines, a tree with lights, lanterns, fences, signs."""
import math
import random

import bmesh
import bpy

from kit import materials as m
from kit import shapes as s
from kit import snow
from models.road import shapes as r

BULBS = ('#ffd27a', '#ff6b5e', '#ffd27a', '#76d8a8', '#ffb45c', '#86b8ff')


def _cone(rings, material):
    """Rings of points joined into one wavy surface."""
    mesh = bpy.data.meshes.new('cone')
    build = bmesh.new()
    rows = [[build.verts.new(point) for point in ring] for ring in rings]
    for low, high in zip(rows, rows[1:]):
        for i in range(len(low)):
            j = (i + 1) % len(low)
            build.faces.new((low[i], low[j], high[j], high[i]))
    build.to_mesh(mesh)
    build.free()
    mesh.materials.append(material)
    obj = bpy.data.objects.new('cone', mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def _ring(radius, z, teeth, wave, drop, turn):
    """A circle with pointed teeth that hang down."""
    points = []
    for i in range(teeth * 2):
        a = turn + i / (teeth * 2) * math.tau
        out = i % 2 == 0
        reach = radius * (1 + wave * (0.5 if out else -0.5))
        points.append((math.cos(a) * reach, math.sin(a) * reach, z - (drop if out else 0)))
    return points


def pine(height=6.0, layers=4, width=0.36, seed=1, snowy=1.0, teeth=8, colour='pine'):
    """Dark branches under thick white caps."""
    rng = random.Random(seed)
    trunk = height * 0.12
    green, white = m.clay(colour), m.snow()
    parts = [s.cylinder('trunk', height * 0.05, trunk * 1.5, (0, 0, trunk * 0.7), m.clay('wood_dark'), 0.0, sides=7)]
    crown = height - trunk
    for i in range(layers):
        t = i / layers
        radius = height * width * (1 - t * 0.72)
        tall = crown * (0.44 - t * 0.07)
        z = trunk + crown * t * 0.88
        count = max(5, teeth - i)
        turn = rng.random() * math.tau
        hem = height * 0.05
        parts.append(_cone([_ring(radius * 0.2, z + tall * 0.12, count, 0, 0, turn), _ring(radius, z, count, 0.2, hem, turn),
                            _ring(radius * 0.72, z + tall * 0.36, count, 0.05, 0, turn)], green))
        last = i == layers - 1
        low = 0.36 - 0.24 * snowy

        def white_ring(part, wave, drop):
            return _ring(radius * (1.05 - 0.78 * part), z + tall * part + 0.02 * height, count, wave, drop, turn)
        white_rings = [white_ring(low, 0.13, hem * 1.1), white_ring(low + 0.12, 0.05, 0), white_ring(0.62, 0, 0), white_ring(0.9, 0, 0)]
        white_rings.append(_ring(height * (0.012 if last else 0.05), z + tall * (1.2 if last else 1.06), count, 0, 0, turn))
        parts.append(_cone(white_rings, white))
    return parts


def bulb(at, size, colour):
    mesh = bpy.data.meshes.new('bulb')
    x, y, z = at
    points = [(x + size, y, z), (x, y + size, z), (x - size, y, z), (x, y - size, z), (x, y, z + size * 1.2), (x, y, z - size * 1.2)]
    mesh.from_pydata(points, [], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)])
    mesh.materials.append(m.glow(colour, 6))
    obj = bpy.data.objects.new('bulb', mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def party_tree(height=5.4):
    """A pine somebody hung with lights. The bulbs stay dark until a star wakes them."""
    parts = pine(height, 4, 0.37, 5, 0.35, 8, '#2a7d62')
    turns, count = 4.2, 44
    for i in range(count):
        t = i / count
        a = t * turns * math.tau
        reach = height * 0.36 * (1 - t) ** 0.95 + 0.12
        parts.append(bulb((math.cos(a) * reach, math.sin(a) * reach, height * 0.15 + height * 0.8 * t), 0.085, BULBS[i % 6]))
    parts.append(star(0.5, 0.3, m.glow('#ffd76a', 7), (0, 0, height * 1.05)))
    return parts


def star(radius, depth, material, at=(0, 0, 0)):
    """A chubby five-pointed star that faces -Y and +Y."""
    mesh = bpy.data.meshes.new('star')
    build = bmesh.new()
    rim, soft = [], []
    for i in range(10):
        a = i / 10 * math.tau + math.pi / 2
        reach = radius if i % 2 == 0 else radius * 0.56
        rim.append((math.cos(a) * reach, math.sin(a) * reach))
    for side in (-1, 1):
        edge = [build.verts.new((x, side * depth * 0.32, z)) for x, z in rim]
        inner = [build.verts.new((x * 0.62, side * depth * 0.82, z * 0.62)) for x, z in rim]
        middle = build.verts.new((0, side * depth, 0))
        soft.append(edge)
        for i in range(10):
            j = (i + 1) % 10
            build.faces.new((edge[i], edge[j], inner[j], inner[i]))
            build.faces.new((inner[i], inner[j], middle))
    for i in range(10):
        j = (i + 1) % 10
        build.faces.new((soft[0][i], soft[0][j], soft[1][j], soft[1][i]))
    bmesh.ops.recalc_face_normals(build, faces=build.faces)
    build.to_mesh(mesh)
    build.free()
    mesh.materials.append(material)
    obj = bpy.data.objects.new('star', mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = at
    return obj


def snow_on(parts, obj, thickness, detail, **options):
    bpy.context.view_layer.update()
    parts.append(snow.cover(obj, thickness, detail, **options))


def lantern():
    """A leaning wooden post with a hanging lantern, 2.6 high. It hangs towards +X."""
    wood, iron = m.clay('wood'), m.clay('charcoal', 0.45)
    parts = [s.box('post', (0.17, 0.17, 2.6), (0, 0, 1.3), wood, 0.03, (0, -0.03, 0)),
             s.box('arm', (1.0, 0.12, 0.12), (0.34, 0, 2.42), wood, 0.02),
             s.box('brace', (0.6, 0.08, 0.08), (0.24, 0, 2.18), wood, 0.0, (0, -0.8, 0)),
             s.box('hook', (0.03, 0.03, 0.18), (0.72, 0, 2.28), iron, 0),
             s.box('glass', (0.34, 0.34, 0.42), (0.72, 0, 1.96), m.glow('#ffc06a', 12), 0.03, top=1.12),
             s.box('base', (0.4, 0.4, 0.06), (0.72, 0, 1.74), iron, 0.0),
             s.cylinder('roof', 0.33, 0.2, (0.72, 0, 2.25), iron, 0.0, (0, 0, math.pi / 4), top=0.05, sides=4)]
    snow_on(parts, parts[1], 0.09, 0.05, smooth=5)
    return parts


def street_lamp(height=4.3):
    iron, white = m.clay('#2b3a52', 0.45), m.snow()
    top = height
    return [s.cylinder('foot', 0.22, 0.34, (0, 0, 0.17), iron, 0.0, top=0.12, sides=8), s.cylinder('pole', 0.075, height, (0, 0, height / 2), iron, 0.0, sides=6),
            s.cylinder('collar', 0.26, 0.08, (0, 0, top), iron, 0.0, sides=8), s.cylinder('glass', 0.2, 0.56, (0, 0, top + 0.31), m.glow('#ffc06a', 12), 0.0, top=0.3, sides=8),
            s.cylinder('hat', 0.44, 0.2, (0, 0, top + 0.68), iron, 0.0, top=0.12, sides=8), r.lump('cap', (0.42, 0.42, 0.3), white, (0, 0, top + 0.66), 2, 0.1, 8)]


def fence(length=4.0, posts=4):
    rng = random.Random(3)
    wood, white = m.clay('wood'), m.snow()
    parts = []
    for i in range(posts):
        x = -length / 2 + length * (i + 0.5) / posts
        lean = rng.uniform(-0.06, 0.06)
        parts.append(s.box('post', (0.2, 0.16, 1.05), (x, 0, 0.5), wood, 0.0, (0, lean, 0)))
        parts.append(r.lump('cap', (0.17, 0.15, 0.17), white, (x + lean * 0.5, 0, 1.0), i, 0.1, 6))
    for z in (0.42, 0.8):
        parts.append(s.box('rail', (length, 0.07, 0.12), (0, -0.05, z), wood, 0.0, (0, rng.uniform(-0.02, 0.02), 0)))
        parts.append(s.box('snow', (length, 0.11, 0.07), (0, -0.05, z + 0.085), white, 0.0))
    return parts
