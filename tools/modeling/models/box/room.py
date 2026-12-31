"""The dark room around the box, for pictures: blue velvet and fairy lights far out of focus."""
import random

import bmesh
import bpy
from mathutils import noise, Vector

from kit import materials as m
from models.box import forms as f


def cloth():
    """Blue velvet with soft folds, flat below the box. Far behind it rises like the cloth of a photographer, so no edge shows."""
    build = bmesh.new()
    steps, half = 150, 17
    rows = []
    for row in range(steps + 1):
        line = []
        for column in range(steps + 1):
            x, y = (column / steps * 2 - 1) * half * 1.8, (row / steps * 2 - 1) * half + 5
            away = min(1.0, max(0.0, (max(abs(x), abs(y)) - 2.4) / 2.2)) * max(0.2, 1 - max(0.0, y - 3) / 9)
            turn = x * 0.62 + y * 0.78, y * 0.62 - x * 0.78
            fold = noise.noise(Vector((turn[0] * 0.1, turn[1] * 0.36, 3))) * 0.9 + noise.noise(Vector((turn[0] * 0.2, turn[1] * 0.8, 8))) * 0.14
            line.append(build.verts.new((x, y, -1.3 + (fold + 0.12) * away + max(0.0, y - 10) ** 2 * 0.25)))
        rows.append(line)
    for low, high in zip(rows, rows[1:]):
        for i in range(steps):
            build.faces.new((low[i], low[i + 1], high[i + 1], high[i]))
    mesh = bpy.data.meshes.new('cloth')
    build.to_mesh(mesh)
    build.free()
    velvet, shader = m._new('velvet')
    if shader:
        shader.inputs['Base Color'].default_value = m.rgb('#101d58')
        shader.inputs['Roughness'].default_value = 0.95
        shader.inputs['Sheen Weight'].default_value = 1.0
        shader.inputs['Sheen Roughness'].default_value = 0.35
        shader.inputs['Sheen Tint'].default_value = m.rgb('#7f98ff')
    f.link('cloth', mesh, [velvet])


def soft_light(colour, amount, steps=((0.0, 0.0), (0.07, 1.0), (0.3, 0.62))):
    """A round spot of light. `steps` go from its edge (0) to its middle (1): brighter at the edge looks like a lamp out of focus."""
    material = bpy.data.materials.get(f'spot_{colour}_{amount}_{len(steps)}')
    if material:
        return material
    material = bpy.data.materials.new(f'spot_{colour}_{amount}_{len(steps)}')
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()
    coords, gradient, ramp = nodes.new('ShaderNodeTexCoord'), nodes.new('ShaderNodeTexGradient'), nodes.new('ShaderNodeValToRGB')
    gradient.gradient_type = 'SPHERICAL'
    while len(ramp.color_ramp.elements) < len(steps):
        ramp.color_ramp.elements.new(0.5)
    for element, (at, value) in zip(ramp.color_ramp.elements, steps):
        element.position, element.color = at, (value, value, value, 1)
    glow, clear, mix, out = nodes.new('ShaderNodeEmission'), nodes.new('ShaderNodeBsdfTransparent'), nodes.new('ShaderNodeMixShader'), nodes.new('ShaderNodeOutputMaterial')
    glow.inputs['Color'].default_value = m.rgb(colour)
    strength = nodes.new('ShaderNodeMath')
    strength.operation = 'MULTIPLY'
    strength.inputs[1].default_value = amount
    links.new(coords.outputs['Object'], gradient.inputs['Vector'])
    links.new(gradient.outputs['Fac'], ramp.inputs['Fac'])
    links.new(ramp.outputs['Color'], strength.inputs[0])
    links.new(strength.outputs[0], mix.inputs['Fac'])
    links.new(clear.outputs[0], mix.inputs[1])
    links.new(glow.outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], out.inputs['Surface'])
    return material


def disc(at, size, eye, material):
    """A flat round spot that faces the camera."""
    bpy.ops.mesh.primitive_circle_add(vertices=48, radius=1, fill_type='NGON', location=at)
    spot = bpy.context.object
    spot.scale = (size,) * 3
    spot.rotation_euler = (Vector(eye) - Vector(at)).to_track_quat('Z', 'Y').to_euler()
    spot.data.materials.append(material)
    spot.visible_shadow = False


def lights(eye):
    """Fairy lights out of focus all around the box. They face the camera."""
    rng = random.Random(9)
    colours = ('#ffa64a', '#ffd08a', '#ff8558', '#ffb45c', '#7f9cff', '#ffc27a')
    for i in range(40):
        behind = i < 30
        if behind:
            at = Vector((rng.uniform(-11, 7), rng.uniform(5.5, 10), rng.uniform(-0.8, 3.5)))
        else:
            at = Vector((rng.choice((-1, 1)) * rng.uniform(3.6, 6.0), rng.uniform(-3.5, 4), rng.uniform(-1.0, -0.4)))
        disc(at, rng.uniform(0.22, 0.62) * (1 if behind else 0.6), eye, soft_light(colours[i % 6], round(rng.uniform(0.2, 0.55) * (1 if behind else 0.6), 1)))
