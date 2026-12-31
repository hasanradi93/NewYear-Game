"""The village on the first bright morning after the storm. Background of Wake the Snowman."""
import math
import random

import bpy

from kit import materials as m
from kit import shapes as s
from kit import snow, stage
from models.village import buildings, nature, props

SKY = [(0.0, '#fff1d6'), (0.035, '#ffe1b4'), (0.072, '#ffcdb4'), (0.112, '#e0c8ea'), (0.155, '#a2c4fb'), (0.225, '#6aa5f5'), (1.0, '#3f7edb')]
SUN = (0.84, -0.12, -0.50)


def land(x, y):
    """Two soft hills with a small valley between them, and a bank in front."""
    left = 1.55 * math.exp(-((x + 5.6) / 3.6) ** 2 - ((y - 4.5) / 3.4) ** 2)
    right = 1.25 * math.exp(-((x - 5.8) / 4.0) ** 2 - ((y - 5.2) / 3.6) ** 2)
    back = 2.5 * math.exp(-((x - 0.8) / 9.0) ** 2 - ((y - 13.0) / 4.2) ** 2)
    front = 0.05 * max(0.0, -y - 3.0) ** 1.8
    return left + right + back + front + snow.height_field(x, y, 6.2, 0.32, 0.16)


def bright_sky(extra=0.42):
    """Show the sky brighter than the light it gives, as a camera would see it."""
    tree = bpy.context.scene.world.node_tree
    seen = tree.nodes.new('ShaderNodeLightPath')
    power = tree.nodes.new('ShaderNodeMath')
    power.operation = 'MULTIPLY_ADD'
    power.inputs[1].default_value = extra
    power.inputs[2].default_value = tree.nodes['Background'].inputs['Strength'].default_value
    tree.links.new(seen.outputs['Is Camera Ray'], power.inputs[0])
    tree.links.new(power.outputs[0], tree.nodes['Background'].inputs['Strength'])


def _village():
    homes = [((-2.75, 1.6), 0.40, 0.98, 'cream', 'berry', 'pine', 1), ((2.95, 1.9), -0.44, 0.98, 'coral', 'berry_dark', 'teal', 1),
             ((-5.3, 3.9), 0.52, 0.95, 'mustard', 'teal', 'berry', -1), ((5.4, 4.6), -0.50, 0.95, 'mint', 'plum', 'berry', 1),
             ((-1.25, 6.4), 0.16, 0.80, 'rose', 'pine_dark', 'cream', 1), ((1.75, 7.6), -0.18, 0.78, 'mustard', 'berry', 'pine', -1),
             ((-8.6, 5.2), 0.68, 0.98, 'sky', 'berry_dark', 'mustard', 1), ((8.9, 5.8), -0.70, 0.98, 'cream', 'teal', 'berry', -1)]
    for (x, y), rot, scale, wall, roof, door, chimney in homes:
        z = land(x, y) - 0.06
        buildings.house(at=(x, y, z), rot=rot, scale=scale, wall=wall, roof=roof, door=door, chimney=chimney, lights=False, snow_depth=0.17)
        stage.lamp((x + math.sin(rot) * 1.2, y - math.cos(rot) * 1.2, z + 0.6), '#ffb469', 9, 0.3)


def _forest():
    rng = random.Random(23)
    near = ((-4.35, 0.1, 2.3), (-6.7, 1.3, 2.7), (4.7, 0.3, 2.5), (7.1, 1.7, 2.8), (-9.6, 0.9, 3.0), (10.0, 1.6, 3.1), (0.55, 3.6, 1.5), (-3.9, 5.3, 1.9), (3.8, 6.4, 1.9))
    for x, y, height in near:
        nature.pine(at=(x, y, land(x, y) - 0.06), height=height, seed=rng.randint(1, 999), snowy=1.05)
    for _ in range(74):
        x, y = rng.uniform(-17, 17), rng.uniform(9.0, 17.0)
        nature.pine(at=(x, y, land(x, y) - 0.1), height=rng.uniform(1.2, 2.3), seed=rng.randint(1, 999), layers=3, snowy=1.0)


def build():
    stage.reset()
    stage.gradient_sky(SKY, 0.86)
    bright_sky()
    snow.ground('land', (52, 38), 200, land, at=(0, 8, 0))
    for x, y, r, h, seed, tint in ((-15, 33, 12, 9.0, 1, '#dfe4f8'), (-3, 38, 12, 6.6, 2, '#eee6f0'), (9, 35, 12, 8.6, 5, '#dfe4f8'), (22, 32, 11, 7.2, 4, '#eee6f0')):
        nature.mountain((x, y, 0.2), r, h, seed, m.snow(tint))
    _village()
    _forest()
    props.fence((-3.5, -0.9, land(-3.5, -0.9)), (-1.5, 0.2, land(-1.5, 0.2)), 6)
    props.fence((1.7, 0.1, land(1.7, 0.1)), (3.9, -0.9, land(3.9, -0.9)), 6)
    s.ball('sun', 1.9, (-24.5, 60, 9.3), m.glow('#fff0c4', 9))
    stage.sun(SUN, '#ffdca6', 5.2, 2.5)
    stage.panel((-14, 6, 8), (0, 4, 1), 9, '#ffc27d', 420)


def run(out, width='800', height='400', samples='20', name='snowman_morning', film='Standard', exposure='-0.12'):
    build()
    stage.camera((0, -11.6, 3.15), (0, 4.0, 2.42), 34, focus=(0, 2.5, 1.0), fstop=0.45)
    stage.quality(int(width), int(height), int(samples))
    view = bpy.context.scene.view_settings
    view.view_transform, view.look, view.exposure = film, 'None' if film == 'Standard' else 'Medium High Contrast', float(exposure)
    stage.finish(fog='#ffe4c4', fog_start=14, fog_depth=95, fog_amount=0.24, glare=0.3)
    stage.render(f'{out}/{name}.png')
