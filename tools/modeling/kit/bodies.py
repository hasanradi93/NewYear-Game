"""Whole bodies: turned like a pot, or melted together from several shapes."""
import math

import bmesh
import bpy

from kit import shapes as s


def lathe(name, profile, material, at=(0, 0, 0), rot=(0, 0, 0), sides=40, bend=0.0, waves=None, finer=False):
    """Turn a list of (radius, height) around the upright axis. `bend` leans the top, `waves(angle)` scales the radius."""
    build = bmesh.new()
    rings = []
    for radius, height in profile:
        ring = []
        for i in range(sides):
            a = i / sides * math.tau
            r = max(radius, 0.0005) * (waves(a) if waves else 1)
            ring.append(build.verts.new((math.cos(a) * r + bend * height * abs(height), math.sin(a) * r, height)))
        rings.append(ring)
    for low, high in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            build.faces.new((low[i], low[j], high[j], high[i]))
    bmesh.ops.remove_doubles(build, verts=build.verts, dist=0.001)
    bmesh.ops.recalc_face_normals(build, faces=build.faces)
    obj = s.from_build(name, build, material, at, rot)
    if finer:
        smooth = obj.modifiers.new('smooth', 'SUBSURF')
        smooth.levels = smooth.render_levels = 1
    return obj


def melt(parts, detail=0.02, smooth=6, name='melted'):
    """Join overlapping shapes of one colour into a single soft body."""
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    build = bmesh.new()
    for part in parts:
        copy = part.evaluated_get(graph).to_mesh().copy()
        copy.transform(part.matrix_world)
        build.from_mesh(copy)
        bpy.data.meshes.remove(copy)
    material = parts[0].data.materials[0]
    for face in build.faces:
        face.material_index = 0
    obj = s.from_build(name, build, material)
    for part in parts:
        bpy.data.objects.remove(part)
    remesh = obj.modifiers.new('melt', 'REMESH')
    remesh.mode = 'VOXEL'
    remesh.voxel_size = detail
    remesh.use_smooth_shade = True
    relax = obj.modifiers.new('relax', 'SMOOTH')
    relax.factor = 0.5
    relax.iterations = smooth
    return obj
