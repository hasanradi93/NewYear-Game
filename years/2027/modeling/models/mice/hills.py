"""What lies behind and in front of the village: the next hill, the mountains and the near snow bank."""
import math
import random

import bpy
from mathutils import Vector, noise

from kit import materials as m
from kit import shapes as s
from kit import snow, stage
from kit.materials import rgb
from models.mice import land as mice_land
from models.village import buildings, nature


def _place(angle, distance, shape):
    x, y = distance * math.sin(angle), distance * math.cos(angle)
    return (x, y, shape(x, y))


def hill(x, y):
    """A long slope with soft tops, lower behind the clock tower so that it stands free."""
    distance, angle = math.hypot(x, y), math.atan2(x, y)
    rise = min(1.0, max(0.0, (distance - 13) / 16))
    waves = 1.9 + 2.9 * min(1.0, abs(angle - 0.05) / 0.55) ** 1.2 + 0.55 * math.sin(angle * 6.7 + 0.5)
    return waves * rise ** 1.15 + snow.height_field(x, y, 7.7, 0.16, 0.35)


def next_hill():
    """Little houses that belong to somebody we do not know."""
    mice_land.ground(12.0, 34.0, -1.6, 1.6, 90, 300, 'hill', hill, m.snow('#dbe6fb'))
    rng = random.Random(12)
    walls, roofs = ('cream', 'coral', 'mint', 'mustard', 'sky', 'rose'), ('berry', 'teal', 'berry_dark', 'plum')
    homes = [(-1.13, 20.5), (-0.79, 19.0), (-0.565, 23.5), (-0.29, 20.5), (-0.06, 25.0), (0.17, 22.5), (0.315, 19.5), (0.52, 22.0), (0.755, 20.0), (1.02, 23.0), (1.215, 19.5)]
    for i, (angle, distance) in enumerate(homes):
        place = _place(angle, distance, hill)
        buildings.house('neighbour', (place[0], place[1], place[2] - 0.08), -angle + rng.uniform(-0.45, 0.45), 1.18, wall=walls[i % 6], roof=roofs[i % 4], lights=i % 3 == 0, wreathed=False, snow_depth=0.12)
        glow = _place(angle, distance - 1.7, hill)
        stage.lamp((glow[0], glow[1], glow[2] + 0.7), '#ff9d4a', 34, 0.3)
    for _ in range(74):
        angle, distance = rng.uniform(-1.5, 1.5), rng.uniform(16.5, 31.0)
        if all(abs(angle - a) * distance > 1.7 or distance > d + 1.0 for a, d in homes):
            place = _place(angle, distance, hill)
            nature.pine(at=(place[0], place[1], place[2] - 0.1), height=rng.uniform(1.9, 3.3), seed=rng.randint(1, 999), layers=3)


def alpine():
    """Snow that cannot hold on to steep places: there the blue rock looks out."""
    known = bpy.data.materials.get('alpine')
    if known:
        return known
    material = bpy.data.materials.new('alpine')
    material.use_nodes = True
    nodes, link = material.node_tree.nodes, material.node_tree.links.new
    shape, split, ramp = nodes.new('ShaderNodeNewGeometry'), nodes.new('ShaderNodeSeparateXYZ'), nodes.new('ShaderNodeValToRGB')
    for element, (position, colour) in zip(ramp.color_ramp.elements, ((0.50, '#7286cb'), (0.60, '#ccd8f8'))):
        element.position, element.color = position, rgb(colour)
    link(shape.outputs['Normal'], split.inputs[0])
    link(split.outputs['Z'], ramp.inputs[0])
    link(ramp.outputs[0], nodes['Principled BSDF'].inputs['Base Color'])
    nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.8
    return material


def peak(angle, distance, reach, tall, seed):
    """One mountain with soft ridges. The steepest places are bare blue rock."""
    cx, cy = distance * math.sin(angle), distance * math.cos(angle)

    def ridge(x, y, scale, shift):
        return 1 - min(1.0, 2.1 * abs(noise.noise(Vector((x * scale + shift, y * scale - shift, seed * 3.3)))))

    def shape(x, y):
        slope = max(0.0, 1 - math.hypot(x - cx, y - cy) / reach)
        return tall * slope ** 1.12 * (0.56 + 0.34 * ridge(x, y, 0.060, seed) + 0.13 * ridge(x, y, 0.15, seed + 5))
    snow.ground('peak', (reach * 2.1, reach * 2.1), 170, shape, alpine(), (cx, cy, -2.0))


def mountains():
    """A blue range. The last light of the year still touches one side of it."""
    peaks = ((-1.50, 64, 27, 19), (-1.13, 70, 30, 26), (-0.80, 66, 24, 17), (-0.50, 74, 30, 27), (-0.19, 70, 23, 16.5), (0.14, 78, 28, 21), (0.46, 70, 29, 27), (0.77, 74, 25, 18), (1.05, 68, 30, 25.5), (1.42, 66, 28, 20))
    for i, (angle, distance, reach, tall) in enumerate(peaks):
        peak(angle, distance, reach, tall, i * 3 + 2)
    stage.sun((0.95, 0.22, -0.26), '#ff8f78', 1.9)
    rng = random.Random(3)
    green = m.clay('pine_dark')
    for _ in range(260):
        angle, distance = rng.uniform(-1.6, 1.6), rng.uniform(36, 47)
        tall = rng.uniform(2.6, 4.6)
        ground = 1.7 + 0.8 * math.sin(angle * 5 + 1) + (distance - 36) * 0.07
        s.cylinder('far_pine', tall * 0.27, tall, (distance * math.sin(angle), distance * math.cos(angle), ground), green if rng.random() < 0.5 else m.snow('#c3d0f4'), 0, top=0.03, sides=9)
    mice_land.ground(30, 60, -1.7, 1.7, 30, 160, 'valley', lambda x, y: 0.6 + 0.8 * math.sin(math.atan2(x, y) * 5 + 1) + snow.height_field(x, y, 2.2, 0.05, 1.2), m.snow('#c3d0f4'))


def bank(x, y):
    """The snow right in front of us."""
    distance, angle = math.hypot(x, y), math.atan2(x, y)
    crest = 1.02 + 0.10 * math.sin(angle * 5.3 + 0.8) + 0.07 * math.sin(angle * 11.7) + 0.34 * mice_land._ease(1.45, 1.85, abs(angle))
    return crest - 0.95 * ((distance - 3.55) / 1.2) ** 2 + snow.height_field(x, y, 5.5, 0.9, 0.05)


def berries(angle, distance, tall, seed):
    """A twig with red berries that looks out of the snow."""
    rng = random.Random(seed)
    x, y, z = _place(angle, distance, bank)
    for _ in range(5):
        lean, turn, reach = rng.uniform(0.15, 0.75), rng.uniform(0, math.tau), tall * rng.uniform(0.6, 1.0)
        line = [(x + math.cos(turn) * reach * lean * t * t, y + math.sin(turn) * reach * lean * t * t * 0.5, z - 0.03 + reach * t) for t in (0, 0.25, 0.5, 0.75, 1)]
        s.tube('twig', line, 0.0055, m.clay('wood_dark'))
        for t in (0.55, 0.72, 0.88, 1.0):
            px, py, pz = (a + (b - a) * (t * 4 % 1 or 1) for a, b in zip(line[min(3, math.ceil(t * 4) - 1)], line[math.ceil(t * 4)]))
            berry = (px + rng.uniform(-0.02, 0.02), py - 0.012, pz + rng.uniform(-0.012, 0.012))
            s.ball('berry', 0.017, berry, m.clay('#d8283c', 0.3, 0), detail=14)
            s.ball('cap', 0.0125, (berry[0], berry[1], berry[2] + 0.011), m.snow(), (1, 1, 0.55), detail=10)


def near_bank():
    mice_land.ground(2.6, 4.35, -2.1, 2.1, 46, 620, 'bank', bank)
    for i, (angle, distance, tall) in enumerate(((-1.665, 3.75, 1.75), (-1.86, 3.9, 1.5), (1.665, 3.8, 1.7), (1.86, 3.7, 1.5))):
        place = _place(angle, distance, bank)
        nature.pine(at=(place[0], place[1], place[2] - 0.06), height=tall, seed=71 + i * 5, layers=4)
    for i, (angle, tall) in enumerate(((-1.22, 0.27), (-0.90, 0.20), (-0.33, 0.23), (0.10, 0.17), (0.50, 0.24), (0.93, 0.21), (1.24, 0.27))):
        berries(angle, 3.6, tall, i + 3)
    rng = random.Random(9)
    for _ in range(26):
        angle = rng.uniform(-1.9, 1.9)
        place = _place(angle, rng.uniform(3.4, 3.7), bank)
        s.ball('lump', rng.uniform(0.05, 0.13), (place[0], place[1], place[2] - 0.02), m.snow(), (1.4, 1.1, 0.6), detail=16)


def haze(colour, start, depth, amount, brightness=1.0):
    """Blue air between us and the hills. Keeps the sky transparent."""
    scene = bpy.context.scene
    scene.use_nodes = True
    scene.view_layers[0].use_pass_mist = True
    scene.world.mist_settings.start, scene.world.mist_settings.depth = start, depth
    scene.world.mist_settings.falloff = 'LINEAR'
    tree = scene.node_tree
    tree.nodes.clear()
    layers, output = tree.nodes.new('CompositorNodeRLayers'), tree.nodes.new('CompositorNodeComposite')
    part, tint, mix, alpha = (tree.nodes.new(f'CompositorNode{kind}') for kind in ('Math', 'MixRGB', 'MixRGB', 'SetAlpha'))
    part.operation = 'MULTIPLY'
    part.inputs[1].default_value = amount
    tint.blend_type = 'MULTIPLY'
    tint.inputs[0].default_value = 1
    tint.inputs[2].default_value = [value * brightness for value in rgb(colour)[:3]] + [1]
    alpha.mode = 'REPLACE_ALPHA'
    link = tree.links.new
    link(layers.outputs['Mist'], part.inputs[0])
    link(layers.outputs['Alpha'], tint.inputs[1])
    link(part.outputs[0], mix.inputs[0])
    link(layers.outputs['Image'], mix.inputs[1])
    link(tint.outputs[0], mix.inputs[2])
    link(mix.outputs[0], alpha.inputs[0])
    link(layers.outputs['Alpha'], alpha.inputs[1])
    link(alpha.outputs[0], output.inputs['Image'])
