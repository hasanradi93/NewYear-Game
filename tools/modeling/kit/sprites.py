"""Cut-out pictures for 2D games: every object alone, on a transparent background, all with the same light and scale.

    from kit import sprites
    sprites.shoot(out, 'snowman', {'head': lambda: build_head(), 'arm': lambda: build_arm()}, ppu=220)

The spot (0, 0, 0) of each object becomes its anchor, the point the game places and turns it around.
Then run: node tools/art/pack-sprites.mjs <recipe.json>
"""
import json
import math

import bpy
from mathutils import Vector

from . import stage

LIGHTS = {
    'morning': dict(sky='#a9c4ff', strength=0.9, sun=('#ffe3b8', 3.2, (0.5, 0.75, -0.72)), rim=('#ffd2a8', 90)),
    'night': dict(sky='#3f56b0', strength=0.75, sun=('#9db6ff', 1.7, (-0.5, 0.8, -0.8)), rim=('#ffb469', 160)),
    'warm': dict(sky='#7f7fd0', strength=0.7, sun=('#ffd39a', 2.6, (0.55, 0.8, -0.7)), rim=('#ff9d5c', 120)),
}


def _bounds(objects):
    graph = bpy.context.evaluated_depsgraph_get()
    points = []
    for obj in objects:
        if obj.type in {'MESH', 'CURVE', 'FONT'}:
            seen = obj.evaluated_get(graph)
            points += [seen.matrix_world @ Vector(corner) for corner in seen.bound_box]
    return points


def shoot(out, prefix, builders, ppu=200, samples=64, light='morning', pitch=8.0, yaw=0.0, margin=0.12, exposure=0.0):
    """Render each builder's result. `ppu` is pixels per Blender unit, `pitch` tilts the view down (degrees)."""
    anchors = {}
    for name, build in builders.items():
        stage.reset()
        mood = LIGHTS[light]
        build()
        bpy.context.view_layer.update()
        turn = Vector((math.sin(math.radians(yaw)) * math.cos(math.radians(pitch)),
                       -math.cos(math.radians(yaw)) * math.cos(math.radians(pitch)), math.sin(math.radians(pitch))))
        camera = stage.camera(turn * 40, (0, 0, 0), ortho=1)
        bpy.context.view_layer.update()
        inverse = camera.matrix_world.inverted()
        seen = [inverse @ point for point in _bounds(bpy.context.scene.objects)]
        left, right = min(p.x for p in seen) - margin, max(p.x for p in seen) + margin
        low, high = min(p.y for p in seen) - margin, max(p.y for p in seen) + margin
        width, height = math.ceil((right - left) * ppu), math.ceil((high - low) * ppu)
        camera.location += camera.matrix_world.to_3x3() @ Vector(((left + right) / 2, (low + high) / 2, 0))
        camera.data.ortho_scale = max(width, height) / ppu
        background = bpy.context.scene.world.node_tree.nodes['Background']
        background.inputs['Color'].default_value = stage.rgb(mood['sky'])
        background.inputs['Strength'].default_value = mood['strength']
        colour, strength, direction = mood['sun']
        stage.sun(direction, colour, strength, 12)
        rim_colour, energy = mood['rim']
        stage.panel((3.5, 4, 3), (0, 0, 0.6), 3, rim_colour, energy)
        stage.quality(width, height, samples, transparent=True, exposure=exposure)
        stage.render(f'{out}/{prefix}_{name}.png')
        anchors[name] = {'x': round(-left * ppu, 1), 'y': round(high * ppu, 1), 'width': width, 'height': height}
        print('DONE sprite', name, width, height)
    with open(f'{out}/{prefix}_anchors.json', 'w', encoding='utf-8') as file:
        json.dump(anchors, file, indent=1)
