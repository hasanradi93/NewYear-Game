"""The ground of the village and the round camera that stands in the middle of it.

Places are given as (angle, distance) seen from the player: angle 0 is straight ahead, right is positive.
"""
import math

import bpy

from kit import materials as m
from kit import shapes as s
from kit import snow

EYE = 2.5
LEFT, RIGHT = -1.3025, 1.3025
TOP, BOTTOM = 0.62, -0.48
WIDTH, HEIGHT = 1800, 760
"""Size of the village in game units: one unit is one CSS pixel on a normal phone held upright."""

POND = (-0.97, 9.6, 2.75, 2.15)
"""Angle, distance, half width and half depth of the frozen pond."""


def _ease(low, high, value):
    t = min(1.0, max(0.0, (value - low) / (high - low)))
    return t * t * (3 - 2 * t)


def on_pond(x, y):
    """0 in the middle of the pond, 1 on its shore, more outside."""
    angle, distance, wide, deep = POND
    along = x * math.cos(angle) - y * math.sin(angle)
    away = x * math.sin(angle) + y * math.cos(angle) - distance
    return math.hypot(along / wide, away / deep)


def height(x, y):
    distance, angle = math.hypot(x, y), math.atan2(x, y)
    z = snow.height_field(x, y, 3.1, 0.42, 0.10) + 0.05 * max(0.0, distance - 10.6) ** 1.5
    z += 0.85 * _ease(0.62, 1.12, angle) * _ease(8.6, 12.5, distance)
    path = 6.75 + 0.22 * math.sin(angle * 4.2 + 0.6)
    z -= 0.10 * math.exp(-((distance - path) / 0.36) ** 2)
    z += 0.05 * math.exp(-((abs(distance - path) - 0.62) / 0.2) ** 2)
    shore = on_pond(x, y)
    if shore < 1.5:
        z = z * _ease(0.98, 1.5, shore) - 0.10 * (1 - _ease(0.9, 1.04, shore)) + 0.10 * math.exp(-((shore - 1.13) / 0.1) ** 2)
    return z


def spot(angle, distance, lift=0.0):
    x, y = distance * math.sin(angle), distance * math.cos(angle)
    return (x, y, height(x, y) + lift)


def ground(near=3.6, far=15.5, left=-1.75, right=1.75, rows=170, columns=520, name='land', shape=height, material=None):
    """A fan of snow around the player, fine where it is close."""
    import bmesh
    build = bmesh.new()
    grid = []
    for row in range(rows + 1):
        distance = near * (far / near) ** (row / rows)
        line = []
        for column in range(columns + 1):
            angle = left + (right - left) * column / columns
            x, y = distance * math.sin(angle), distance * math.cos(angle)
            line.append(build.verts.new((x, y, shape(x, y))))
        grid.append(line)
    for low, high in zip(grid, grid[1:]):
        for i in range(columns):
            build.faces.new((low[i], high[i], high[i + 1], low[i + 1]))
    bmesh.ops.recalc_face_normals(build, faces=build.faces)
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    if mesh.polygons[0].normal.z < 0:
        mesh.flip_normals()
    mesh.materials.append(material or m.snow())
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def ice():
    """A dark mirror for the lights around it."""
    angle, distance, wide, deep = POND
    sheet = m.clay('#7fa8d8', 0.07, 0)
    shader = sheet.node_tree.nodes['Principled BSDF']
    shader.inputs['Coat Weight'].default_value = 1.0
    shader.inputs['Coat Roughness'].default_value = 0.05
    shader.inputs['Sheen Weight'].default_value = 0.0
    disc = s.cylinder('ice', 1.0, 0.02, (distance * math.sin(angle), distance * math.cos(angle), -0.045), sheet, 0.0, sides=99)
    disc.scale = (wide * 1.08, deep * 1.08, 1)
    disc.rotation_euler = (0, 0, -angle)
    return disc


def camera(left=LEFT, right=RIGHT, top=TOP, bottom=BOTTOM):
    """Looks all around: straight walls stay straight, and turning feels like turning your head."""
    data = bpy.data.cameras.new('camera')
    data.type = 'PANO'
    data.panorama_type = 'CENTRAL_CYLINDRICAL'
    data.central_cylindrical_range_u_min, data.central_cylindrical_range_u_max = left, right
    data.central_cylindrical_range_v_min, data.central_cylindrical_range_v_max = bottom, top
    data.central_cylindrical_radius = 1
    data.clip_end = 400
    obj = bpy.data.objects.new('camera', data)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = (0, 0, EYE)
    obj.rotation_euler = (math.pi / 2, 0, 0)
    bpy.context.scene.camera = obj
    return obj


def project(point):
    """Where a point of the world lands: x and y in game units, and how many units one metre covers there."""
    x, y, z = point
    distance = math.hypot(x, y)
    across = (math.atan2(x, y) - LEFT) / (RIGHT - LEFT) * WIDTH
    down = (TOP - (z - EYE) / distance) / (TOP - BOTTOM) * HEIGHT
    return round(across, 1), round(down, 1), round(HEIGHT / (TOP - BOTTOM) / distance, 2)
