"""The wax seal that closes every New Year letter. Also used for the site icon."""
import math

import bmesh
import bpy
from mathutils import Vector, noise

from kit import materials as m
from kit import stage
from models.village import nature

PROFILE = [(0.0, 0.10), (0.35, 0.10), (0.66, 0.10), (0.72, 0.13), (0.78, 0.21), (0.86, 0.235), (0.94, 0.2), (1.0, 0.11), (1.015, 0.03), (0.98, 0.0)]


def _wax(material):
    mesh = bpy.data.meshes.new('wax')
    build = bmesh.new()
    sides = 96
    rings = []
    for radius, height in PROFILE[1:]:
        ring = []
        for i in range(sides):
            a = i / sides * math.tau
            wobble = noise.noise(Vector((math.cos(a) * 1.5, math.sin(a) * 1.5, 7.3)))
            edge = max(0.0, (radius - 0.72) / 0.28)
            r = radius * (1 + 0.16 * wobble * edge)
            ring.append(build.verts.new((math.cos(a) * r, math.sin(a) * r, height + 0.05 * wobble * edge)))
        rings.append(ring)
    centre = build.verts.new((0, 0, PROFILE[0][1]))
    for i in range(sides):
        build.faces.new((centre, rings[0][i], rings[0][(i + 1) % sides]))
        for low, high in zip(rings, rings[1:]):
            build.faces.new((low[i], high[i], high[(i + 1) % sides], low[(i + 1) % sides]))
    bmesh.ops.recalc_face_normals(build, faces=build.faces)
    build.to_mesh(mesh)
    build.free()
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    mesh.materials.append(material)
    obj = bpy.data.objects.new('wax', mesh)
    bpy.context.scene.collection.objects.link(obj)


def run(out, size='528', samples='96', name='seal'):
    stage.reset()
    stage.gradient_sky([(0.0, '#5a4a55'), (0.5, '#c9b9b5'), (1.0, '#ffffff')], 0.55)
    wax = m.clay('berry', 0.3, 0.04)
    wax.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 0.5
    _wax(wax)
    nature.star((0, 0, 0.1), 0.5, wax, depth=0.3, rot=(0, 0, 0))
    for i in range(20):
        a = (i + 0.5) / 20 * math.tau
        from kit import shapes
        shapes.ball('dot', 0.026, (math.cos(a) * 0.62, math.sin(a) * 0.62, 0.105), wax, detail=12)
    stage.panel((-2.4, 2.6, 3.4), (0, 0, 0), 1.6, '#fff1df', 190)
    stage.panel((3, -2, 2.2), (0, 0, 0), 2.4, '#ffd6c4', 34)
    stage.camera((0, -0.5, 6), (0, 0, 0.05), ortho=2.28)
    stage.quality(int(size), int(size), int(samples), transparent=True, look='AgX - Punchy', exposure=0.5)
    stage.render(f'{out}/{name}.png')
