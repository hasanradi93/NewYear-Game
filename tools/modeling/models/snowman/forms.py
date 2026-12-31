"""Soft handmade forms shared by the snowman, his clothes and his friends."""
import math

import bmesh
import bpy
from mathutils import Vector, noise

from kit import materials as m
from kit import shapes as s


def _object(name, mesh, at=(0, 0, 0), rot=(0, 0, 0)):
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = at
    obj.rotation_euler = rot
    return obj


def packed(name, radius, at=(0, 0, 0), squash=(1, 1, 1), seed=1.0, lumps=0.03, material=None, detail=96):
    """A ball of snow rolled by hand: almost round, with soft dents."""
    obj = s.ball(name, radius, at, material or m.snow('#f4f7ff'), squash, detail=detail)
    for vertex in obj.data.vertices:
        out = vertex.co.normalized()
        dent = noise.noise(out * 1.6 + Vector((seed, 0, 0))) + 0.45 * noise.noise(out * 4.1 + Vector((0, seed, 0)))
        vertex.co += out * dent * lumps * radius
    return obj


def lathe(name, profile, material, at=(0, 0, 0), rot=(0, 0, 0), sides=64, bend=0.0, waves=None):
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
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    mesh.materials.append(material)
    obj = _object(name, mesh, at, rot)
    smooth = obj.modifiers.new('smooth', 'SUBSURF')
    smooth.levels = smooth.render_levels = 1
    return obj


def melt(parts, detail=0.02, smooth=6, name='melted'):
    """Join overlapping shapes of one colour into a single soft body."""
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    build = bmesh.new()
    for part in parts:
        seen = part.evaluated_get(graph)
        mesh = seen.to_mesh()
        copy = mesh.copy()
        copy.transform(part.matrix_world)
        build.from_mesh(copy)
        seen.to_mesh_clear()
        bpy.data.meshes.remove(copy)
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    mesh.materials.clear()
    mesh.materials.append(parts[0].data.materials[0])
    for polygon in mesh.polygons:
        polygon.material_index = 0
    for part in parts:
        bpy.data.objects.remove(part)
    obj = _object(name, mesh)
    remesh = obj.modifiers.new('melt', 'REMESH')
    remesh.mode = 'VOXEL'
    remesh.voxel_size = detail
    remesh.use_smooth_shade = True
    relax = obj.modifiers.new('relax', 'SMOOTH')
    relax.factor = 0.5
    relax.iterations = smooth
    return obj


def knitted(name, path, width, thick, colours=('berry', 'cream'), stripe=0.2, across=None, ribs=7):
    """A knitted band along a path. `across(i)` gives the direction of its width at a point."""
    points = [Vector(p) for p in path]
    build = bmesh.new()
    rings, travelled = [], [0.0]
    around = 48
    for i, point in enumerate(points):
        before, after = points[max(i - 1, 0)], points[min(i + 1, len(points) - 1)]
        along = (after - before).normalized()
        if i:
            travelled.append(travelled[-1] + (point - points[i - 1]).length)
        side = (across(i) if across else Vector((0, 0, 1))).normalized()
        out = along.cross(side).normalized()
        side = out.cross(along).normalized()
        purl = 1 + 0.05 * math.sin(travelled[-1] * 62)
        ring = []
        for k in range(around):
            a = k / around * math.tau
            u = math.copysign(abs(math.cos(a)) ** 0.55, math.cos(a))
            v = math.copysign(abs(math.sin(a)) ** 0.75, math.sin(a))
            rib = 1 + 0.16 * math.cos(u * ribs * math.pi)
            ring.append(build.verts.new(point + side * u * width / 2 * (0.985 + 0.015 * purl) + out * v * thick / 2 * rib * purl))
        rings.append(ring)
    for i, (low, high) in enumerate(zip(rings, rings[1:])):
        for k in range(around):
            j = (k + 1) % around
            face = build.faces.new((low[k], low[j], high[j], high[k]))
            face.material_index = int(travelled[i] / stripe) % len(colours)
    build.faces.new(reversed(rings[0]))
    build.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(build, faces=build.faces)
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    for colour in colours:
        mesh.materials.append(m.clay(colour, 0.85, 0.25))
    return _object(name, mesh)


def smooth_path(points, steps=14):
    """A flowing line through the given points."""
    line = [Vector(p) for p in points]
    result = []
    for i in range(len(line) - 1):
        a, b, c, d = line[max(i - 1, 0)], line[i], line[i + 1], line[min(i + 2, len(line) - 1)]
        for k in range(steps):
            t = k / steps
            result.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return result + [line[-1]]


def bead(at, radius, squash=(1, 0.7, 1.15), rot=(0, 0, 0), shine=0.26):
    """A glossy black eye with a small light in it."""
    ink = m.clay('#0d101c', 0.12, 0)
    ink.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 0.8
    parts = [s.ball('eye', radius, at, ink, squash, rot, detail=48)]
    if shine:
        spark = (at[0] - radius * 0.34, at[1] - radius * squash[1] * 0.86, at[2] + radius * squash[2] * 0.42)
        parts.append(s.ball('shine', radius * shine, spark, m.glow('#ffffff', 2.4), (1, 0.4, 1.1), detail=16))
    return parts


def on_ball(centre, radii, x, z, out=0.0):
    """A point on the front of a round shape, `x` and `z` away from its middle."""
    inside = max(0.02, 1 - (x / radii[0]) ** 2 - (z / radii[2]) ** 2)
    return (centre[0] + x, centre[1] - radii[1] * math.sqrt(inside) - out, centre[2] + z)


def smile(centre, radii, width, z, deep, colour='#33201c', thick=0.016):
    """A mouth line that follows a round face."""
    line = [on_ball(centre, radii, t * width / 2, z - deep * (1 - t * t), thick * 0.25) for t in (i / 10 - 1 for i in range(21))]
    return s.tube('smile', line, thick, m.clay(colour, 0.4, 0))


def arc(at, width, colour='#1b2036', up=1.0, thick=0.02, depth=0.0):
    """A soft curved line: a closed eye or a smile. `up` above 0 looks like a hill, below 0 like a valley."""
    line = []
    for i in range(13):
        t = i / 12 * 2 - 1
        line.append((at[0] + t * width / 2, at[1] + depth * t * t, at[2] + (1 - t * t) * width * 0.34 * up))
    return s.tube('line', line, thick, m.clay(colour, 0.35, 0))
