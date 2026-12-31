"""Key art of Wake the Snowman: wide awake in the morning sun, still half in the snow, with all his friends.

    bash tools/modeling/render.sh snowman_art width=1080 height=810 samples=160
    bash tools/modeling/render.sh snowman_art width=1200 height=630 samples=160 name=snowman_wide
"""
import math
import random

import bpy

from kit import materials as m
from kit import shapes as s
from kit import snow, stage
from models import snowman_animals as animals
from models import snowman_character as him
from models import snowman_forms as f
from models import snowman_pals as pals
from scenes import snowman_morning as village

AT = (0.25, -4.7)
SUN = (0.80, 0.34, -0.50)


def _bell(x, y, at, wide, deep):
    return math.exp(-((x - at[0]) / wide) ** 2 - ((y - at[1]) / deep) ** 2)


def land(x, y):
    """The land of the village without the bank in front of the camera."""
    return village.land(x, y) - 0.05 * max(0.0, -y - 3.0) ** 1.8


def bank(x, y):
    """The snow in front: a high drift around the snowman, and nests for his friends."""
    drift = 0.92 * _bell(x, y, (AT[0], AT[1] - 0.10), 1.7, 1.0) + 0.88 * _bell(x, y, (-1.75, -5.75), 1.15, 0.85) + 0.86 * _bell(x, y, (2.05, -5.75), 1.15, 0.85)
    fade = 1 / (1 + math.exp((y + 2.4) * 3.0))
    return land(x, y) - 0.02 + (min(drift, 1.02) + 0.03) * fade + snow.height_field(x, y, 1.6, 0.075, 0.10) * fade


def _settle(parts, x, y, turn=0.0, size=1.0, sink=0.0, lean=(0, 0)):
    handle = s.group('friend', parts, (x, y, bank(x, y) - sink), turn)
    handle.scale = (size, size, size)
    handle.rotation_euler = (lean[0], lean[1], turn)
    return handle


def _snow_on(x, y, z, sizes, seed=1):
    """Little heaps that stayed on hat and shoulders."""
    return [f.packed('heap', r, (x + dx, y, z + dz), (1.35, 1.1, 0.62), seed + i, 0.08, m.snow('#ffffff'), 40) for i, (dx, dz, r) in enumerate(sizes)]


def _friends(wide):
    _settle(animals.hedgehog('yawn'), -1.62, -6.0, 0.36, 0.80, 0.06, (0.10, 0))
    cup = animals.teacup()
    inside = s.group('mouse', animals.mouse(), (0, 0, 0.46))
    _settle(cup + [inside], 1.92, -6.05, -0.30, 0.74, 0.05, (0.08, 0.05))
    if not wide:
        return
    # Only the wide picture has room for these two.
    _settle(animals.frog('sit'), 3.46, -5.3, -0.42, 0.92, 0.06)
    _settle([*pals.mole('look'), *pals.molehill()], -3.24, -5.3, 0.36, 0.92, 0.04)


def _flowers():
    """The first crocuses push through the snow."""
    rng = random.Random(5)
    for x, y, colour in ((-0.62, -6.35, '#a98be8'), (-0.44, -6.22, '#c3a6f4'), (-0.36, -6.42, '#a98be8'), (-0.74, -6.18, '#fff6e4')):
        z = bank(x, y)
        stem = m.clay('#7fa04a', 0.7, 0)
        lean = rng.uniform(-0.06, 0.06)
        s.tube('stem', [(x, y, z - 0.05), (x + lean, y, z + 0.15)], 0.016, stem)
        for i in range(6):
            a = i / 6 * math.tau
            tip = (x + lean + math.cos(a) * 0.052, y + math.sin(a) * 0.052, z + 0.235)
            s.ball('petal', 0.085, tip, m.clay(colour, 0.6, 0), (0.45, 0.45, 1.1), (math.sin(a) * -0.35, math.cos(a) * 0.35, 0), detail=16)
        s.ball('heart', 0.035, (x + lean, y, z + 0.27), m.clay('#ffb52e', 0.5, 0), (1, 1, 1.6), detail=12)
        for side in (-1, 1):
            s.ball('blade', 0.13, (x + side * 0.055, y + 0.02, z + 0.06), stem, (0.16, 0.10, 1.0), (0, side * 0.42, 0), detail=12)


def _air():
    """Powder and crumbs in the low sun."""
    rng = random.Random(12)
    for i in range(46):
        a, far = rng.uniform(0.1, math.pi - 0.1), rng.uniform(1.6, 3.1)
        spot = (AT[0] + math.cos(a) * far * 1.15, AT[1] + rng.uniform(-0.9, 0.9), 1.4 + math.sin(a) * far * 0.85)
        flake = f.packed('flake', rng.uniform(0.012, 0.045) * (1.4 if i % 9 == 0 else 1), spot, (1, 1, 0.9), i, 0.2, m.snow('#ffffff'), 12)
        flake.visible_shadow = False
    for _ in range(60):
        spot = (rng.uniform(-4.2, 4.2), rng.uniform(-6.6, -2.5), rng.uniform(1.0, 4.4))
        s.ball('spark', rng.uniform(0.006, 0.013), spot, m.glow('#fff0c8', 9), detail=8)


def build(wide):
    village.build()
    for light in [o for o in bpy.data.objects if o.type == 'LIGHT' and o.data.type == 'SUN']:
        bpy.data.objects.remove(light)
    bpy.data.objects.remove(bpy.data.objects['land'])
    snow.ground('land', (52, 38), 200, land, at=(0, 8, 0))
    stage.sun(SUN, '#ffd79a', 5.0, 2.2)
    stage.panel((4.5, -1.2, 4.4), (0.4, -4.6, 2.2), 2.6, '#ffc890', 170)
    snow.ground('bank', (13, 7.4), 330, bank, at=(0, -5.6, 0))
    x, y = AT
    z = land(x, y) - 0.28
    him.whole((x, y, z), -0.06, 0.10, left=0.64, right=1.12)
    _snow_on(x + 0.36, y - 0.15, z + 4.10, ((-0.16, 0.05, 0.20), (0.10, 0.07, 0.24), (0.32, 0.02, 0.15)), 3)
    robin = pals.bird('sit', pals.ROBIN, 0.55)
    robin.location = (x - 1.74, y - 0.26, z + 2.16)
    robin.scale = (0.86, 0.86, 0.86)
    _friends(wide)
    _flowers()
    _air()


def run(out, width='1080', height='810', samples='160', name='snowman_art', exposure='-0.16', lens=''):
    shape = int(width) / int(height)
    build(shape > 1.6)
    # The same height of the picture for every shape, so the snowman never loses his hat.
    millimetres = float(lens) if lens else 46.0 * (4 / 3) / shape
    stage.camera((0.0, -12.6, 2.45), (0.12, -4.7, 2.28), millimetres, focus=(AT[0], AT[1] - 0.9, 2.6), fstop=0.75)
    stage.quality(int(width), int(height), int(samples))
    view = bpy.context.scene.view_settings
    view.view_transform, view.look, view.exposure = 'Standard', 'None', float(exposure)
    stage.finish(fog='#ffe4c4', fog_start=16, fog_depth=95, fog_amount=0.24, glare=0.32)
    stage.render(f'{out}/{name}.png')
