"""Small game models. Each part becomes one mesh with its colours and soft shadows painted into the points.

    from kit import export, shapes
    shapes.lighten()                                  # fewer points, call before building
    export.save(f'{out}/car.glb', {
        'body': export.Part([car]),
        'wheel': export.Part([wheel], pivot=(0.4, 0.6, 0.2), keep=0.6),
    })

In the game every part is a node with the same name. Materials are called 'paint' and 'glow'.
"""
import math
import os
from dataclasses import dataclass

import bmesh
import bpy
from mathutils import Matrix, Vector

SHADE = (0.34, 0.38, 0.66)
"""The light left in the deepest corners: cool blue, never black."""


@dataclass
class Part:
    objects: list
    pivot: tuple = (0, 0, 0)
    keep: float = 1.0
    """Share of the triangles to keep, 0.5 halves them."""


def _leaves(objects):
    for obj in objects:
        if obj.type in {'MESH', 'CURVE', 'FONT', 'SURFACE'} and not obj.hide_render:
            yield obj
        yield from _leaves(obj.children)


def _look(material):
    if material is None:
        return (0.8, 0.8, 0.8), False
    shader = next(node for node in material.node_tree.nodes if node.type == 'BSDF_PRINCIPLED')
    return tuple(shader.inputs['Base Color'].default_value[:3]), shader.inputs['Emission Strength'].default_value > 0


def _simple(name, glowing):
    material = bpy.data.materials.get(name)
    if material is None:
        material = bpy.data.materials.new(name)
        material.use_nodes = True
        shader = material.node_tree.nodes['Principled BSDF']
        shader.inputs['Roughness'].default_value = 0.8
        if glowing:
            shader.inputs['Emission Color'].default_value = (1, 1, 1, 1)
            shader.inputs['Emission Strength'].default_value = 1
    return material


def _join(name, part):
    """Collect every piece of a part into one mesh and remember the colour of each face."""
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    build = bmesh.new()
    tint = build.faces.layers.float_vector.new('tint')
    shine = build.faces.layers.int.new('shine')
    for obj in _leaves(part.objects):
        source = obj.evaluated_get(graph)
        mesh = source.to_mesh()
        looks = [_look(slot.material) for slot in source.material_slots] or [_look(None)]
        first = len(build.faces)
        corner = len(build.verts)
        build.from_mesh(mesh)
        source.to_mesh_clear()
        build.verts.ensure_lookup_table()
        build.faces.ensure_lookup_table()
        bmesh.ops.transform(build, matrix=Matrix.Translation(-Vector(part.pivot)) @ obj.matrix_world, verts=build.verts[corner:])
        if obj.matrix_world.determinant() < 0:
            bmesh.ops.reverse_faces(build, faces=build.faces[first:])
        for face in build.faces[first:]:
            colour, glowing = looks[min(face.material_index, len(looks) - 1)]
            face[tint] = Vector(colour)
            face[shine] = int(glowing)
            face.material_index = int(glowing)
            face.smooth = True
    mesh = bpy.data.meshes.new(name)
    build.to_mesh(mesh)
    build.free()
    mesh.materials.append(_simple('paint', False))
    mesh.materials.append(_simple('glow', True))
    joined = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(joined)
    joined.location = part.pivot
    return joined


def _finish_shape(joined, keep):
    bpy.context.view_layer.objects.active = joined
    if keep < 1:
        joined.modifiers.new('fewer', 'DECIMATE').ratio = keep
    joined.data.set_sharp_from_angle(angle=math.radians(48))
    normals = joined.modifiers.new('normals', 'WEIGHTED_NORMAL')
    normals.keep_sharp = True
    with bpy.context.temp_override(object=joined, active_object=joined, selected_objects=[joined]):
        for modifier in list(joined.modifiers):
            bpy.ops.object.modifier_apply(modifier=modifier.name)


def _paint(joined, shaded):
    """Write colour x soft shadow into the corners of every face."""
    mesh = joined.data
    tint, shine = mesh.attributes['tint'].data, mesh.attributes['shine'].data
    dark = [value.color[0] for value in mesh.color_attributes['shade'].data] if shaded else None
    colour = mesh.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER')
    for face in mesh.polygons:
        base, glowing = tint[face.index].vector, shine[face.index].value
        for loop in face.loop_indices:
            light = 1.0 if glowing or dark is None else min(1.0, dark[loop] * 1.12)
            colour.data[loop].color = (*(base[i] * (SHADE[i] + (1 - SHADE[i]) * light) for i in range(3)), 1)
    if shaded:
        mesh.color_attributes.remove(mesh.color_attributes['shade'])
    for name in ('tint', 'shine'):
        mesh.attributes.remove(mesh.attributes[name])
    mesh.color_attributes.active_color = mesh.color_attributes['Color']
    mesh.color_attributes.render_color_index = 0


def _bake(joined_parts, distance, samples):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.render.bake.target = 'VERTEX_COLORS'
    if scene.world is None:
        scene.world = bpy.data.worlds.new('sky')
    scene.world.light_settings.distance = distance
    for joined in joined_parts:
        shade = joined.data.color_attributes.new('shade', 'FLOAT_COLOR', 'CORNER')
        joined.data.color_attributes.active_color = shade
        bpy.ops.object.select_all(action='DESELECT')
        joined.select_set(True)
        bpy.context.view_layer.objects.active = joined
        bpy.ops.object.bake(type='AO')


def save(path, parts, shade_distance=0.8, samples=48, floor=False):
    """Write all parts into one .glb. `floor` adds a hidden ground so feet get a soft contact shadow."""
    joined = {name: _join(name, part) for name, part in parts.items()}
    for obj in bpy.context.scene.objects:
        obj.hide_render = obj not in joined.values()
    for name, obj in joined.items():
        _finish_shape(obj, parts[name].keep)
    ground = None
    if floor:
        bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -0.002))
        ground = bpy.context.object
    if shade_distance:
        _bake(joined.values(), shade_distance, samples)
    if ground:
        bpy.data.objects.remove(ground)
    for obj in joined.values():
        _paint(obj, bool(shade_distance))
    write(path, joined)


def write(path, joined):
    """Save finished parts, tell how many triangles they have, and clear them away."""
    bpy.ops.object.select_all(action='DESELECT')
    for obj in joined.values():
        obj.select_set(True)
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_texcoords=False,
                              export_animations=False, export_skins=False, export_morph=False, export_vertex_color='ACTIVE')
    total = 0
    for name, obj in joined.items():
        triangles = sum(len(face.vertices) - 2 for face in obj.data.polygons)
        total += triangles
        print(f'DONE part {name}: {triangles} triangles')
        bpy.data.objects.remove(obj)
    print(f'DONE total {total}')
