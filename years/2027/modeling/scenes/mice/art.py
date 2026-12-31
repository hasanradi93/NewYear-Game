"""Key art of Who Hid the New Year?: a mouse runs away over the roofs with a golden 7 on its back.

    bash tools/modeling/render.sh 2027/mice/art shape=card+wide
    node tools/art/publish.mjs years/2027/games/find-missing-year/assets/art.recipe.json
"""
import math
import random

import bpy

from kit import materials as m
from kit import shapes as s
from kit import snow, stage
from models.mice import buildings as mice_buildings, hills as mice_hills, mouse as mice_mouse, props as mice_props
from models.village import buildings, nature

# The postcard crops the card shape, so its upper and lower 8 % stay free. The last number of the moon is its size.
SHOTS = {
    'card': dict(size=(1080, 810), at=(0.55, -8.0, 1.62), target=(0.34, 0, 0.97), lens=47, moon=(1.78, 20, 4.37, 1.3)),
    'wide': dict(size=(1200, 630), at=(0.80, -8.0, 1.62), target=(0.58, 0, 0.99), lens=38.5, moon=(1.76, 20, 3.33, 1.5)),
}
TOWER = (3.35, 7.2, -2.55)


ROOF_SNOW = '#c6d2fb'


def repaint(material, colour):
    """Another colour for a material of the game."""
    bpy.data.materials[material].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = m.rgb(colour)


def slope(x, y):
    """Deep snow on both sides of a roof ridge, blown into soft waves."""
    side = math.sqrt(y * y + 0.09) - 0.3
    return -0.80 * side + 0.16 * snow.height_field(x, y, 2.4, 0.55, 1) + 0.05 * snow.height_field(x, y, 6.1, 1.6, 1)


def roof():
    """A long roof under thick snow. The ridge runs from left to right, with a string of lights in front."""
    snow.ground('roof', (15, 7), 190, slope, m.snow(ROOF_SNOW))
    rng = random.Random(4)
    for _ in range(26):
        x, y = rng.uniform(-4, 5), rng.uniform(-2.1, -0.3)
        s.ball('lump', rng.uniform(0.04, 0.13), (x, y, slope(x, y)), m.snow(ROOF_SNOW), (1.3, 1.1, 0.7), detail=18)
    for i in range(9):
        x, y = -0.75 - i * 0.36, -0.10 - 0.13 * (i % 2)
        s.ball('print', 0.075, (x, y - 0.12, slope(x, y - 0.12) + 0.012), m.snow('#7f92da'), (1.2, 1.0, 0.18), (0.6, 0, 0), detail=16)
    hooks = [(-5.2, -1.02), (-3.1, -0.92), (-0.9, -1.0), (1.3, -0.92), (3.4, -1.0), (5.6, -0.95)]
    for (x0, y0), (x1, y1) in zip(hooks, hooks[1:]):
        buildings.fairy_lights((x0, y0, slope(x0, y0) + 0.16), (x1, y1, slope(x1, y1) + 0.16), 0.13, 9, 0.052, 7)


def thief():
    """The star of the picture, in the middle of a jump."""
    mouse = mice_mouse.run(0, 0.80)
    size = 1.62
    mouse.location, mouse.scale = (-0.18, -0.05, 0.20), (size, size, size)
    mouse.rotation_euler = (0.03, 0.16, 0.80)
    # From this side the whiskers of the near cheek would look like a second mouth.
    for part in mouse.children_recursive:
        if part.name.startswith('whisker') and part.data.splines[0].points[0].co.x < 0:
            part.hide_render = True
    seven = mice_props.digit('7')
    whole = s.group('seven', [seven], (-0.98, 0.34, 1.42), 0.20, 1.5)
    whole.rotation_euler = (0.05, -0.46, 0.20)
    for material, colour in (('clay_#5d4a48_0.6', '#fff1e4'), ('clay_berry_0.85', '#b81a32')):
        repaint(material, colour)
    for x, y, z, energy, colour in ((-1.5, -1.3, 2.2, 11, '#ffc46a'), (-1.9, 0.9, 1.0, 16, '#ffae52'), (1.3, -2.6, 0.9, 3, '#ffcf9c')):
        stage.lamp((x, y, z), colour, energy, 0.3)
    rng, puffs = random.Random(8), []
    for i in range(34):
        t = i / 33
        at = (-0.55 - t * 1.75 + rng.uniform(-0.12, 0.12), rng.uniform(-0.45, 0.25), 0.05 + math.sin(t * 2.6) * 0.42 + rng.uniform(-0.12, 0.2))
        puffs.append(s.ball('puff', rng.uniform(0.02, 0.085) * (1.15 - t * 0.6), at, m.snow(), (1.1, 1, 0.9), detail=16))
    for i in range(9):
        a = i * 0.7
        s.ball('spark', rng.uniform(0.018, 0.034), (-1.75 - i * 0.12 + 0.1 * math.sin(a * 3), -0.2, 1.05 + 0.75 * math.sin(a) * rng.uniform(0.4, 1)), m.glow('#ffd27a', 7), detail=10)
    return [mouse, *puffs], whole


def hands(tower):
    """Five minutes to twelve."""
    parts = []
    for angle, length, wide in ((-math.pi / 6, 0.34, 0.035), (-0.044, 0.23, 0.05)):
        hand = s.box('hand', (wide, 0.03, length), (math.sin(angle) * length * 0.42, -1.02, 3.46 + math.cos(angle) * length * 0.42), m.clay('#4a2a1c', 0.5, 0), 0.008, (0, angle, 0))
        parts.append(hand)
    for part in parts:
        part.parent = tower
    knob = s.ball('knob', 0.045, (0, -1.03, 3.46), m.metal('gold', 0.3), detail=16)
    knob.parent = tower


def village():
    tower, _ = mice_buildings.clock_tower(TOWER, -0.36, 1.0)
    hands(tower)
    bell = s.group('bell', mice_props.bell(), (0, -0.2, 4.74), 0, 1)
    bell.parent = tower
    homes = (('mint', 'berry', -4.4, 9.5, -2.3, 0.5, 1.35), ('rose', 'pine_dark', 0.7, 14.5, -1.9, 0.35, 1.25), ('sky', 'berry_dark', 6.4, 11.5, -2.4, -0.5, 1.35), ('cream', 'plum', -7.4, 15.0, -1.6, 0.3, 1.3), ('coral', 'teal', 8.8, 16.0, -1.7, -0.3, 1.3))
    for i, (wall, tiles, x, y, z, turn, size) in enumerate(homes):
        buildings.house('home', (x, y, z), turn, size, wall=wall, roof=tiles, door='pine', chimney=1 if i % 2 else -1, wreathed=False)
        stage.lamp((x - 0.2, y - 1.9, z + 1.0), '#ff9d4a', 46, 0.3)
    # Warm light on the clock and its empty sign, and in the street below the mouse.
    stage.lamp((TOWER[0] - 1.0, TOWER[1] - 2.7, TOWER[2] + 2.9), '#ffb56a', 46, 0.3)
    stage.lamp((0.5, 11.3, -0.7), '#ffe2c8', 95, 0.3)
    rng = random.Random(3)
    for x, y, z, tall in ((-2.95, 10.5, -2.3, 3.0), (-6.0, 11.5, -2.2, 3.4), (-0.3, 13.0, -2.1, 3.0), (1.45, 9.9, -2.5, 2.1), (-1.75, 11.4, -2.3, 3.5), (-0.95, 12.2, -2.2, 3.1), (2.0, 12.5, -2.2, 3.3), (5.0, 10.4, -2.4, 2.9), (7.7, 13.0, -2.2, 3.5), (-8.9, 13.0, -2.0, 3.8), (-3.9, 14.0, -1.8, 3.1), (10.4, 13.0, -2.2, 3.4)):
        nature.pine(at=(x, y, z), height=tall, seed=rng.randint(1, 99))
    snow.ground('valley', (60, 34), 90, lambda x, y: -2.35 + 0.05 * max(0.0, y - 9) + snow.height_field(x, y, 3.2, 0.14, 0.4), m.snow(), (0, 24, 0))
    buildings.fairy_lights((TOWER[0] - 1.0, TOWER[1] - 0.9, TOWER[2] + 4.0), (-5.6, 8.6, 1.35), 1.1, 24, 0.055)
    buildings.fairy_lights((TOWER[0] + 1.0, TOWER[1] - 1.3, TOWER[2] + 4.0), (8.4, 8.6, 1.4), 0.8, 14, 0.055)
    for angle, distance, reach, tall, seed in ((-0.40, 66, 27, 15, 2), (-0.15, 74, 30, 18, 5), (0.10, 72, 24, 11, 8), (0.42, 78, 30, 15, 17)):
        mice_hills.peak(angle, distance, reach, tall, seed)


def shine_only_on(lamp, things):
    group = bpy.data.collections.new(lamp.name)
    for thing in things:
        for part in [thing, *thing.children_recursive]:
            group.objects.link(part)
    lamp.light_linking.receiver_collection = group


def moonlight(at, stars, seven):
    """Blue light from behind, a weak fill from the front and a warm lamp that shines only on the mouse and its puffs of snow."""
    # Gold brings bright panels to mirror. Here they must not light the snow.
    for lamp in [thing for thing in bpy.data.objects if thing.name.startswith('panel')]:
        shine_only_on(lamp, [seven])
    moon = s.group('moon', mice_props.moon(True), at[:3], 0, at[3])
    moon.rotation_euler = (-0.14, 0.10, 0.02)
    stage.sun((-0.45, -0.55, -0.70), '#a9c0ff', 2.5)
    stage.sun((-0.5, 0.62, -0.62), '#86a2ff', 0.6)
    key = stage.panel((1.5, -5.6, 3.2), (-0.2, 0, 1.0), 2.4, '#ffdcb8', 120)
    shine_only_on(key, stars)


def run(out, shape='card', part='1', samples='110', exposure='0'):
    for name in shape.split('+'):
        shot = SHOTS[name]
        stage.reset()
        stage.gradient_sky([(0.0, '#ffb083'), (0.06, '#d98a93'), (0.14, '#6b61b0'), (0.26, '#2f479b'), (0.5, '#182c74'), (1.0, '#121f5c')], 0.5, stars=2.6)
        roof()
        stars, seven = thief()
        village()
        moonlight(shot['moon'], stars, seven)
        stage.camera(shot['at'], shot['target'], shot['lens'], focus=(0.1, -0.4, 1.0), fstop=1.6)
        wide, tall = shot['size']
        stage.quality(round(wide * float(part)), round(tall * float(part)), int(samples), exposure=float(exposure))
        stage.finish(fog='#4a5cae', fog_start=22, fog_depth=70, fog_amount=0.55, glare=0.4)
        stage.render(f'{out}/mice_art_{name}.png')
