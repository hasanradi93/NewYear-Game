"""The picture on the ticket and on the postcard: the open box, its glowing garden, the fox and the gift.

bash tools/modeling/render.sh 2027/box/art part=0.5 samples=24
node tools/art/publish.mjs years/2027/games/secret-winter-box/assets/art.recipe.json
"""
import math
import random

import bpy

from kit import materials as m
from kit import shapes as s
from kit import stage
from models.box import case as box_case, fox as box_fox, garden as box_garden, gift as box_gift, lid as box_lid, room as box_room, tiles as box_tiles

LAMP = '#ffb23e'
GARDEN = [
    # column, row, kind, quarter turns, lit
    (0, 0, 'pine', 0, 1), (1, 0, 'cabin', 0, 1), (2, 0, 'grove', 0, 1), (3, 0, 'pine', 0, 1),
    (0, 1, 'grove', 0, 1), (1, 1, 'straight', 0, 0), (2, 1, 'curve', 1, 1), (3, 1, 'end', 3, 1),
    (0, 2, 'snowman', 0, 1), (1, 2, 'curve', 1, 1), (2, 2, 'curve', 3, 1), (3, 2, 'bush', 0, 1),
    (0, 3, 'end', 1, 1), (1, 3, 'curve', 3, 1), (2, 3, 'pond', 0, 1), (3, 3, 'curve', 0, 0),
]


def _spot(column, row):
    return column - 1.5, 1.5 - row


def _cool_glass(parts):
    """A lantern that is still dark is made of pale blue glass."""
    for part in parts:
        for slot in getattr(part, 'material_slots', []):
            if slot.material and slot.material.name.startswith('lamp_off'):
                slot.material = m.clay('#aebfee', 0.15)


def _garden():
    for column, row, kind, turn, lit in GARDEN:
        x, y = _spot(column, row)
        path = kind in box_tiles.ARMS
        parts = box_tiles.tile(kind, bool(lit), 40) if path else box_garden.GARDEN[kind](bool(lit), 34)
        s.group(kind, parts, (x, y, 0), -turn * math.pi / 2)
        if not lit:
            _cool_glass(parts)
            continue
        for lx, ly in box_tiles.LANTERNS.get(kind, []):
            a = -turn * math.pi / 2
            stage.lamp((x + lx * math.cos(a) - ly * math.sin(a), y + lx * math.sin(a) + ly * math.cos(a), 0.42), LAMP, 15, 0.09)
        if kind == 'cabin':
            stage.lamp((x + 0.1, y - 0.42, 0.24), LAMP, 5, 0.08)
        if kind in ('pine', 'grove', 'snowman'):
            stage.lamp((x + 0.1, y - 0.42, 0.55), LAMP, 4, 0.12)


def _painted_sky():
    """The evening inside the lid, from orange behind the hills to deep blue."""
    material = bpy.data.materials.new('sky_evening')
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shader = nodes['Principled BSDF']
    coords, split, ramp = nodes.new('ShaderNodeTexCoord'), nodes.new('ShaderNodeSeparateXYZ'), nodes.new('ShaderNodeValToRGB')
    reach = nodes.new('ShaderNodeMapRange')
    reach.inputs['From Min'].default_value, reach.inputs['From Max'].default_value = 0.9, 4.6
    stops = [(0.0, '#ffb070'), (0.14, '#f08a78'), (0.3, '#a45f9e'), (0.52, '#3c4fb0'), (0.8, '#1c2f86'), (1.0, '#131f63')]
    while len(ramp.color_ramp.elements) < len(stops):
        ramp.color_ramp.elements.new(0.5)
    for element, (at, colour) in zip(ramp.color_ramp.elements, stops):
        element.position, element.color = at, m.rgb(colour)
    links.new(coords.outputs['Object'], split.inputs['Vector'])
    links.new(split.outputs['Z'], reach.inputs['Value'])
    links.new(reach.outputs['Result'], ramp.inputs['Fac'])
    for name in ('Base Color', 'Emission Color'):
        links.new(ramp.outputs['Color'], shader.inputs[name])
    shader.inputs['Emission Strength'].default_value = 0.42
    shader.inputs['Roughness'].default_value = 0.9
    return material


def _lid():
    parts = box_lid.lid(moon=True)
    evening = _painted_sky()
    for part in parts:
        for slot in getattr(part, 'material_slots', []):
            if slot.material and slot.material.name.startswith('sky_#'):
                slot.material = evening
    rng = random.Random(5)
    for _ in range(26):
        x, z = rng.uniform(-1.9, 1.9), rng.uniform(2.5, 4.4)
        if math.hypot(x - 1.18, z - 3.85) > 0.55:
            parts.append(s.ball('star', rng.uniform(0.011, 0.026), (x, 0.245, z), m.glow('#fff3d6', 9), detail=6))
    lid = s.group('lid', parts, (0, 2.4, 0.182))
    lid.rotation_euler = (-0.27, 0, 0)
    stage.lamp((0.1, 1.95, 1.2), '#ffbf80', 14, 0.5)


def _magic():
    """Golden dust that swirls out of the gift, snow that falls only inside the box."""
    rng = random.Random(27)
    gx, gy = _spot(3, 1)

    def swirl(t):
        return gx + 0.05 - t * 0.12 + math.sin(t * 6.4) * 0.42 * t ** 0.6, gy - 0.1 + math.cos(t * 6.4) * 0.3 * t, 0.42 + t * 3.0

    for i in range(210):
        t = (i / 210) ** 0.85
        a, wide = rng.uniform(0, math.tau), rng.random() * (0.09 + t * 0.34)
        x, y, z = swirl(t)
        s.ball('dust', rng.uniform(0.010, 0.030) * (1.2 - t * 0.6), (x + math.cos(a) * wide, y, z + math.sin(a) * wide), m.glow('#ffc04a', 14), detail=6)
    for i in range(10):
        t = (i + 0.8) / 11
        x, y, z = swirl(t)
        star = box_gift.star()[0]
        star.location = (x + rng.uniform(-0.2, 0.2), y - 0.25, z + rng.uniform(-0.1, 0.1))
        star.rotation_euler = (math.pi / 2 + rng.uniform(-0.4, 0.4), rng.uniform(-0.7, 0.7), rng.uniform(-0.5, 0.5))
        star.scale = (0.27 - t * 0.1,) * 3
    for _ in range(130):
        s.ball('flake', rng.uniform(0.008, 0.021), (rng.uniform(-2, 2), rng.uniform(-2, 2), rng.uniform(0.25, 3.2)), m.glow('#e4ecff', 1.6), detail=6)


def _gift(eye):
    """The gift has just opened: its cover floats and golden light pours out."""
    gx, gy = _spot(3, 1)
    cover = s.group('cover', box_gift.cover(), (0.03, 0.05, 0.43))
    cover.rotation_euler = (0.3, -0.26, 0)
    for side in (1, -1):
        half = s.group('half', box_gift.bow(), (0, 0, 0.09))
        half.scale.x = side
        half.parent = cover
    s.group('gift', box_gift.body() + [cover, s.ball('light', 0.175, (0, 0, 0.2), m.glow('#ffb52e', 5), (1, 1, 0.42), detail=12)], (gx - 0.05, gy, 0.03), -0.4, 1.75)
    box_room.disc((gx - 0.1, gy + 0.5, 0.95), 1.15, eye, box_room.soft_light('#ffb84a', 0.4, ((0.0, 0.0), (0.45, 0.2), (1.0, 1.0), (1.0, 1.0))))
    stage.lamp((gx - 0.05, gy, 0.62), '#ffb52e', 34, 0.12)
    stage.lamp((gx - 0.3, gy - 0.45, 1.15), '#ffb52e', 26, 0.2)


def build(eye):
    stage.reset()
    stage.gradient_sky([(0.0, '#2a3a8c'), (0.3, '#1a2a78'), (1.0, '#101a52')], 0.75)
    s.group('box', box_case.box(), (0, 0, 0))
    _lid()
    _garden()
    fx, fy = _spot(0, 3)
    box_fox.standing((fx + 0.3, fy + 0.0, 0.03), 0.42, 2.0, turn=0.06, tilt=0.12, nod=0.06, tail_turn=1.35, tail_lean=-0.5, step=0.16)
    stage.lamp((fx + 0.95, fy + 0.0, 1.1), LAMP, 16, 0.07)
    _gift(eye)
    box_room.cloth()
    _magic()
    box_room.lights(eye)
    stage.panel((-6, -9, 8), (0, 0, 0), 5, '#ffd3a8', 900)
    stage.panel((8, 6, 6), (0, 0, 0.5), 6, '#7f9cff', 900)
    stage.panel((-9, 7, 5), (-2, 3, -1), 6, '#5f7dff', 700)
    stage.panel((4, -10, 2.5), (0, -2, -0.5), 5, '#ffc79a', 260)


VIEWS = {
    # place of the camera, target, lens, size
    'art': ((4.1, -9.3, 5.7), (0.0, 0.1, 0.62), 53, (1080, 810)),
    'wide': ((3.6, -9.5, 4.9), (-0.28, 0.25, 0.8), 40, (1200, 630)),
}


def run(out, view='art,wide', part='1', samples='96', name='box'):
    """`part` makes the picture smaller for a quick look: part=0.5 is half as wide."""
    for one in view.split(','):
        at, target, lens, size = VIEWS[one]
        build(at)
        stage.camera(at, target, lens, focus=(-0.5, -1.0, 0.5), fstop=0.4)
        stage.quality(*(round(side * float(part)) for side in size), int(samples), exposure=0.4)
        stage.finish(glare=0.5)
        stage.render(f'{out}/{name}_{one}.png')
