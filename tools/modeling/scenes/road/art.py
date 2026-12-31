"""Key art of Home Before Midnight: the little red car comes home through the village.

bash tools/modeling/render.sh road/art shape=card
bash tools/modeling/render.sh road/art shape=wide
node tools/art/publish.mjs years/2027/games/winter-road-trip/assets/art.recipe.json
"""
import math
import random

import bpy

from kit import materials as m
from kit import shapes as s
from kit import snow, stage
from models.road import folk as road_folk, woods as road_woods
from models.village import buildings, nature, props
from scenes.road.preview import car, put

HEADING = math.pi - 0.42
SHOTS = {
    'card': dict(size=(1080, 810), at=(1.5, -9.0, 2.0), target=(0.1, 0, 1.66), lens=38),
    'wide': dict(size=(1200, 630), at=(1.7, -9.6, 2.0), target=(0.55, 0, 1.78), lens=30),
}


def _ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def _middle(y):
    """The road comes from behind the houses on the right and leaves to the left of the picture."""
    return 5.0 * math.sin(0.089 * y) if y > 0 else 0.445 * y + 0.012 * y * y


def land(x, y):
    off = abs(x - _middle(y))
    bank = 0.42 * _ease((off - 2.75) / 0.9)
    hills = snow.height_field(x, y, 3.1, 0.16, 0.7) * _ease((off - 3.4) / 5) + 0.05 * max(0.0, off - 9) ** 1.5
    rut = 0.075 * math.exp(-((off - 0.87) / 0.15) ** 2) * _ease((y + 1.6) / 0.6)
    return bank + hills - rut + 0.02 * snow.height_field(x, y, 8, 1.4, 1)


def _dress(parts, first, second='cream'):
    """Give the marked parts of a game model real colours."""
    for obj in parts:
        for slot, material in enumerate(obj.data.materials):
            if material and material.name.startswith('clay_#d000d0'):
                obj.data.materials[slot] = m.clay(first)
            elif material and material.name.startswith('clay_#00d0d0'):
                obj.data.materials[slot] = m.clay(second)
    return parts


def _travellers():
    """Two happy faces behind the windscreen."""
    parts = []
    for x, size, hat in ((-0.33, 0.2, 'teal'), (0.32, 0.185, 'mustard')):
        front = 0.5 + size * 0.42
        parts += [s.ball('face', size, (x, 0.47, 1.31), m.clay('#e9b48c', 0.6), (1, 0.5, 1.02), detail=20),
                  s.ball('hat', size * 1.1, (x, 0.44, 1.39), m.clay(hat), (1, 0.52, 0.78), detail=20),
                  s.ball('nose', size * 0.17, (x, front + 0.02, 1.3), m.clay('#dd9a78'), detail=10)]
        for side in (-1, 1):
            parts.append(s.ball('eye', size * 0.13, (x + side * size * 0.36, front - 0.012, 1.33), m.clay('ink', 0.3, 0), detail=10))
        smile = [(x + math.sin(a) * size * 0.4, front - 0.01, 1.285 - math.cos(a) * size * 0.32) for a in (i * 0.32 for i in range(-3, 4))]
        parts.append(s.tube('smile', smile, 0.012, m.clay('berry_dark')))
    return parts


def _hero():
    handle = car((0, 0, -0.02), HEADING, lean=-0.045, sway=-0.075, wind=1.15, dog=0.3)
    friends = put(_travellers())
    friends.parent = handle
    paint = bpy.data.materials['clay_berry_0.35'].node_tree.nodes['Principled BSDF']
    paint.inputs['Base Color'].default_value = m.rgb('#dc2038')
    paint.inputs['Coat Weight'].default_value = 0.7
    paint.inputs['Coat Roughness'].default_value = 0.12
    bpy.data.materials['glow_#ffe9b8_6'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 3.2
    for side in (-1, 1):
        spot, data = stage._light('SPOT', 'beam', (0, 0, 0), '#ffd48c', 420)
        data.spot_size, data.spot_blend, data.shadow_soft_size = 1.25, 1.0, 0.2
        spot.location = (side * 0.6, 1.75, 0.95)
        spot.rotation_euler = (math.radians(76), 0, 0)
        spot.parent = handle
    rng = random.Random(4)
    white = m.snow()
    for _ in range(140):  # snow thrown up by the wheels
        side, back = rng.choice((-1, 1)), rng.random()
        size = 0.018 + 0.085 * rng.random() ** 2.4
        clump = s.ball('spray', size, (side * (1.05 + back * 0.8 * rng.random()), -0.9 - back * 2.2, 0.1 + rng.random() ** 1.6 * (0.25 + 0.75 * back)), white, detail=10)
        clump.parent = handle


def _village():
    homes = [((-7.4, 8.2), 0.42, 3.3, 'mustard', 'berry', 'pine'), ((8.7, 5.6), -0.5, 3.3, 'mint', 'berry_dark', 'berry'), ((-4.4, 18.6), 0.25, 3.3, 'rose', 'teal', 'cream'),
             ((11.2, 12.4), -0.42, 3.4, 'cream', 'plum', 'teal'), ((-14.0, 13.5), 0.6, 3.4, 'sky', 'berry_dark', 'mustard'), ((-1.4, 29.0), 0.1, 3.3, 'coral', 'pine_dark', 'berry'),
             ((11.8, 22.0), -0.35, 3.3, 'mustard', 'berry', 'pine'), ((17.5, 9.0), -0.6, 3.4, 'coral', 'teal', 'cream')]
    for (x, y), rot, scale, wall, roof, door in homes:
        z = land(x, y) - 0.15
        buildings.house(at=(x, y, z), rot=rot, scale=scale, wall=wall, roof=roof, door=door)
        stage.lamp((x + math.sin(rot) * 4.2, y - math.cos(rot) * 4.4, z + 1.9), '#ff9d4a', 260, 0.7)
    for x, y in ((-3.5, 4.4), (5.6, 3.4), (0.5, 12.2), (8.1, 11.2)):
        lamp = props.street_lamp((x, y, land(x, y)), 1.4, 0, lit=False)
        lamp.scale = (3, 3, 3)
        stage.lamp((x, y, land(x, y) + 4.3), '#ffae5c', 230, 0.3)
    for y, high in ((3.9, 5.2), (11.5, 5.4)):
        left, right = _middle(y) - 4.4, _middle(y) + 4.4
        s.group('garland', buildings.fairy_lights((left, y, high), (right, y, high), 0.55, 17, 0.1, 12))
        for x in (left, right):
            s.cylinder('pole', 0.06, high + 0.5, (x, y, high / 2), m.clay('wood_dark'), 0.0, sides=12)
    nature.decorated_tree(at=(5.6, 8.6, land(5.6, 8.6)), height=6.4)
    stage.lamp((4.9, 6.4, 2.2), '#ffc06a', 160, 0.6)


def _friends():
    """Everybody beside the road is glad to see them."""
    man = put(_dress(road_folk.snowman_body(), 'berry'), (-3.75, 0.9, land(-3.75, 0.9) - 0.1), 0.45, 1.05)
    head = put(_dress(road_folk.snowman_head(), 'berry', 'charcoal'), (0.02, 0, 2.2), 0.1)
    head.rotation_euler = (0, -0.16, 0.1)
    head.parent = man
    for x, y, size, rot, scarf, hat, hop in ((3.55, 1.1, 0.98, -0.5, 'berry', 'mustard', 0.24), (4.5, 1.9, 0.78, -0.55, 'mustard', 'teal', 0.05), (3.35, 2.9, 0.72, -0.4, 'teal', 'berry', 0.12)):
        bird = put(_dress(road_folk.penguin(), scarf, hat), (x, y, land(x, y) + hop), rot, size)
        for side in (-1, 1):
            wing = put(road_folk.wing(), (side * 0.36, 0, 0.74))
            wing.rotation_euler = (0, side * -2.1, 0)
            wing.scale = (side, 1, 1)
            wing.parent = bird


def _woods():
    rng = random.Random(11)
    for x, y, h in ((-8.2, 3.4, 6.2), (-7.6, 9.2, 5.6), (13.4, 5.4, 6.6), (4.2, 15.5, 5.2), (15.0, 15.0, 6.4)):
        nature.pine(at=(x, y, land(x, y) - 0.1), height=h, seed=rng.randint(1, 999))
    for _ in range(34):
        side, y = rng.choice((-1, 1)), rng.uniform(19, 44)
        x = _middle(min(y, 24)) + side * rng.uniform(9, 30)
        nature.pine(at=(x, y, land(x, y) - 0.2), height=rng.uniform(4.6, 7.5), seed=rng.randint(1, 999), layers=3)
    for x, y, r, h, seed in ((-34, 88, 30, 27, 1), (-4, 100, 34, 21, 2), (27, 92, 31, 29, 5), (58, 84, 28, 21, 4)):
        nature.mountain((x, y, 0.2), r, h, seed, m.snow('#a9bdea'))
    s.ball('moon', 3.4, (-31, 160, 47), m.glow('#fff1cf', 2.4))


def _falling_snow():
    flake = s.ball('flake', 0.028, (0, 0, -30), m.glow('#e8efff', 0.75), detail=8)
    rng = random.Random(8)
    for _ in range(420):
        copy = bpy.data.objects.new('flake', flake.data)
        bpy.context.scene.collection.objects.link(copy)
        copy.location = (rng.uniform(-9, 10), rng.uniform(-9.2, 14), rng.uniform(0.6, 9))
        size = rng.uniform(0.5, 1.5)
        copy.scale = (size, size, size)


def run(out, shape='card', samples='64', part='1'):
    stage.reset()
    stage.gradient_sky([(0.0, '#ffab7c'), (0.09, '#f0958f'), (0.19, '#a070b0'), (0.33, '#4a55ac'), (0.55, '#1b3079'), (1.0, '#0c1a48')], 0.62, stars=6)
    snow.ground('land', (34, 40), 420, land, at=(1, 6, 0))
    snow.ground('far', (150, 110), 90, lambda x, y: land(x, y) - (0.35 if -16 < x < 18 and y < 26 else 0.02), at=(0, 40, 0))
    _hero()
    _village()
    _friends()
    _woods()
    _falling_snow()
    stage.sun((-0.55, 0.75, -0.75), '#86a8ff', 1.0)
    stage.panel((6, -12, 7), (0, 0, 1.6), 5, '#ffc9a3', 520)
    shot = SHOTS[shape]
    stage.camera(shot['at'], shot['target'], shot['lens'], focus=(-0.4, -1.2, 1.4), fstop=0.42)
    width, height = shot['size']
    stage.quality(int(width * float(part)), int(height * float(part)), int(samples), exposure=0.12)
    stage.finish(fog='#7d7cc0', fog_start=16, fog_depth=70, fog_amount=0.55, glare=0.45)
    stage.render(f'{out}/road_art_{shape}.png')
