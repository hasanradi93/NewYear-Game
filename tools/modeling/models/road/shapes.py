"""Extra building blocks for the road trip: skins over rings, lumps of snow and flat pictures."""
import math

import bmesh
import bpy
from mathutils import Vector, noise

from kit import materials as m


def squircle(half_a, half_b, power=3.2, sides=40, centre=(0, 0)):
    """Points on a rounded rectangle, evenly spaced, starting at the middle of the +b side."""
    dense = []
    for i in range(720):
        t = math.pi / 2 + i / 720 * math.tau
        c, s = math.cos(t), math.sin(t)
        dense.append((centre[0] + half_a * math.copysign(abs(c) ** (2 / power), c),
                      centre[1] + half_b * math.copysign(abs(s) ** (2 / power), s)))
    lengths = [0.0]
    for a, b in zip(dense, dense[1:] + dense[:1]):
        lengths.append(lengths[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    points, k = [], 0
    for i in range(sides):
        wanted = i / sides * lengths[-1]
        while lengths[k + 1] < wanted:
            k += 1
        t = (wanted - lengths[k]) / max(1e-9, lengths[k + 1] - lengths[k])
        a, b = dense[k], dense[(k + 1) % 720]
        points.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return points


def skin(name, rings, paint, materials, inset=None, caps=(True, True)):
    """Stretch a surface over rings of points.

    `paint(row, column, middle)` returns the material number of a face. `inset` = (material number, rim number, width,
    depth) sinks all faces of one material into the surface and leaves a rim, which is how windows are made.
    """
    build = bmesh.new()
    rows = [[build.verts.new(point) for point in ring] for ring in rings]
    sides = len(rings[0])
    for row, (low, high) in enumerate(zip(rows, rows[1:])):
        for i in range(sides):
            j = (i + 1) % sides
            face = build.faces.new((low[i], low[j], high[j], high[i]))
            face.material_index = paint(row, i, face.calc_center_median())
    if caps[0]:
        build.faces.new(reversed(rows[0])).material_index = paint(0, 0, Vector(rings[0][0]))
    if caps[1]:
        build.faces.new(rows[-1]).material_index = paint(len(rows) - 2, 0, Vector(rings[-1][0]))
    bmesh.ops.recalc_face_normals(build, faces=build.faces)
    if inset:
        number, rim, width, depth = inset
        chosen = [face for face in build.faces if face.material_index == number]
        border = bmesh.ops.inset_region(build, faces=chosen, thickness=width, depth=-depth, use_even_offset=True, use_boundary=True)
        for face in border['faces']:
            face.material_index = rim
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    for material in materials:
        mesh.materials.append(material)
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def lump(name, size, material, at=(0, 0, 0), seed=1.0, rough=0.16, detail=14, flat=0.0):
    """A soft heap that sits on the ground: snow piles, bushes, stones."""
    build = bmesh.new()
    bmesh.ops.create_uvsphere(build, u_segments=detail, v_segments=max(6, detail // 2 + 1), radius=1)
    for vertex in build.verts:
        push = 1 + rough * noise.noise(vertex.co * 1.7 + Vector((seed * 3.1, seed, 0)))
        height = max(flat, vertex.co.z)
        vertex.co = Vector((vertex.co.x * size[0] * push, vertex.co.y * size[1] * push, height * size[2] * push))
    bmesh.ops.delete(build, geom=[face for face in build.faces if all(v.co.z <= flat * size[2] + 1e-4 for v in face.verts)], context='FACES')
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    mesh.materials.append(material)
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = at
    return obj


def disc(radius, at, rot, material, sides=10):
    """A flat round spot, for dots and holes. It looks to +Z before turning."""
    points = [(math.cos(i / sides * math.tau) * radius, math.sin(i / sides * math.tau) * radius, 0) for i in range(sides)]
    mesh = bpy.data.meshes.new('disc')
    mesh.from_pydata(points, [], [tuple(range(sides))])
    mesh.materials.append(material)
    obj = bpy.data.objects.new('disc', mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = at
    obj.rotation_euler = rot
    return obj


def words(body, size, material, at, rot, font, detail=2):
    """Flat painted letters or numbers with very few points."""
    curve = bpy.data.curves.new('words', 'FONT')
    curve.body = body
    curve.size = size
    curve.resolution_u = detail
    curve.align_x = 'CENTER'
    curve.align_y = 'CENTER'
    curve.font = bpy.data.fonts.load(font, check_existing=True)
    curve.materials.append(material)
    obj = bpy.data.objects.new('words', curve)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = at
    obj.rotation_euler = rot
    return obj


def key(number):
    """A marker colour. The game replaces it, so one model can appear in many colours. See models.ts."""
    return m.clay(('#d000d0', '#00d0d0')[number], 0.62, 0)
