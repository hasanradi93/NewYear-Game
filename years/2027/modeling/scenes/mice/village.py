"""The village of Who Hid the New Year?, seen all around by one round camera.

    bash tools/modeling/render.sh 2027/mice/village layer=all size=0.5 samples=16              a quick look at everything
    bash tools/modeling/render.sh 2027/mice/village layer=village+mid+far+near                 the final pictures
    bash tools/modeling/render.sh 2027/mice/village layer=marks                                only the places for the game

Layers from back to front: far (mountains), mid (the next hill), village (in two halves), near (the bank in front of us).
"""
import random

import bpy
from mathutils import Vector

from kit import materials as m
from kit import shapes as s
from kit import stage
from models.mice import buildings as mice_buildings, hills as mice_hills, land as mice_land, marks as mice_marks, yard as mice_yard
from models.village import buildings, nature, props
from models.mice.land import spot
from models.mice.marks import WORLD, mark

PLACES_FILE = 'years/2027/games/find-missing-year/assets/village.json'
PLACES = {'swan': (-0.905, 9.35), 'station': (-1.150, 8.45), 'cane': (-0.512, 8.35), 'mailbox': (-0.140, 8.3), 'lamp': (0.520, 8.25), 'gifts': (0.315, 8.15), 'signpost': (0.695, 8.2), 'snowman': (0.752, 9.55), 'sled': (1.155, 8.0),
          'pond': (-0.97, 9.6), 'pond_left': (-1.17, 9.4), 'pond_right': (-0.80, 9.7), 'pond_near': (-0.97, 8.1), 'pond_far': (-0.97, 11.0)}
"""Spots on the snow and on the ice where the game puts its own pictures: angle and distance."""
HOUSES = {
    # name: angle, distance, turn, scale, options for buildings.house
    'hut': (-1.215, 12.9, 0.35, 1.2, dict(size=(1.5, 1.3, 1.0), wall='wood', roof='teal', door='berry', chimney=-1, upstairs=False)),
    'mint': (-0.715, 12.2, 0.32, 1.3, dict(wall='mint', roof='berry', door='mustard')),
    'sky': (-0.14, 11.9, 0.24, 1.3, dict(wall='sky', roof='berry_dark', door='cream', chimney=-1, upstairs=False)),
    'mustard': (0.42, 9.7, -0.24, 1.28, dict(wall='mustard', roof='teal', door='berry', chimney=0, upstairs=False)),
    'rose': (0.665, 12.0, -0.34, 1.25, dict(wall='rose', roof='pine_dark', door='cream', lit=False)),
    'cabin': (0.875, 10.3, 0.28, 1.22, dict(size=(1.9, 1.6, 1.15), wall='#a9744a', roof='berry_dark', door='teal', snow_depth=0.16)),
    'corner': (1.265, 12.9, -0.32, 1.2, dict(wall='cream', roof='plum', door='pine', lit=False)),
}
PINES = ((-1.42, 9.0, 3.2), (-1.33, 11.2, 2.8), (-1.085, 13.8, 2.5), (-1.0, 14.6, 2.1), (-0.885, 13.6, 2.8), (-0.825, 14.4, 2.3), (-0.565, 12.4, 3.1), (-0.51, 13.8, 2.6), (-0.245, 13.6, 3.2), (-0.03, 13.6, 2.7), (0.16, 13.0, 3.2),
         (0.275, 12.6, 2.6), (0.335, 13.8, 3.2), (0.54, 12.9, 3.1), (0.775, 13.6, 3.1), (0.81, 14.6, 2.5), (1.165, 12.0, 2.9), (1.115, 13.6, 2.7), (1.34, 10.6, 3.1), (1.45, 9.2, 3.3), (1.20, 14.0, 3.1))


def warm(angle, distance, lift, energy, size=0.25):
    stage.lamp(spot(angle, distance, lift), '#ff9d4a', energy, size)


def remove_window(house, x, z):
    """Take out the small window of a house, because a large one comes to the same place."""
    for part in list(house.children):
        if part.name.split('.')[0] in ('pane', 'frame', 'sill', 'sill_snow'):
            middle = part.location + sum((Vector(corner) for corner in part.bound_box), Vector()) / 8
            if abs(middle.x - x) < 0.32 and abs(middle.z - z) < 0.36 and middle.y < 0:
                bpy.data.objects.remove(part)


def homes():
    for name, (angle, distance, turn, scale, options) in HOUSES.items():
        house = buildings.house(name, spot(angle, distance, -0.06), -angle + turn, scale, wreathed=False, **options)
        w, d, h = options.get('size', (1.7, 1.5, 1.15))
        side = options.get('chimney', 1)
        mark(name, house, {'chimney': (side * w * 0.27, d * 0.16, 0.12 + h + w * 0.56 * 0.72 + 0.42), 'gable': (0, -d / 2 - 0.1, 0.12 + h + w * 0.16), 'ridge': (0, -d / 2 - 0.12, 0.12 + h + w * 0.56 + 0.1),
                           'eave': (-w / 2 - 0.2, -d / 2 + 0.2, 0.12 + h - 0.05), 'roof': (w * 0.22, -d * 0.2, 0.12 + h + w * 0.34), 'door': (-w * 0.2, -d / 2 - 0.1, 0.12)})
        warm(angle, distance - 1.75, 0.75, 24 if options.get('lit', True) else 7)
        if name in ('mint', 'sky', 'mustard', 'rose', 'cabin'):
            remove_window(house, w * 0.23, 0.12 + h * 0.5)
            glass = buildings.window(w * 0.235, -d / 2 - 0.045, 0.12 + h * 0.52, 0.56, 0.56, options.get('lit', True), 'cream' if options['wall'] != 'cream' else 'wood')
            glass[0].name = 'bigpane'
            s.group(f'{name}.big', [part for part in glass if part], house.location, -angle + turn, scale)
    tower, points = mice_buildings.clock_tower(spot(0.055, 9.7, -0.04), -0.055)
    mark('tower', tower, points)
    shop, points = mice_buildings.bakery(spot(-0.42, 9.5, -0.05), 0.42 + 0.16, 1.06)
    mark('', shop, points)
    for angle, distance, lift, energy in ((0.055, 7.9, 0.5, 34), (-0.08, 8.3, 2.6, 15), (0.19, 8.3, 2.6, 15), (-0.37, 7.9, 0.8, 24), (-0.49, 8.0, 0.7, 11)):
        warm(angle, distance, lift, energy, 0.35)


def garlands():
    """Strings of lights from roof to roof."""
    left, right = WORLD['tower_board_left'] + Vector((0.1, 0, 0.36)), WORLD['tower_board_right'] + Vector((-0.1, 0, 0.36))
    for start, end, sag, count in ((WORLD['bakery_ridge'], left, 0.30, 12), (right, WORLD['mustard_ridge'], 0.30, 11), (WORLD['hut_ridge'], WORLD['mint_ridge'], 0.5, 19), (WORLD['rose_ridge'], WORLD['cabin_ridge'], 0.5, 13)):
        buildings.fairy_lights(tuple(start), tuple(end), sag, count, 0.045)


def yard():
    """The party tree and everything between the houses."""
    tree = nature.decorated_tree('party_tree', spot(0.25, 8.85, -0.05), 2.65)
    mark('tree', tree, {'foot': (0, 0, 0), 'star': (0, 0, 2.70), 'middle': (0, -0.6, 1.2)})
    for i, (angle, distance, tall) in enumerate(PINES):
        nature.pine(at=spot(angle, distance, -0.06), height=tall, seed=31 + i * 7)
    mark('wall', mice_yard.garden_wall(spot(-0.618, 8.9, -0.04), 0.618 + 0.10), {'top': (-0.72, -0.05, 1.10), 'tail': (-0.40, -0.27, 1.13)})
    mark('bench', mice_yard.bench(spot(-0.782, 8.75, -0.02), 0.782 - 0.28, 1.05), {'seat': (0, -0.1, 0.6), 'side': (0.22, -0.34, 0)})
    old, points = mice_yard.old_tree(spot(1.105, 9.2, -0.05), -1.105)
    mark('oak', old, points)
    mice_yard.well(spot(0.575, 9.3, -0.03), -0.575 + 0.25, 1.05)
    props.fence(spot(-0.865, 12.7), spot(-0.80, 11.4), 5, 0.5)
    props.fence(spot(1.18, 10.4), spot(1.32, 9.7), 6, 0.5)
    for i, (angle, distance) in enumerate(((-1.065, 12.5), (-0.265, 11.0), (1.255, 9.9))):
        mark(f'lamp{i}', props.street_lamp(spot(angle, distance), 1.6, 30), {'light': (0, 0, 1.72)})
    for angle, distance in ((-1.245, 7.9), (-1.05, 7.1), (-0.83, 7.35), (-0.665, 7.75), (-0.335, 7.7), (-0.03, 7.65), (0.135, 7.7), (0.415, 7.75), (0.60, 7.8), (0.845, 7.75), (1.01, 7.65), (1.25, 7.7)):
        mice_yard.candle_jar(spot(angle, distance), 1.1)
        warm(angle, distance - 0.12, 0.26, 2.6, 0.08)
    rng = random.Random(5)
    for _ in range(46):
        place = spot(rng.uniform(-1.4, 1.4), rng.uniform(7.4, 12.5), -0.06)
        if mice_land.on_pond(*place[:2]) > 1.35:
            s.ball('lump', rng.uniform(0.10, 0.30), place, m.snow(), (1.3, 1.1, 0.55), detail=20)


def light(moon=1.35, fill=330):
    """Blue night, the moon at the side and a little warmth around the player."""
    stage.gradient_sky([(0.0, '#ffab7c'), (0.05, '#c9798f'), (0.12, '#5a58a8'), (0.24, '#2c4391'), (0.5, '#1a3078'), (1.0, '#16307c')], 0.72)
    stage.sun((-0.55, 0.60, -0.70), '#86a8ff', moon)
    stage.panel((0, -3.5, 7.5), (0, 6, 0.6), 7, '#ffc9a3', fill)


def tone_lights():
    """Windows in warm amber instead of white, bulbs in their own colours, no lamps mirrored in the ice."""
    for material in bpy.data.materials:
        if material.name.startswith('glow_'):
            _, colour, strength = material.name.split('_')
            shader = material.node_tree.nodes['Principled BSDF']
            if colour == '#ffb45c' and float(strength) == 5.0:
                shader.inputs['Emission Color'].default_value = m.rgb('#ffa23a')
                shader.inputs['Emission Strength'].default_value = 1.7
            elif float(strength) == 9:
                shader.inputs['Emission Strength'].default_value = 4.5
    for obj in bpy.context.scene.objects:
        if obj.type == 'LIGHT' and obj.data.type == 'POINT':
            obj.visible_glossy = False


def village():
    mice_land.ground()
    mice_land.ice()
    homes()
    garlands()
    yard()
    mice_marks.save(PLACES_FILE, PLACES)
    tone_lights()


BUILD = {'village': (village,), 'marks': (village,), 'mid': (mice_hills.next_hill,), 'far': (mice_hills.mountains,), 'near': (mice_hills.near_bank,),
         'all': (village, mice_hills.next_hill, mice_hills.mountains, mice_hills.near_bank)}
VIEWS = {'marks': (), 'village': (('left', mice_land.LEFT, 0.0, 1800), ('right', 0.0, mice_land.RIGHT, 1800)), 'near': (('near', mice_land.LEFT * 1.4, mice_land.RIGHT * 1.4, 2048),)}
"""Name, angles and width of each picture. Everything else is one picture of the whole round."""
AIR = {'mid': (15, 30, 0.62), 'far': (38, 62, 0.5), 'all': (14, 60, 0.7)}


def run(out, layer='all', size='1', samples='34', exposure='0.35'):
    for name in layer.split('+'):
        stage.reset()
        light()
        for build in BUILD[name]:
            build()
        for picture, left, right, width in VIEWS.get(name, ((name, mice_land.LEFT, mice_land.RIGHT, 2048),)):
            mice_land.camera(left, right)
            wide = round(width * float(size))
            tall = round(wide * (mice_land.TOP - mice_land.BOTTOM) / (right - left))
            stage.quality(wide, tall, int(samples), transparent=name != 'all', exposure=float(exposure))
            if name in AIR:
                mice_hills.haze('#6f7fd0', *AIR[name], brightness=0.5)
            stage.render(f'{out}/mice_{picture}.png')
