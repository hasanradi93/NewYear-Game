"""Remembers where things of the village end up in the round picture, so that the game can find them again."""
import json

import bpy
from mathutils import Vector

from models.mice import land as mice_land

MARKS, WORLD = {}, {}


def mark(prefix, handle, points):
    """Named points of an object, in the world and in the picture."""
    bpy.context.view_layer.update()
    for key, point in points.items():
        name = f'{prefix}_{key}' if prefix else key
        WORLD[name] = handle.matrix_world @ Vector(point)
        MARKS[name] = mice_land.project(WORLD[name])


def _corners(obj):
    """The four corners of a window pane, clockwise from the top left."""
    box = [Vector(corner) for corner in obj.bound_box]
    thin = min(range(3), key=lambda axis: obj.dimensions[axis])
    wide = 1 - thin
    low, high = [min(p[i] for p in box) for i in range(3)], [max(p[i] for p in box) for i in range(3)]
    corners = []
    for across, up in ((0, 1), (1, 1), (1, 0), (0, 0)):
        point = [0.0, 0.0, (low, high)[up][2]]
        point[wide] = (low, high)[across][wide]
        corners.append(mice_land.project(obj.matrix_world @ Vector(point))[:2])
    return corners


def save(path, places):
    """Write named places, party lights and windows: lights blink, and at midnight every window shines."""
    MARKS.update({name: mice_land.project(mice_land.spot(*place)) for name, place in places.items()})
    colours, bulbs, panes = [], [], []
    for obj in bpy.context.scene.objects:
        name, home = obj.name.split('.')[0], obj.parent.name.split('.')[0] if obj.parent else ''
        if name in ('bulb', 'bauble') and obj.data.materials[0].name.startswith('glow'):
            x, y = mice_land.project(obj.matrix_world.translation)[:2]
            code = obj.data.materials[0].name.split('_')[1]
            colour = ', '.join(str(int(code[i:i + 2], 16)) for i in (1, 3, 5))
            if colour not in colours:
                colours.append(colour)
            if -5 < x < mice_land.WIDTH + 5:
                bulbs.append([round(x), round(y), colours.index(colour)])
        elif name in ('pane', 'bigpane'):
            corners = _corners(obj)
            across = [corner[0] for corner in corners]
            if max(across) > 0 and min(across) < mice_land.WIDTH and max(across) - min(across) > 3:
                panes.append({'home': home, 'large': name == 'bigpane', 'lit': 'glow' in obj.data.materials[0].name, 'corners': [round(value) for corner in corners for value in corner]})
    marks = {name: [round(x), round(y), round(size, 1)] for name, (x, y, size) in MARKS.items()}
    with open(path, 'w', encoding='utf-8', newline='\n') as file:
        json.dump({'marks': marks, 'colours': colours, 'bulbs': bulbs, 'panes': panes}, file, separators=(',', ':'))
        file.write('\n')
