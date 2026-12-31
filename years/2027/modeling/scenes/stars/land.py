"""Pictures of the land for the game The Song of the Stars, made from scenes/stars/camp.py.

    bash tools/modeling/render.sh 2027/stars/land view=portrait,landscape
    bash tools/modeling/render.sh 2027/stars/land view=portrait parts=dog,tail

The second line renders some parts again. The pictures of all other parts must still be in the folder.
Every part is rendered alone from the same camera, once for each light. The fire and aurora pictures
hold only the light that is added to the moon picture, so the game can mix them freely.
"""
import json
import math
import os

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

from kit import stage
from scenes.stars.camp import FIRE, VIEWS, build, switch

LIGHTS = ('moon', 'fire', 'aurora')
MARGIN = 5


def _family(handle):
    yield handle
    for child in handle.children:
        yield from _family(child)


def _solid(objects):
    return [obj for obj in objects if obj.type in {'MESH', 'CURVE', 'FONT'}]


def _show(cast, name):
    """The camera sees one part. The scene keeps the shadows of everybody, but the parts are lit alone:
    a shadow would stay behind as a black mark when the head or the arm that throws it moves away."""
    actors = {obj.name: part for part, handle in cast.items() for obj in _family(handle)}
    for obj in _solid(bpy.context.scene.objects):
        part = actors.get(obj.name)
        blocks = name.endswith('_body') and obj.parent is not None and obj.parent.name == 'log'
        obj.visible_camera = part == name if name != 'scene' else part is None
        obj.hide_render = name != 'scene' and part not in (None, name)
        obj.is_holdout = blocks
        if blocks:
            obj.visible_camera = True


def _window(cast, name, width, height):
    """The smallest frame around a part, in pixels: left, top, right, bottom."""
    if name == 'scene':
        return 0, 0, width, height
    scene = bpy.context.scene
    graph = bpy.context.evaluated_depsgraph_get()
    spots = []
    for obj in _solid(_family(cast[name])):
        seen = obj.evaluated_get(graph)
        spots += [world_to_camera_view(scene, scene.camera, seen.matrix_world @ Vector(corner)) for corner in seen.bound_box]
    left, right = min(p.x for p in spots) * width - MARGIN, max(p.x for p in spots) * width + MARGIN
    top, bottom = (1 - max(p.y for p in spots)) * height - MARGIN, (1 - min(p.y for p in spots)) * height + MARGIN
    return max(0, math.floor(left)), max(0, math.floor(top)), min(width, math.ceil(right)), min(height, math.ceil(bottom))


def _warm_up(cast, out):
    """The sizes of the objects are only right after a first render, so make a tiny one."""
    render = bpy.context.scene.render
    render.border_min_x = render.border_min_y = 0
    render.border_max_x = render.border_max_y = 0.02
    _show(cast, 'scene')
    stage.render(f'{out}/stars_warm_up.png')
    os.remove(f'{out}/stars_warm_up.png')


def _pixel(point, width, height):
    seen = world_to_camera_view(bpy.context.scene, bpy.context.scene.camera, Vector(point))
    return [round(seen.x * width, 1), round((1 - seen.y) * height, 1)]


def _read(path):
    image = bpy.data.images.load(path)
    pixels = np.empty(len(image.pixels), dtype=np.float32)
    image.pixels.foreach_get(pixels)
    size = tuple(image.size)
    bpy.data.images.remove(image)
    return pixels.reshape(-1, 4), size


def _near_edge(alpha, reach=4):
    """Where the outline of a part is close."""
    soft = alpha < 0.999
    near = soft.copy()
    for step in range(1, reach + 1):
        near[step:] |= soft[:-step]
        near[:-step] |= soft[step:]
    soft = near.copy()
    for step in range(1, reach + 1):
        near[:, step:] |= soft[:, :-step]
        near[:, :-step] |= soft[:, step:]
    return near


def _keep_added_light(lit_path, moon_path):
    """Light is added on top of the moon picture. Along the outline its strength moves into the alpha channel,
    because black that is only half transparent would draw a dark line around everything."""
    lit, size = _read(lit_path)
    moon, _ = _read(moon_path)
    lit[:, :3] = np.clip(lit[:, :3] - moon[:, :3], 0, 1)
    lit[:, 3] = moon[:, 3]
    edge = _near_edge(moon[:, 3].reshape(size[1], size[0])).ravel()
    power = lit[edge, :3].max(axis=1)
    lit[edge, :3] /= np.maximum(power, 1e-4)[:, None]
    lit[edge, 3] *= power
    image = bpy.data.images.new('added', *size, alpha=True)
    image.pixels.foreach_set(lit.ravel())
    image.filepath_raw = lit_path
    image.file_format = 'PNG'
    image.save()
    bpy.data.images.remove(image)


def _render_view(out, view, wanted, scale, samples, exposure):
    cast, lights = build(view)
    width, height = (round(value * scale) for value in VIEWS[view]['size'])
    render = bpy.context.scene.render
    stage.quality(width, height, samples, transparent=True, exposure=exposure)
    render.use_border = render.use_crop_to_border = True
    bpy.context.view_layer.update()
    _warm_up(cast, out)
    places = {'scene': [0, 0], 'fire': _pixel((FIRE[0], FIRE[1], 0.06), width, height), 'size': [width, height]}
    anchors = {}
    for light in LIGHTS:
        switch(lights, light)
        for name in ('scene', *cast):
            left, top, right, bottom = _window(cast, name, width, height)
            pivot = [0, 0] if name == 'scene' else _pixel(cast[name].matrix_world.translation, width, height)
            places[name] = pivot
            anchors[name] = {'x': pivot[0] - left, 'y': pivot[1] - top, 'width': right - left, 'height': bottom - top}
            if wanted and name not in wanted:
                continue
            _show(cast, name)
            render.border_min_x, render.border_max_x = left / width, right / width
            render.border_min_y, render.border_max_y = 1 - bottom / height, 1 - top / height
            path = f'{out}/stars_{view}_{light}_{name}.png'
            stage.render(path)
            if light != 'moon':
                _keep_added_light(path, f'{out}/stars_{view}_moon_{name}.png')
            print('DONE', view, light, name)
        with open(f'{out}/stars_{view}_{light}_anchors.json', 'w', encoding='utf-8') as file:
            json.dump(anchors, file, indent=1)
    with open(f'{out}/stars_{view}_places.json', 'w', encoding='utf-8') as file:
        json.dump(places, file)


def run(out, view='portrait', parts='', scale='1', samples='72', exposure='0.35'):
    for name in view.split(','):
        _render_view(out, name, parts.split(',') if parts else None, float(scale), int(samples), float(exposure))
