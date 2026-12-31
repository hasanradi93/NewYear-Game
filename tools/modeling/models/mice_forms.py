"""Soft lines and shapes shared by the mice, the village and the hidden numbers (Who Hid the New Year?)."""
import math

import bmesh
import bpy
from mathutils import Vector

from kit import materials as m
from kit import shapes as s

NUMBERS = {
    2: [(-0.27, 0.70), (-0.22, 0.90), (0.0, 1.0), (0.23, 0.89), (0.25, 0.66), (0.08, 0.40), (-0.28, 0.04), (0.02, 0.05), (0.31, 0.04)],
    7: [(-0.31, 0.96), (0.0, 0.97), (0.29, 0.95), (0.13, 0.60), (0.0, 0.30), (-0.08, 0.0)],
}
"""The bones of a 2 and a 7, one unit tall and standing on the ground. Everything that hides a number follows them."""


def flow(points, steps=10):
    """A smooth line through the given points."""
    line = [Vector(p) for p in points]
    result = []
    for i in range(len(line) - 1):
        a, b, c, d = line[max(i - 1, 0)], line[i], line[i + 1], line[min(i + 2, len(line) - 1)]
        for k in range(steps):
            t = k / steps
            result.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return result + [line[-1]]


def oval(width, height, middle=0.0, depth=0.0, sides=56):
    """The bones of a 0."""
    return [(math.sin(a) * width / 2, depth, middle + math.cos(a) * height / 2) for a in (i / sides * math.tau for i in range(sides))]


def pipe(name, points, radii, material, sides=20, at=(0, 0, 0)):
    """A round body whose thickness changes along the way. `radii` is one number or one for each point."""
    line = [Vector(p) for p in points]
    if not isinstance(radii, (list, tuple)):
        radii = [radii] * len(line)
    build = bmesh.new()
    rings, up = [], Vector((0, 1, 0))
    for i, point in enumerate(line):
        along = (line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]).normalized()
        side = along.cross(up)
        side = side.normalized() if side.length > 1e-4 else Vector((1, 0, 0))
        out = side.cross(along).normalized()
        rings.append([build.verts.new(point + (side * math.cos(a) + out * math.sin(a)) * radii[i]) for a in (k / sides * math.tau for k in range(sides))])
    for low, high in zip(rings, rings[1:]):
        for k in range(sides):
            j = (k + 1) % sides
            build.faces.new((low[k], low[j], high[j], high[k]))
    build.faces.new(reversed(rings[0]))
    build.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(build, faces=build.faces)
    return _object(name, build, material, at)


def striped(name, points, radius, first, second, stripe=0.12, slant=0.5, sides=28):
    """A candy pipe with winding stripes."""
    obj = pipe(name, points, radius, m.clay(first, 0.3, 0), sides)
    obj.data.materials.append(m.clay(second, 0.3, 0))
    travelled = [0.0]
    for a, b in zip(points, points[1:]):
        travelled.append(travelled[-1] + (Vector(b) - Vector(a)).length)
    for polygon in obj.data.polygons:
        if len(polygon.vertices) != 4:
            continue
        ring, side = divmod(min(polygon.vertices), sides)
        polygon.material_index = int((travelled[ring] + side / sides * stripe * 2 * slant * 2) / stripe) % 2
    return obj


def lathe(name, profile, material, at=(0, 0, 0), rot=(0, 0, 0), sides=40):
    """Turn a list of (radius, height) around the upright axis."""
    build = bmesh.new()
    rings = [[build.verts.new((math.cos(a) * max(r, 0.0005), math.sin(a) * max(r, 0.0005), h)) for a in (i / sides * math.tau for i in range(sides))] for r, h in profile]
    for low, high in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i + 1) % sides
            build.faces.new((low[i], low[j], high[j], high[i]))
    bmesh.ops.remove_doubles(build, verts=build.verts, dist=0.001)
    bmesh.ops.recalc_face_normals(build, faces=build.faces)
    return _object(name, build, material, at, rot)


def _object(name, build, material, at=(0, 0, 0), rot=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    mesh.materials.append(material)
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = at
    obj.rotation_euler = rot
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
    obj = _object(name, build, material)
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


def eye(at, radius, squash=(0.95, 0.6, 1.2)):
    """A glossy black eye with a small light in it."""
    ink = m.clay('#0d101c', 0.12, 0)
    ink.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 0.8
    spark = (at[0] - radius * 0.3, at[1] - radius * squash[1] * 0.9, at[2] + radius * squash[2] * 0.42)
    return [s.ball('eye', radius, at, ink, squash, detail=36), s.ball('shine', radius * 0.32, spark, m.glow('#ffffff', 2.6), (1, 0.45, 1.1), detail=14)]


def arc(at, width, colour='#33201c', up=1.0, thick=0.02):
    """A soft curved line: a closed happy eye or a smile. `up` above 0 looks like a hill, below 0 like a valley."""
    line = [(at[0] + t * width / 2, at[1], at[2] + (1 - t * t) * width * 0.36 * up) for t in (i / 6 - 1 for i in range(13))]
    return s.tube('line', line, thick, m.clay(colour, 0.35, 0))
