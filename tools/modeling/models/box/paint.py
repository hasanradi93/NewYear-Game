"""Materials of the winter box: carved wood, path stones that can glow, lamps, a painted sky.

In a render they are real materials. In a game model only their colour and their kind survive: box_export.py writes
the kind into the alpha channel, and the game shades wood as wood and brass as brass.
"""
from kit import materials as m

KINDS = ('clay', 'snow', 'wood', 'plank', 'metal', 'stone', 'lamp', 'glow', 'sky', 'fur')
"""The order is the code used by the game. 'wood' has its grain from left to right, 'plank' from front to back."""

WALNUT, OAK, MAPLE = '#7a4526', '#a8683a', '#c98d58'


def kind_of(material):
    prefix = material.name.split('_')[0]
    return KINDS.index(prefix) if prefix in KINDS else 0


def _link_mix(material, shader, factor, dark, light):
    nodes, links = material.node_tree.nodes, material.node_tree.links
    mix = nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs[6].default_value, mix.inputs[7].default_value = dark, light
    links.new(factor, mix.inputs['Factor'])
    links.new(mix.outputs[2], shader.inputs['Base Color'])


def wood(colour=OAK, along='x', shine=0.35):
    """Oiled wood with long soft grain."""
    material, shader = m._new(f"{'wood' if along == 'x' else 'plank'}_{colour}_{along}")
    if shader is None:
        return material
    base = m.rgb(colour)
    shader.inputs['Base Color'].default_value = base
    shader.inputs['Roughness'].default_value = 0.42
    shader.inputs['Coat Weight'].default_value = shine
    shader.inputs['Coat Roughness'].default_value = 0.25
    material.diffuse_color = base
    nodes, links = material.node_tree.nodes, material.node_tree.links
    coords, stretch, grain = nodes.new('ShaderNodeTexCoord'), nodes.new('ShaderNodeMapping'), nodes.new('ShaderNodeTexNoise')
    long, thin = 1.1, 15
    stretch.inputs['Scale'].default_value = {'x': (long, thin, thin), 'y': (thin, long, thin), 'z': (thin, thin, long)}[along]
    grain.inputs['Scale'].default_value = 1.0
    grain.inputs['Detail'].default_value = 5
    grain.inputs['Distortion'].default_value = 0.7
    links.new(coords.outputs['Object'], stretch.inputs['Vector'])
    links.new(stretch.outputs['Vector'], grain.inputs['Vector'])
    ramp = nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.36, 0.64
    links.new(grain.outputs['Fac'], ramp.inputs['Fac'])
    _link_mix(material, shader, ramp.outputs['Color'], tuple(c * 0.55 for c in base[:3]) + (1,), tuple(min(1, c * 1.25) for c in base[:3]) + (1,))
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = 0.25, 0.01
    links.new(grain.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], shader.inputs['Normal'])
    return material


def _shining(kind, lit, dark, warm, strength):
    material, shader = m._new(f"{kind}_{'on' if lit else 'off'}")
    if shader is None:
        return material
    shader.inputs['Base Color'].default_value = m.rgb(warm if lit else dark)
    shader.inputs['Roughness'].default_value = 0.35
    shader.inputs['Coat Weight'].default_value = 0.4
    if lit:
        shader.inputs['Emission Color'].default_value = m.rgb(warm)
        shader.inputs['Emission Strength'].default_value = strength
    material.diffuse_color = m.rgb(warm if lit else dark)
    return material


def stone(lit=False):
    """A path stone. Blue and cold until the light walks over it. Then it is a deep amber: paler, and it would vanish in the lit snow."""
    return _shining('stone', lit, '#5b70bd', '#e39a00', 0.42)


def lamp(lit=False, colour='#ffc168'):
    """Lantern glass, windows and little bulbs. The game keeps them dark until the light arrives."""
    material, shader = m._new(f"lamp_{'on' if lit else 'off'}_{colour}")
    if shader is None:
        return material
    shader.inputs['Base Color'].default_value = m.rgb(colour)
    if lit:
        shader.inputs['Emission Color'].default_value = m.rgb(colour)
        shader.inputs['Emission Strength'].default_value = 4.5
    material.diffuse_color = m.rgb(colour)
    return material


def fur(colour):
    """Soft painted felt with a light edge."""
    material, shader = m._new(f'fur_{colour}')
    if shader is None:
        return material
    shader.inputs['Base Color'].default_value = m.rgb(colour)
    shader.inputs['Roughness'].default_value = 0.85
    shader.inputs['Sheen Weight'].default_value = 0.6
    shader.inputs['Sheen Tint'].default_value = m.rgb('#ffd9b0')
    material.diffuse_color = m.rgb(colour)
    m._add_bump(material, shader, 60, 0.004)
    return material


def sky(colour):
    """Paint on the picture inside the lid."""
    material, shader = m._new(f'sky_{colour}')
    if shader is None:
        return material
    shader.inputs['Base Color'].default_value = m.rgb(colour)
    shader.inputs['Roughness'].default_value = 0.8
    material.diffuse_color = m.rgb(colour)
    return material
