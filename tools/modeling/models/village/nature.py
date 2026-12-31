"""Pine trees, mountains and rocks."""
import math
import random

import bmesh
import bpy

from kit import materials as m
from kit import shapes as s


def _skirt(name, radius, height, z, material, points, droop, rng, tip=0.03):
    """One layer of branches with a wavy hem."""
    mesh = bpy.data.meshes.new(name)
    build = bmesh.new()
    rows, sides = 7, points * 4
    grid = []
    for row in range(rows + 1):
        t = row / rows
        ring = []
        for i in range(sides):
            a = i / sides * math.tau
            wave = math.cos(a * points) * 0.5 + 0.5
            edge = (1 - t) ** 2
            r = (tip + (radius - tip) * (1 - t) ** 0.86) * (1 + 0.13 * (wave - 0.5) * edge)
            ring.append(build.verts.new((math.cos(a) * r, math.sin(a) * r, z + height * t - droop * wave * edge)))
        grid.append(ring)
    for low, high in zip(grid, grid[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            build.faces.new((low[i], low[j], high[j], high[i]))
    build.faces.new(reversed(grid[0]))
    build.faces.new(grid[-1])
    bmesh.ops.rotate(build, verts=build.verts, cent=(0, 0, 0), matrix=__import__('mathutils').Matrix.Rotation(rng.random() * math.tau, 3, 'Z'))
    build.to_mesh(mesh)
    build.free()
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    mesh.materials.append(material)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def pine(name='pine', at=(0, 0, 0), height=2.0, seed=1, snowy=1.0, colour='pine', layers=4, width=0.36):
    rng = random.Random(seed)
    trunk = height * 0.13
    parts = [s.cylinder('trunk', height * 0.055, trunk * 1.6, (0, 0, trunk * 0.8), m.clay('wood_dark'), 0.02, sides=12)]
    crown = height - trunk
    green, white = m.clay(colour), m.snow()
    for i in range(layers):
        t = i / layers
        radius = height * width * (1 - t * 0.74)
        tall = crown * (0.42 - t * 0.06)
        z = trunk + crown * t * 0.9
        points = 8 - i
        parts.append(_skirt('branches', radius, tall, z, green, points, height * 0.035, rng))
        if snowy > 0:
            cap = _skirt('frost', radius * (0.62 + 0.28 * snowy), tall * 0.86, z + tall * 0.2, white, points, height * 0.075, rng, 0.05)
            parts.append(cap)
    return s.group(name, parts, at, rng.random() * math.tau)


def decorated_tree(name='tree', at=(0, 0, 0), height=3.2, seed=4, strength=10):
    tree = pine(name, at, height, seed, snowy=0.55, layers=5, width=0.34)
    colours = ('#ffd27a', '#ff5b4d', '#ffd27a', '#76b7ff', '#ffd27a', '#ff9d5c')
    extra = []
    turns, count = 6.2, 74
    for i in range(count):
        t = i / count
        a = t * turns * math.tau
        r = height * 0.345 * (1 - t) ** 0.93 + 0.05
        z = height * 0.16 + height * 0.8 * t
        big = i % 5 == 2
        paint = m.clay('berry' if i % 2 else 'mustard', 0.25, 0) if big else m.glow(colours[i % len(colours)], strength)
        extra.append(s.ball('bauble', height * (0.024 if big else 0.0125), (math.cos(a) * r, math.sin(a) * r, z), paint, detail=14))
    extra.append(star((0, 0, height * 1.065), height * 0.085, m.glow('#ffd76a', 7)))
    for part in extra:
        part.parent = tree
    return tree


def star(at, radius, material, depth=0.35, rot=(math.pi / 2, 0, 0)):
    mesh = bpy.data.meshes.new('star')
    build = bmesh.new()
    rim = []
    for i in range(10):
        a = i / 10 * math.tau + math.pi / 2
        r = radius if i % 2 == 0 else radius * 0.5
        rim.append(build.verts.new((math.cos(a) * r, math.sin(a) * r, 0)))
    tops = [build.verts.new((0, 0, side * radius * depth)) for side in (1, -1)]
    for i in range(10):
        a, b = rim[i], rim[(i + 1) % 10]
        build.faces.new((a, b, tops[0]))
        build.faces.new((b, a, tops[1]))
    build.to_mesh(mesh)
    build.free()
    mesh.materials.append(material)
    obj = bpy.data.objects.new('star', mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = at
    obj.rotation_euler = rot
    return s.soften(obj, radius * 0.06, 2)


def mountain(at, radius, height, seed=1, material=None):
    from kit import snow
    rng = random.Random(seed)
    shift = rng.random() * 40

    def shape(x, y):
        dx, dy = (x - at[0]) / radius, (y - at[1]) / radius
        slope = max(0.0, 1 - math.hypot(dx, dy))
        ridge = 1 + 0.55 * snow.height_field(x, y, shift, 1.7 / radius, 1)
        return height * slope ** 1.15 * ridge
    return snow.ground('mountain', (radius * 2, radius * 2), 70, shape, material or m.snow('#dfe9fb'), at)
