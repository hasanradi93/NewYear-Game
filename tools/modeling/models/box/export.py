"""Writes the winter box models: one small mesh per part, colours x soft shadow in the points, kind in the alpha.

Colours are stored as square roots, so dark wood and velvet keep smooth shadows in 8 bits.

    box_export.save(f'{out}/box_tiles.glb', {'straight': Part([...]), 'fox_head': Part([...], pivot=(0, 0, 0.4))})
"""
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

from kit import export
from kit.export import Part  # noqa: F401  (used by the scenes)
from models.box import paint as box_paint

SHADE = (0.30, 0.34, 0.62)
STEP = 20
"""alpha = kind * STEP / 255, see years/2027/games/secret-winter-box/drawing/toy-material.ts"""
UNSHADED = {box_paint.KINDS.index(name) for name in ('lamp', 'glow')}


def _join(name, part):
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    build = bmesh.new()
    tint = build.faces.layers.float_vector.new('tint')
    kind = build.faces.layers.int.new('kind')
    for obj in export._leaves(part.objects):
        source = obj.evaluated_get(graph)
        mesh = source.to_mesh()
        looks = [(export._look(slot.material)[0], box_paint.kind_of(slot.material)) for slot in source.material_slots] or [((0.8, 0.8, 0.8), 0)]
        faces, corners = len(build.faces), len(build.verts)
        build.from_mesh(mesh)
        source.to_mesh_clear()
        build.verts.ensure_lookup_table()
        build.faces.ensure_lookup_table()
        bmesh.ops.transform(build, matrix=Matrix.Translation(-Vector(part.pivot)) @ obj.matrix_world, verts=build.verts[corners:])
        if obj.matrix_world.determinant() < 0:
            bmesh.ops.reverse_faces(build, faces=build.faces[faces:])
        for face in build.faces[faces:]:
            colour, code = looks[min(face.material_index, len(looks) - 1)]
            face[tint], face[kind] = Vector(colour), code
            face.material_index = 0
            face.smooth = True
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    mesh.materials.append(export._simple('toy', False))
    joined = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(joined)
    joined.location = part.pivot
    return joined


def _even_out(mesh):
    """Corners that meet in one point and face the same way share one shadow, so they can share one point."""
    shade, normals, groups = mesh.color_attributes['shade'].data, mesh.corner_normals, {}
    for loop in mesh.loops:
        key = (loop.vertex_index, *(round(part * 10) for part in normals[loop.index].vector))
        groups.setdefault(key, []).append(loop.index)
    for loops in groups.values():
        value = sum(shade[i].color[0] for i in loops) / len(loops)
        for i in loops:
            shade[i].color = (value, value, value, 1)


def _paint(joined, boost):
    mesh = joined.data
    tint, kind = mesh.attributes['tint'].data, mesh.attributes['kind'].data
    dark = [value.color[0] for value in mesh.color_attributes['shade'].data]
    colour = mesh.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')
    for face in mesh.polygons:
        base, code = tint[face.index].vector, kind[face.index].value
        for loop in face.loop_indices:
            light = 1.0 if code in UNSHADED else min(1.0, dark[loop] * boost)
            colour.data[loop].color = (*(math.sqrt(base[i] * (SHADE[i] + (1 - SHADE[i]) * light)) for i in range(3)), code * STEP / 255)
    mesh.color_attributes.remove(mesh.color_attributes['shade'])
    for name in ('tint', 'kind'):
        mesh.attributes.remove(mesh.attributes[name])
    mesh.color_attributes.active_color = mesh.color_attributes['Color']
    mesh.color_attributes.render_color_index = 0


def save(path, parts, distance=0.5, samples=48, floor=None, boost=1.12):
    """`floor` is the height of a hidden ground that throws a soft contact shadow on the feet of every part."""
    for obj in bpy.data.objects:
        obj.name = f'piece_{obj.name}'  # keeps the short names free for the finished parts
    joined = {name: _join(name, part) for name, part in parts.items()}
    for name, obj in joined.items():
        export._finish_shape(obj, parts[name].keep)
    plane = None
    if floor is not None:
        bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, floor))
        plane = bpy.context.object
    for obj in joined.values():
        for other in bpy.context.scene.objects:
            other.hide_render = other is not obj and other is not plane
        export._bake([obj], distance, samples)
        _even_out(obj.data)
        _paint(obj, boost)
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
    print(f'DONE total {total}')
