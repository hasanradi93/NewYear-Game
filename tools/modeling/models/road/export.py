"""Lighter game models: the same soft shadows as kit/export.py, but faces nobody can see are thrown away.

Shared pieces come from kit/export.py. This version also evens out the shadow of neighbouring corners, so
they can share one point. Together that halves the file size.
"""
import math

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from kit import export

RAYS = 48
GOLDEN = math.pi * (3 - math.sqrt(5))
SPHERE = [Vector((math.cos(i * GOLDEN) * math.sqrt(1 - z * z), math.sin(i * GOLDEN) * math.sqrt(1 - z * z), z))
          for i, z in ((i, 1 - (i + 0.5) / RAYS * 2) for i in range(RAYS))]


def _visible(face, tree, ground, front):
    """True when at least one straight line from the face reaches a place where the player can be."""
    middle = face.calc_center_median()
    for spot in [middle] + [middle.lerp(vertex.co, 0.8) for vertex in face.verts]:
        start = spot + face.normal * 0.006
        for ray in SPHERE:
            if ray.dot(face.normal) < 0.06 or (ground is not None and ray.z < -0.02) or (front and ray.y > 0.25):
                continue
            if tree.ray_cast(start, ray, 30)[0] is None:
                return True
    return False


def _strip_hidden(obj, ground, front):
    build = bmesh.new()
    build.from_mesh(obj.data)
    bmesh.ops.triangulate(build, faces=build.faces)
    build.normal_update()
    tree = BVHTree.FromBMesh(build)
    hidden = [face for face in build.faces if not _visible(face, tree, ground, front)]
    bmesh.ops.delete(build, geom=hidden, context='FACES')
    build.to_mesh(obj.data)
    build.free()


def _even_out(obj):
    """Corners that meet in one point and face the same way get the same shadow."""
    mesh = obj.data
    shade = mesh.color_attributes['shade'].data
    normals = mesh.corner_normals
    groups = {}
    for loop in mesh.loops:
        normal = normals[loop.index].vector
        key = (loop.vertex_index, *(round(part * 12) for part in normal))
        groups.setdefault(key, []).append(loop.index)
    for loops in groups.values():
        value = sum(shade[i].color[0] for i in loops) / len(loops)
        for i in loops:
            shade[i].color = (value, value, value, 1)


def _smooth(joined, keep):
    """Soft shading across gentle edges, also on thin six-sided tubes."""
    if keep < 1:
        joined.modifiers.new('fewer', 'DECIMATE').ratio = keep
    joined.data.set_sharp_from_angle(angle=math.radians(63))
    joined.modifiers.new('normals', 'WEIGHTED_NORMAL').keep_sharp = True
    with bpy.context.temp_override(object=joined, active_object=joined, selected_objects=[joined]):
        for modifier in list(joined.modifiers):
            bpy.ops.object.modifier_apply(modifier=modifier.name)


def report(parts):
    """Print which pieces use the most triangles."""
    graph = bpy.context.evaluated_depsgraph_get()
    count = {}
    for part_name, part in parts.items():
        for obj in export._leaves(part.objects):
            mesh = obj.evaluated_get(graph).to_mesh()
            key = f"{part_name}/{obj.name.split('.')[0]}"
            count[key] = count.get(key, 0) + sum(len(face.vertices) - 2 for face in mesh.polygons)
    for key, triangles in sorted(count.items(), key=lambda item: -item[1])[:14]:
        print(f'DONE piece {key}: {triangles}')


def save(path, parts, distance=0.8, samples=48, ground=None, floor=False, front=False):
    """Write all parts into one .glb. `ground` is the height below which nobody can look, `front` means
    that the player only ever comes from -Y."""
    report(parts)
    for obj in bpy.data.objects:
        obj.name = f'piece_{obj.name}'  # keeps the short names free for the finished parts
    joined = {name: export._join(name, part) for name, part in parts.items()}
    for obj in bpy.context.scene.objects:
        obj.hide_render = obj not in joined.values()
    for name, obj in joined.items():
        _strip_hidden(obj, ground, front)
        bpy.context.view_layer.objects.active = obj
        _smooth(obj, parts[name].keep)
    plane = None
    if floor:
        bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, (ground or 0) - 0.01))
        plane = bpy.context.object
    for obj in joined.values():
        # Every part is shaded alone: they are built on the same spot but used in different places.
        for other in joined.values():
            other.hide_render = other is not obj
        export._bake([obj], distance, samples)
    if plane:
        bpy.data.objects.remove(plane)
    for obj in joined.values():
        _even_out(obj)
        export._paint(obj, True)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in joined.values():
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_texcoords=False,
                              export_animations=False, export_skins=False, export_morph=False, export_vertex_color='ACTIVE')
    total = 0
    for name, obj in joined.items():
        triangles = sum(len(face.vertices) - 2 for face in obj.data.polygons)
        total += triangles
        print(f'DONE part {name}: {triangles} triangles')
        bpy.data.objects.remove(obj)
    print(f'DONE total {total}')
