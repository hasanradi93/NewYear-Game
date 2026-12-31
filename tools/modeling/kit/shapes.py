"""Soft, bevelled building blocks. Every function returns the created object."""
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

LIMITS = {'bevel': 9, 'round': 99, 'tube': 9, 'sides': 99}
"""The most detail any shape may use. Renders use everything, game models call lighten()."""


def lighten(bevel=1, round=14, tube=1, sides=14):
    """Build with far fewer points, for models that run inside a game."""
    LIMITS.update(bevel=bevel, round=round, tube=tube, sides=sides)


def _finish(mesh_builder, name, at, rot, material, bevel=0.0, segments=3, smooth=True):
    mesh = bpy.data.meshes.new(name)
    build = bmesh.new()
    mesh_builder(build)
    build.normal_update()
    build.to_mesh(mesh)
    build.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = at
    obj.rotation_euler = rot
    if material:
        mesh.materials.append(material)
    if smooth:
        mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    if bevel > 0:
        soften(obj, bevel, segments)
    return obj


def from_build(name, build, materials, at=(0, 0, 0), rot=(0, 0, 0), smooth=True):
    """Turn hand-made points and faces into an object. `materials` is one material or a list."""
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    for material in materials if isinstance(materials, (list, tuple)) else [materials]:
        mesh.materials.append(material)
    if smooth:
        mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = at
    obj.rotation_euler = rot
    return obj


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


def soften(obj, width, segments=3):
    """Round the hard edges, the detail that makes models look modern."""
    bevel = obj.modifiers.new('soft', 'BEVEL')
    bevel.width = width
    bevel.segments = min(segments, LIMITS['bevel'])
    bevel.limit_method = 'ANGLE'
    bevel.angle_limit = math.radians(32)
    normals = obj.modifiers.new('normals', 'WEIGHTED_NORMAL')
    normals.keep_sharp = True
    return obj


def box(name, size, at=(0, 0, 0), material=None, bevel=0.04, rot=(0, 0, 0), top=1.0, segments=3):
    """A box whose top can be narrower (`top` below 1)."""
    def build(mesh):
        bmesh.ops.create_cube(mesh, size=1)
        for vertex in mesh.verts:
            vertex.co = Vector((vertex.co.x * size[0], vertex.co.y * size[1], vertex.co.z * size[2]))
            if vertex.co.z > 0:
                vertex.co.x *= top
                vertex.co.y *= top
    return _finish(build, name, at, rot, material, bevel, segments)


def cylinder(name, radius, height, at=(0, 0, 0), material=None, bevel=0.03, rot=(0, 0, 0), top=None, sides=28):
    def build(mesh):
        bmesh.ops.create_cone(mesh, cap_ends=True, segments=min(sides, LIMITS['sides']), radius1=radius,
                              radius2=radius if top is None else max(top, 0.0001), depth=height)
    return _finish(build, name, at, rot, material, bevel)


def ball(name, radius, at=(0, 0, 0), material=None, squash=(1, 1, 1), rot=(0, 0, 0), detail=24):
    detail = min(detail, LIMITS['round'])

    def build(mesh):
        bmesh.ops.create_uvsphere(mesh, u_segments=detail, v_segments=max(6, detail // 2), radius=radius,
                                  matrix=Matrix.Diagonal((*squash, 1)))
    return _finish(build, name, at, rot, material)


def ring(name, radius, thickness, at=(0, 0, 0), material=None, rot=(0, 0, 0), sides=48):
    sides = min(sides, LIMITS['round'] * 2)
    points = [(math.cos(a) * radius, math.sin(a) * radius, 0) for a in
              (i / sides * math.tau for i in range(sides))]
    return tube(name, points, thickness, material, at, rot, closed=True)


def tube(name, points, radius, material=None, at=(0, 0, 0), rot=(0, 0, 0), closed=False, sides=5):
    """A soft pipe along points: wires, ribbons, handles, scarves."""
    curve = bpy.data.curves.new(name, 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = radius
    curve.bevel_resolution = min(sides, LIMITS['tube'])
    curve.use_fill_caps = True
    spline = curve.splines.new('POLY')
    spline.points.add(len(points) - 1)
    for point, target in zip(spline.points, points):
        point.co = (*target, 1)
    spline.use_cyclic_u = closed
    spline.use_smooth = True
    obj = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = at
    obj.rotation_euler = rot
    if material:
        curve.materials.append(material)
    return obj


def prism(name, width, depth, height, at=(0, 0, 0), material=None, bevel=0.03, rot=(0, 0, 0), segments=3):
    """A triangular roof block. The ridge runs along Y."""
    def build(mesh):
        w, d = width / 2, depth / 2
        front = [mesh.verts.new(co) for co in ((-w, -d, 0), (w, -d, 0), (0, -d, height))]
        back = [mesh.verts.new(co) for co in ((-w, d, 0), (w, d, 0), (0, d, height))]
        mesh.faces.new(front)
        mesh.faces.new(reversed(back))
        for a, b in ((0, 1), (1, 2), (2, 0)):
            mesh.faces.new((front[b], front[a], back[a], back[b]))
        bmesh.ops.recalc_face_normals(mesh, faces=mesh.faces)
    return _finish(build, name, at, rot, material, bevel, segments)


def text(name, body, size, depth, at=(0, 0, 0), material=None, rot=(math.pi / 2, 0, 0), font=None, bevel=0.03):
    curve = bpy.data.curves.new(name, 'FONT')
    curve.body = body
    curve.size = size
    curve.extrude = depth / 2
    curve.bevel_depth = bevel
    curve.bevel_resolution = 4
    curve.align_x = 'CENTER'
    curve.align_y = 'BOTTOM_BASELINE'
    if font:
        curve.font = bpy.data.fonts.load(font, check_existing=True)
    obj = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = at
    obj.rotation_euler = rot
    if material:
        curve.materials.append(material)
    return obj


def group(name, parts, at=(0, 0, 0), rot=0.0, scale=1.0):
    """Collect parts under one handle that can be moved, turned and scaled."""
    handle = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(handle)
    for part in parts:
        if part.parent is None:
            part.parent = handle
    handle.location = at
    handle.rotation_euler = (0, 0, rot)
    handle.scale = (scale, scale, scale)
    return handle
