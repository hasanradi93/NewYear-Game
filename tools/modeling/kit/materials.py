"""Colours and materials of the miniature winter world."""
import bpy

PALETTE = {
    'berry': '#c8283f', 'berry_dark': '#8f1a30', 'cream': '#f6ead2', 'wood': '#9a5f3a', 'wood_dark': '#5b3524',
    'pine': '#1f6b55', 'pine_dark': '#124438', 'mint': '#7fb8a4', 'sky': '#7ea6d8', 'plum': '#6a4a7c',
    'mustard': '#e2a33a', 'stone': '#7d869c', 'charcoal': '#232a3b', 'coral': '#e77a5f', 'carrot': '#ee7a24',
    'teal': '#2f7f8c', 'rose': '#d9798a', 'gold': '#f2b53f', 'fox': '#dc6a24', 'ink': '#141b30',
}


def rgb(hex_or_name):
    """Convert '#rrggbb' or a palette name to linear RGBA."""
    code = PALETTE.get(hex_or_name, hex_or_name).lstrip('#')
    channels = [int(code[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels) + (1.0,)


def _new(name):
    known = bpy.data.materials.get(name)
    if known:
        return known, None
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    return material, material.node_tree.nodes['Principled BSDF']


def clay(colour, rough=0.62, bump=0.12):
    """Matte painted clay with a faint handmade surface."""
    material, shader = _new(f'clay_{colour}_{rough}')
    if shader is None:
        return material
    shader.inputs['Base Color'].default_value = rgb(colour)
    shader.inputs['Roughness'].default_value = rough
    shader.inputs['Sheen Weight'].default_value = 0.12
    material.diffuse_color = rgb(colour)
    if bump:
        _add_bump(material, shader, 38, bump * 0.02)
    return material


def _add_bump(material, shader, scale, distance):
    nodes, links = material.node_tree.nodes, material.node_tree.links
    coords = nodes.new('ShaderNodeTexCoord')
    texture = nodes.new('ShaderNodeTexNoise')
    texture.inputs['Scale'].default_value = scale
    texture.inputs['Detail'].default_value = 3
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.6
    bump.inputs['Distance'].default_value = distance
    links.new(coords.outputs['Object'], texture.inputs['Vector'])
    links.new(texture.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], shader.inputs['Normal'])


def snow(tint='#eef4ff'):
    material, shader = _new(f'snow_{tint}')
    if shader is None:
        return material
    shader.inputs['Base Color'].default_value = rgb(tint)
    shader.inputs['Roughness'].default_value = 0.55
    shader.inputs['Subsurface Weight'].default_value = 0.35
    shader.inputs['Subsurface Radius'].default_value = (0.22, 0.32, 0.5)
    shader.inputs['Subsurface Scale'].default_value = 0.08
    material.diffuse_color = rgb(tint)
    _add_bump(material, shader, 14, 0.006)
    return material


def glow(colour, strength=6.0):
    material, shader = _new(f'glow_{colour}_{strength}')
    if shader is None:
        return material
    shader.inputs['Base Color'].default_value = rgb(colour)
    shader.inputs['Emission Color'].default_value = rgb(colour)
    shader.inputs['Emission Strength'].default_value = strength
    material.diffuse_color = rgb(colour)
    return material


def metal(colour='gold', rough=0.28):
    material, shader = _new(f'metal_{colour}_{rough}')
    if shader is None:
        return material
    shader.inputs['Base Color'].default_value = rgb(colour)
    shader.inputs['Metallic'].default_value = 1.0
    shader.inputs['Roughness'].default_value = rough
    material.diffuse_color = rgb(colour)
    return material


def glass(colour='#26364f'):
    material, shader = _new(f'glass_{colour}')
    if shader is None:
        return material
    shader.inputs['Base Color'].default_value = rgb(colour)
    shader.inputs['Roughness'].default_value = 0.12
    shader.inputs['Coat Weight'].default_value = 0.6
    material.diffuse_color = rgb(colour)
    return material
