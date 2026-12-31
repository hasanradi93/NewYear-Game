"""What waits below the snow: frozen grass, leaves, pebbles, ice and the first tiny flowers. Seen from above."""
import math
import random

import bmesh
import bpy
from mathutils import Matrix, Vector, noise

from kit import materials as m
from kit import shapes as s
from kit import snow, stage
from models.snowman import forms as f

HALF = 5.2
rng = random.Random(27)


def land(x, y):
    return 0.10 * noise.noise(Vector((x * 0.55, y * 0.55, 1.7))) + 0.035 * noise.noise(Vector((x * 2.1, y * 2.1, 5.0)))


def _earth():
    """Moss and soil that flow into each other."""
    material = bpy.data.materials.new('earth')
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shader = nodes['Principled BSDF']
    coords = nodes.new('ShaderNodeTexCoord')
    cloud = nodes.new('ShaderNodeTexNoise')
    cloud.inputs['Scale'].default_value = 0.62
    cloud.inputs['Detail'].default_value = 5
    ramp = nodes.new('ShaderNodeValToRGB')
    stops = [(0.30, '#8a6038'), (0.43, '#9c7a42'), (0.52, '#7f8c42'), (0.66, '#5f8440'), (0.80, '#4c7a4a')]
    while len(ramp.color_ramp.elements) < len(stops):
        ramp.color_ramp.elements.new(0.5)
    for element, (place, colour) in zip(ramp.color_ramp.elements, stops):
        element.position = place
        element.color = m.rgb(colour)
    links.new(coords.outputs['Object'], cloud.inputs['Vector'])
    links.new(cloud.outputs['Fac'], ramp.inputs['Fac'])
    links.new(ramp.outputs['Color'], shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value = 0.9
    m._add_bump(material, shader, 9, 0.05)
    return material


def _free(x, y, taken, gap):
    return all(math.hypot(x - a, y - b) > gap + r for a, b, r in taken)


def _grass(count):
    """Thousands of short blades in a few shared meshes."""
    tones = ['#6f9a45', '#8aa84c', '#a9ad58', '#5b8a4e', '#c9c79a']
    builds = [bmesh.new() for _ in tones]
    placed = 0
    while placed < count:
        x, y = rng.uniform(-HALF, HALF), rng.uniform(-HALF, HALF)
        dense = noise.noise(Vector((x * 0.62, y * 0.62, 0.0))) + 0.25 * noise.noise(Vector((x * 2.0, y * 2.0, 3.0)))
        if dense < rng.uniform(-0.28, 0.30):
            continue
        placed += 1
        for _ in range(3):
            build = builds[min(4, int(rng.random() ** 1.3 * 5))]
            height, width = rng.uniform(0.10, 0.27), rng.uniform(0.012, 0.022)
            a, lean = rng.random() * math.tau, rng.uniform(0.05, 0.16)
            px, py = x + rng.uniform(-0.06, 0.06), y + rng.uniform(-0.06, 0.06)
            side = Vector((math.cos(a), math.sin(a), 0)) * width
            bend = Vector((-math.sin(a), math.cos(a), 0)) * lean
            root = Vector((px, py, land(px, py) - 0.01))
            points = [root - side, root + side, root + bend * 0.35 + Vector((0, 0, height * 0.6)) + side * 0.7, root + bend * 0.35 + Vector((0, 0, height * 0.6)) - side * 0.7, root + bend + Vector((0, 0, height))]
            verts = [build.verts.new(p) for p in points]
            build.faces.new(verts[:4])
            build.faces.new((verts[3], verts[2], verts[4]))
    for build, tone in zip(builds, tones):
        mesh = bpy.data.meshes.new('grass')
        build.to_mesh(mesh)
        build.free()
        mesh.materials.append(m.clay(tone, 0.8, 0))
        bpy.context.scene.collection.objects.link(bpy.data.objects.new('grass', mesh))


def _leaf(x, y, size, colour, turn):
    """A fallen leaf with a folded middle."""
    build = bmesh.new()
    rows = []
    for i in range(9):
        t = i / 8
        wide = math.sin(t ** 0.8 * math.pi) * 0.42 * (1 + 0.16 * math.cos(i * math.pi))
        rows.append([build.verts.new((u * wide, t - 0.5, abs(u) * 0.16 * wide + 0.10 * math.sin(t * 3))) for u in (-1, -0.5, 0, 0.5, 1)])
    for low, high in zip(rows, rows[1:]):
        for k in range(4):
            build.faces.new((low[k], low[k + 1], high[k + 1], high[k]))
    mesh = bpy.data.meshes.new('leaf')
    build.to_mesh(mesh)
    build.free()
    mesh.materials.append(m.clay(colour, 0.55, 0.1))
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    leaf = bpy.data.objects.new('leaf', mesh)
    bpy.context.scene.collection.objects.link(leaf)
    leaf.scale = (size, size, size)
    leaf.location = (x, y, land(x, y) + 0.05)
    leaf.rotation_euler = (rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), turn)
    solid = leaf.modifiers.new('thick', 'SOLIDIFY')
    solid.thickness = 0.03
    vein = s.tube('stem', [(0, -0.72, 0.0), (0, -0.5, 0.0), (0, 0.42, 0.045)], 0.018, m.clay('#7a4a2a', 0.7, 0))
    vein.parent = leaf


def _flower(x, y, colour, size):
    z = land(x, y)
    lean = (rng.uniform(-0.05, 0.05), rng.uniform(-0.12, -0.02))
    top = (x + lean[0], y + lean[1], z + 0.22 * size)
    s.tube('stem', [(x, y, z), ((x + top[0]) / 2, (y + top[1]) / 2, z + 0.12 * size), top], 0.013, m.clay('#6f9a45', 0.7, 0))
    for i in range(6):
        a = i / 6 * math.tau + rng.random() * 0.2
        s.ball('petal', 0.062 * size, (top[0] + math.cos(a) * 0.068 * size, top[1] + math.sin(a) * 0.068 * size, top[2] + 0.012), m.clay(colour, 0.6, 0), (1.35, 0.75, 0.42), (0, -0.35, a), detail=14)
    s.ball('heart', 0.040 * size, (top[0], top[1], top[2] + 0.022), m.clay('#f7b52e', 0.5, 0), (1, 1, 0.7), detail=14)
    for side in (-1, 1):
        s.ball('green', 0.075 * size, (x + side * 0.075, y, z + 0.035), m.clay('#5f9445', 0.7, 0), (1.4, 0.5, 0.25), (0, -side * 0.5, 0), detail=12)


def _ice(x, y, size, seed):
    """A frozen puddle."""
    ice = m.clay('#bfe0f6', 0.08, 0)
    ice.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 0.8
    wave = lambda a: 1 + 0.34 * noise.noise(Vector((math.cos(a) * 1.1, math.sin(a) * 1.1, seed)))
    puddle = f.lathe('ice', [(0.0, 0.055), (size * 0.93, 0.055), (size, 0.03), (size * 1.02, -0.06)], ice, (x, y, land(x, y) + 0.02), waves=wave)
    puddle.scale = (1.0, 0.92, 1)
    white = m.clay('#ffffff', 0.4, 0)
    for _ in range(3):
        a, r = rng.random() * math.tau, size * rng.uniform(0.1, 0.4)
        start = Vector((x + math.cos(a) * r, y + math.sin(a) * r, land(x, y) + 0.08))
        for _branch in range(3):
            b = a + rng.uniform(-1.3, 1.3)
            middle = start + Vector((math.cos(b), math.sin(b), 0)) * size * 0.22
            end = middle + Vector((math.cos(b + 0.5), math.sin(b + 0.5), 0)) * size * 0.2
            s.tube('crack', [start, middle, end], 0.007, white)


def build():
    stage.reset()
    background = bpy.context.scene.world.node_tree.nodes['Background']
    background.inputs['Color'].default_value = m.rgb('#a9c2ff')
    background.inputs['Strength'].default_value = 0.85
    snow.ground('land', (HALF * 2.3, HALF * 2.3), 150, land, _earth())
    taken = []
    for x, y, size, seed in ((-2.6, 2.1, 0.92, 1.0), (2.9, -0.3, 0.78, 4.0), (-1.5, -3.1, 0.80, 7.0), (3.1, 3.7, 0.6, 9.0), (-4.3, -0.7, 0.55, 12.0)):
        _ice(x, y, size, seed)
        taken.append((x, y, size))
    _grass(5200)
    stones = ['#a7a9b8', '#8b90a6', '#c2b8ad', '#9a8f8a', '#d6d2cf']
    for _ in range(120):
        x, y = rng.uniform(-HALF, HALF), rng.uniform(-HALF, HALF)
        size = rng.uniform(0.05, 0.16) * (1.5 if rng.random() < 0.14 else 1)
        if _free(x, y, taken, size):
            f.packed('stone', size, (x, y, land(x, y) + size * 0.25), (1.2, 1, 0.62), rng.random() * 40, 0.16, m.clay(rng.choice(stones), 0.6, 0.2), 20)
    for _ in range(64):
        x, y = rng.uniform(-HALF, HALF), rng.uniform(-HALF, HALF)
        if _free(x, y, taken, 0.1):
            _leaf(x, y, rng.uniform(0.34, 0.56), rng.choice(['#d8842f', '#c4542c', '#e0a83e', '#a8482c', '#b98a3c', '#8f5a34']), rng.random() * math.tau)
    for _ in range(17):
        cx, cy = rng.uniform(-HALF, HALF), rng.uniform(-HALF, HALF)
        if not _free(cx, cy, taken, 0.3):
            continue
        colour = rng.choice(['#ffffff', '#ffffff', '#c9b2f2', '#ffe07a', '#ffc4d4'])
        for _i in range(rng.randint(2, 5)):
            _flower(cx + rng.uniform(-0.3, 0.3), cy + rng.uniform(-0.3, 0.3), colour, rng.uniform(0.95, 1.4))
    for _ in range(9):
        x, y, a = rng.uniform(-HALF, HALF), rng.uniform(-HALF, HALF), rng.random() * math.tau
        step = Vector((math.cos(a), math.sin(a), 0)) * 0.34
        line = [Vector((x, y, land(x, y) + 0.05)) + step * k + Vector((rng.uniform(-0.05, 0.05), rng.uniform(-0.05, 0.05), 0)) for k in range(4)]
        s.tube('twig', f.smooth_path(line, 5), 0.028, m.clay('#7a4e32', 0.8, 0.3))
        s.tube('twig', [line[1], line[1] + step * 0.4 + Vector((step.y, -step.x, 0.1)) * 0.5], 0.018, m.clay('#7a4e32', 0.8, 0.3))
    for _ in range(80):
        x, y = rng.uniform(-HALF, HALF), rng.uniform(-HALF, HALF)
        f.packed('frost', rng.uniform(0.03, 0.10), (x, y, land(x, y) + 0.02), (1.6, 1.3, 0.35), rng.random() * 30, 0.2, m.snow('#ffffff'), 14)
    stage.sun((0.84, -0.12, -0.60), '#ffdca6', 4.6, 2.5)


def run(out, size='512', samples='16', name='snowman_ground', exposure='-0.18'):
    build()
    pitch = math.radians(58)
    stage.camera((0, -math.cos(pitch) * 30, math.sin(pitch) * 30), (0, 0, 0), ortho=8.4)
    stage.quality(int(size), int(size), int(samples))
    view = bpy.context.scene.view_settings
    view.view_transform, view.look, view.exposure = 'Standard', 'None', float(exposure)
    stage.render(f'{out}/{name}.png')
