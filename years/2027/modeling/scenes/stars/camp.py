"""The land below the sky in The Song of the Stars. Everything is rendered three times with a clear sky:
in moonlight, with fire light and with northern lights. The game mixes the three, so the snow really flickers."""
import math
import random

import bpy

from kit import materials as m
from kit import snow, stage
from kit.materials import rgb
from models.village import buildings, nature
from models.stars import camp
from models.stars import friends as people

FIRE = (0.62, 0.95)
SEAT = 0.335
STEPS = [(-0.45 + 0.5 * math.sin(i * 0.5) * (i / 11) + (0.07 if i % 2 else -0.07), -0.62 - i * 0.27) for i in range(16)]

VIEWS = {
    'portrait': dict(size=(1000, 940), at=(0.02, -8.6, 1.72), target=(0.02, 0, 0.86), lens=70, spread=2.1, peaks=0.7,
                     trees=((-2.55, 1.2, 2.75), (-2.0, 2.4, 1.85), (-3.6, 0.6, 3.0), (-3.0, 3.0, 2.2), (2.62, 1.6, 2.6), (2.05, 3.0, 1.6), (3.7, 0.9, 3.0), (3.2, 3.4, 2.1))),
    'landscape': dict(size=(1800, 500), at=(3.1, -14.5, 2.35), target=(3.1, 0, 1.06), lens=41, spread=4.2, peaks=0.2,
                      trees=((-2.6, 1.3, 2.25), (-3.4, 0.5, 2.55), (-2.95, 2.8, 1.8), (-4.5, 1.6, 2.4), (8.95, 0.6, 2.5), (8.1, 1.9, 2.0), (7.3, 2.9, 1.45),
                             (9.9, 1.7, 2.45), (10.8, 0.4, 2.6), (-5.6, 0.9, 2.6), (6.5, 1.5, 1.05))),
    # The postcard. The middle 1200 pixels make art.webp, the whole width makes the preview picture.
    'art': dict(size=(1500, 900), at=(0.2, -11.5, 1.6), target=(0.2, 0, 1.15), lens=64, spread=3.1, peaks=0.7,
                trees=((-2.75, 1.2, 2.9), (-3.7, 0.4, 3.3), (-3.1, 2.8, 2.2), (3.0, 1.6, 2.8), (3.9, 0.7, 3.3), (2.5, 3.1, 1.8), (4.4, 2.6, 2.6), (-4.6, 2.0, 2.7))),
}


def land(x, y, spread):
    """A soft round hill. It drops behind the fire, and small footprints lead to the log."""
    height = snow.height_field(x, y, 5.2, 0.42, 0.12) + 0.05 * max(0.0, abs(x - spread + 2.1) - spread) ** 1.5
    if y > 1.6:
        height -= 0.15 * (y - 1.6) ** 1.8
    if y < -1.5:
        height -= 0.02 * (-1.5 - y) ** 1.7
    height *= 1 - 0.85 * math.exp(-((x / 1.9) ** 2 + ((y - 0.4) / 1.1) ** 2) * 1.2)
    for px, py in STEPS:
        d = ((x - px) / 0.052) ** 2 + ((y - py) / 0.105) ** 2
        if d < 8:
            height += -0.075 * math.exp(-d * 0.9) + 0.022 * math.exp(-((d - 2.8) ** 2))
    return height


PEAKS = ((-46, 98, 24, 9.4), (-27, 104, 20, 8.0), (-10, 100, 17, 6.0), (7, 106, 21, 8.0), (25, 100, 22, 9.2), (45, 104, 23, 7.9), (64, 98, 24, 9.8), (-68, 100, 25, 8.6), (84, 104, 25, 8.8))


def valley(x, y, peaks=1.0):
    """A flat snowy valley with a range of soft round mountains at its end."""
    height = -6.6 + 1.1 * snow.height_field(x, y, 9.1, 0.06, 1)
    for px, py, reach, tall in PEAKS:
        slope = max(0.0, 1 - math.hypot(x - px, (y - py) * 1.2) / reach)
        height = max(height, -6.8 + tall * peaks * (1 - (1 - slope) ** 1.7) * (1 + 0.32 * snow.height_field(x, y, px, 0.11, 1)))
    return height


def far_away(centre, peaks):
    """A valley with a sleeping village and low mountains in the haze."""
    snow.ground('valley', (190, 100), 230, lambda x, y: valley(x, y, peaks), m.snow('#c3d0f4'), at=(0, 66, 0))
    rng = random.Random(4)
    walls, roofs = ('cream', 'coral', 'mint', 'mustard', 'sky', 'rose'), ('berry', 'plum', 'berry_dark', 'teal')
    homes = []
    for i in range(17):
        x, y = centre + (i - 8) * 2.7 + rng.uniform(-0.9, 0.9), rng.choice((36, 41, 46)) + rng.uniform(-1.5, 1.5)
        homes.append((x, y))
        z = valley(x, y) - 0.1
        buildings.house(at=(x, y, z), rot=rng.uniform(-0.6, 0.6), scale=1.12, wall=walls[i % 6], roof=roofs[i % 4], lights=False, wreathed=False)
        stage.lamp((x, y - 1.8, z + 0.7), '#ffa048', 46, 0.3).visible_camera = False
    for _ in range(70):
        x, y = centre + rng.uniform(-30, 30), rng.uniform(33, 56)
        if min(math.hypot(x - a, y - b) for a, b in homes) > 1.9:
            nature.pine(at=(x, y, valley(x, y) - 0.1), height=rng.uniform(1.6, 3.0), seed=rng.randint(1, 999), layers=3, colour='pine_dark')


def cast(ground):
    """Everybody and everything that can move, by name, in drawing order. The scene is the rest."""
    left, right = (-0.98, -0.02, SEAT), (-0.36, -0.02, SEAT)
    big, small = 1.06, 0.95
    trunk, skull, tail = people.dog((1.38, 0.05, ground(1.38, 0.05)), scale=0.98)
    return {
        'dog': trunk,
        'tail': tail,
        'dog_head': skull,
        'arm': people.pointing_arm((right[0] + 0.215 * small, right[1], right[2] + 0.42 * small), 'mustard', 'berry', small),
        'tall_body': people.body(left, 'berry', 'cream', 'mustard', 'cream', scale=big, tail=-1),
        'small_body': people.body(right, 'mustard', 'teal', 'cream', 'berry', right=False, scale=small),
        'tall_head': people.head((left[0], left[1], left[2] + 0.53 * big), 'plum', 'cream', '#6e4429', scale=big, look=(15, -10)),
        'small_head': people.head((right[0], right[1], right[2] + 0.53 * small), 'berry', 'cream', '#8a4a26', ribbon='teal', scale=small, look=(17, 8)),
    }


def moon(centre):
    """Moonlight from the left, and a soft blue fill from behind the camera so nothing sinks into black."""
    stage.gradient_sky([(0.0, '#6f82d6'), (0.12, '#4459b4'), (0.5, '#25368a'), (1.0, '#1a286a')], 0.6)
    return [stage.sun((0.62, 0.5, -0.5), '#a9beff', 0.95, 10), stage.panel((centre - 2, -11, 3.4), (centre, 1, 0.3), 9, '#8fa4ff', 170)]


def fire(ground):
    x, y = FIRE
    z = ground(x, y)
    return [stage.lamp((x, y, z + 0.5), '#ff9a4c', 135, 0.14), stage.lamp((x, y - 0.12, z + 1.0), '#ffb06c', 50, 0.3)]


def northern_lights():
    return [stage.panel((-3, 13, 12), (0, 0, 0), 14, '#3dffa8', 2600), stage.panel((9, 6, 13), (0, 0, 0), 9, '#8f7bff', 900), stage.panel((-6, -6, 13), (0, 0, 0), 12, '#30d8c4', 560)]


def haze(colour='#6a7fd4', start=20, depth=100, amount=0.7):
    """Blue air between us and the mountains. Keeps the sky transparent."""
    scene = bpy.context.scene
    scene.use_nodes = True
    scene.view_layers[0].use_pass_mist = True
    scene.world.mist_settings.start = start
    scene.world.mist_settings.depth = depth
    tree = scene.node_tree
    tree.nodes.clear()
    layers, output = tree.nodes.new('CompositorNodeRLayers'), tree.nodes.new('CompositorNodeComposite')
    part, tint, mix = tree.nodes.new('CompositorNodeMath'), tree.nodes.new('CompositorNodeMixRGB'), tree.nodes.new('CompositorNodeMixRGB')
    part.operation = 'MULTIPLY'
    part.inputs[1].default_value = amount
    tint.blend_type = 'MULTIPLY'
    tint.inputs[2].default_value = [value * 0.42 for value in rgb(colour)[:3]] + [1]
    link = tree.links.new
    link(layers.outputs['Mist'], part.inputs[0])
    link(layers.outputs['Alpha'], tint.inputs[1])
    tint.inputs[0].default_value = 1
    link(part.outputs[0], mix.inputs[0])
    link(layers.outputs['Image'], mix.inputs[1])
    link(tint.outputs[0], mix.inputs[2])
    alpha = tree.nodes.new('CompositorNodeSetAlpha')
    alpha.mode = 'REPLACE_ALPHA'
    link(mix.outputs[0], alpha.inputs[0])
    link(layers.outputs['Alpha'], alpha.inputs[1])
    link(alpha.outputs[0], output.inputs['Image'])


def build(view):
    """Returns the moving parts and the three groups of lamps."""
    setup = VIEWS[view]

    def ground(x, y):
        return land(x, y, setup['spread'])
    stage.reset()
    far_away(setup['at'][0], setup['peaks'])
    wide = 9.5 + setup['spread'] * 3
    snow.ground('hill', (wide, 12.5), 340, ground, at=(setup['at'][0] * 0.9, -1.4, 0))
    for i, (x, y, h) in enumerate(setup['trees']):
        nature.pine(at=(x, y, ground(x, y) - 0.06), height=h, seed=21 + i * 7)
    x, y = FIRE
    camp.log_seat((-0.66, -0.02, ground(-0.66, 0) - 0.02), 1.72)
    camp.fire_place((x, y, ground(x, y)))
    camp.guitar((-1.72, 0.1, ground(-1.72, 0.1) - 0.03), 0.86, (-0.2, -0.14, 0.3))
    parts = cast(ground)
    lights = {'moon': moon(setup['at'][0]), 'fire': fire(ground), 'aurora': northern_lights()}
    for lamp in lights['fire']:
        lamp.visible_camera = False
    stage.camera(setup['at'], setup['target'], setup['lens'])
    haze()
    return parts, lights


def switch(lights, wanted):
    for key, lamps in lights.items():
        for lamp in lamps:
            lamp.hide_render = key != 'moon' and key not in wanted


def run(out, view='portrait', width='500', samples='32', exposure='0.35', looks='moon,fire,aurora,fire+aurora'):
    """Quick looks at the whole scene with everybody in it: one picture for each light."""
    _, lights = build(view)
    full, tall = VIEWS[view]['size']
    stage.quality(int(width), round(int(width) * tall / full), int(samples), transparent=True, exposure=float(exposure))
    for name in looks.split(','):
        switch(lights, name)
        stage.render(f'{out}/stars_{view}_{name}.png')
        print('DONE', name)
