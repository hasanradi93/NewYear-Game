"""Thick soft snow for any object, and rolling snowy ground."""
import bmesh
import bpy
from mathutils import Vector, noise

from . import materials

COARSE = {'snow': 1.0}
"""Set COARSE['snow'] to 2 or more to build lighter snow for game models."""


def cover(obj, thickness=0.07, detail=0.035, slope=0.45, material=None, smooth=10):
    """Lay snow on every surface that looks up."""
    graph = bpy.context.evaluated_depsgraph_get()
    evaluated = obj.evaluated_get(graph)
    source = evaluated.to_mesh()
    build = bmesh.new()
    build.from_mesh(source)
    evaluated.to_mesh_clear()
    build.transform(obj.matrix_world)
    build.normal_update()
    bmesh.ops.delete(build, geom=[f for f in build.faces if f.normal.z < slope], context='FACES')
    if not build.faces:
        build.free()
        return None
    bmesh.ops.remove_doubles(build, verts=build.verts, dist=0.0008)
    mesh = bpy.data.meshes.new(f'{obj.name}_snow')
    build.to_mesh(mesh)
    build.free()
    snow = bpy.data.objects.new(f'{obj.name}_snow', mesh)
    bpy.context.scene.collection.objects.link(snow)
    mesh.materials.append(material or materials.snow())
    solid = snow.modifiers.new('thick', 'SOLIDIFY')
    solid.thickness = thickness
    solid.offset = 0.55
    remesh = snow.modifiers.new('melt', 'REMESH')
    remesh.mode = 'VOXEL'
    remesh.voxel_size = detail * COARSE['snow']
    remesh.use_smooth_shade = True
    relax = snow.modifiers.new('relax', 'SMOOTH')
    relax.factor = 0.5
    relax.iterations = smooth
    return snow


def height_field(x, y, seed=0.0, scale=0.18, height=1.0):
    value = noise.noise(Vector((x * scale + seed, y * scale, seed * 0.7)))
    detail = noise.noise(Vector((x * scale * 3.1, y * scale * 3.1 + seed, 4.2)))
    return (value + detail * 0.22) * height


def ground(name, size, steps, shape, material=None, at=(0, 0, 0)):
    """A soft surface. `shape(x, y)` returns the height at each point."""
    mesh = bpy.data.meshes.new(name)
    build = bmesh.new()
    bmesh.ops.create_grid(build, x_segments=steps, y_segments=steps, size=0.5)
    for vertex in build.verts:
        x, y = vertex.co.x * size[0] + at[0], vertex.co.y * size[1] + at[1]
        vertex.co = Vector((x, y, at[2] + shape(x, y)))
    build.to_mesh(mesh)
    build.free()
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    mesh.materials.append(material or materials.snow())
    return obj
