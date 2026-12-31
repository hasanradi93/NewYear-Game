"""Rounded frames, soft pillows and other shapes that are easier to write than to click."""
import math

import bmesh
import bpy
from mathutils import noise, Vector


def link(name, mesh, materials, smooth=True, at=(0, 0, 0), rot=(0, 0, 0)):
    for material in materials:
        mesh.materials.append(material)
    if smooth:
        mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location, obj.rotation_euler = at, rot
    return obj


def outline(half_x, half_y, radius, corner=5, side=1):
    """Points of a rounded rectangle, counter-clockwise from above, starting on the right side."""
    points = []
    radius = max(0.001, min(radius, half_x, half_y))
    turns = [(half_x - radius, half_y - radius, 0), (-half_x + radius, half_y - radius, 1),
             (-half_x + radius, -half_y + radius, 2), (half_x - radius, -half_y + radius, 3)]
    for cx, cy, quarter in turns:
        points += [(cx + math.cos(a) * radius, cy + math.sin(a) * radius)
                   for a in ((quarter + i / corner) * math.pi / 2 for i in range(corner + 1))]
    if side < 2:
        return points
    full = []
    for i, (x, y) in enumerate(points):
        full.append((x, y))
        if i % (corner + 1) == corner:
            nx, ny = points[(i + 1) % len(points)]
            full += [(x + (nx - x) * k / side, y + (ny - y) * k / side) for k in range(1, side)]
    return full


def skin(name, rings, materials, paint=None, closed=True, caps=(False, False), at=(0, 0, 0), rot=(0, 0, 0)):
    """A surface over rings of 3D points. `paint(row, column)` picks the material of a face."""
    build = bmesh.new()
    rows = [[build.verts.new(point) for point in ring] for ring in rings]
    count = len(rows[0])
    for row, (low, high) in enumerate(zip(rows, rows[1:])):
        for i in range(count if closed else count - 1):
            j = (i + 1) % count
            build.faces.new((low[i], low[j], high[j], high[i])).material_index = paint(row, i) if paint else 0
    if caps[0]:
        build.faces.new(reversed(rows[0]))
    if caps[1]:
        build.faces.new(rows[-1])
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    return link(name, mesh, materials, at=at, rot=rot)


def turned_frame(name, half_x, half_y, radius, profile, materials, paint=None, corner=5, side=1, caps=(False, False)):
    """Moulding around a rounded rectangle. `profile` lists (distance outwards, height)."""
    rings = [[(x, y, z) for x, y in outline(half_x + out, half_y + out, radius + out, corner, side)] for out, z in profile]
    return skin(name, rings, materials, paint, caps=caps)


def pillow(name, half, radius, height, steps, material):
    """A soft sheet over a rounded square. `height(x, y, edge)` gives z; edge is 0 at the border and 1 inside."""
    build = bmesh.new()
    grid = []
    for row in range(steps + 1):
        line = []
        for column in range(steps + 1):
            x, y = (column / steps * 2 - 1) * half, (row / steps * 2 - 1) * half
            dx, dy = abs(x) - (half - radius), abs(y) - (half - radius)
            if dx > 0 and dy > 0:
                fit = max(dx, dy) / math.hypot(dx, dy)
                x = math.copysign(half - radius + dx * fit, x)
                y = math.copysign(half - radius + dy * fit, y)
                rim = radius - math.hypot(dx, dy) * fit
            else:
                rim = half - max(abs(x), abs(y))
            edge = min(1.0, max(0.0, rim / 0.13))
            line.append(build.verts.new((x, y, height(x, y, 1 - (1 - edge) ** 2.4))))
        grid.append(line)
    for low, high in zip(grid, grid[1:]):
        for i in range(steps):
            build.faces.new((low[i], low[i + 1], high[i + 1], high[i]))
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    return link(name, mesh, [material])


def slab(name, corners, z, thick, material, bevel=0.016):
    """A flat stone from four corner points, slightly narrower on top."""
    cx, cy = sum(p[0] for p in corners) / 4, sum(p[1] for p in corners) / 4

    def ring(shrink, height):
        points = []
        for i in range(4):
            (ax, ay), (bx, by), (px, py) = corners[i], corners[(i + 1) % 4], corners[i - 1]
            for qx, qy in ((px, py), (bx, by)):
                points.append((ax + (qx - ax) * 0.2, ay + (qy - ay) * 0.2))
        return [(cx + (x - cx) * shrink, cy + (y - cy) * shrink, height) for x, y in points]
    return skin(name, [ring(1, z - thick), ring(1, z - bevel), ring(0.9, z)], [material], caps=(False, True))


def lump(name, size, material, at=(0, 0, 0), seed=1.0, rough=0.14, detail=10):
    """Half a soft ball: snow heaps, bushes, stones."""
    build = bmesh.new()
    bmesh.ops.create_uvsphere(build, u_segments=detail, v_segments=max(6, detail // 2 + 1), radius=1)
    for vertex in build.verts:
        push = 1 + rough * noise.noise(vertex.co * 1.7 + Vector((seed * 3.1, seed, 0)))
        vertex.co = Vector((vertex.co.x * size[0] * push, vertex.co.y * size[1] * push, max(0, vertex.co.z) * size[2] * push))
    bmesh.ops.delete(build, geom=[face for face in build.faces if all(v.co.z < 1e-4 for v in face.verts)], context='FACES')
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    return link(name, mesh, [material], at=at)


def bulb(at, size, material):
    """The smallest thing that still looks like a light."""
    x, y, z = at
    points = [(x + size, y, z), (x, y + size, z), (x - size, y, z), (x, y - size, z), (x, y, z + size * 1.2), (x, y, z - size * 1.2)]
    mesh = bpy.data.meshes.new('bulb')
    mesh.from_pydata(points, [], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)])
    return link('bulb', mesh, [material])
