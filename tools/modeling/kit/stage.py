"""Render settings, camera, light and sky."""
import math

import bpy
from mathutils import Vector

from .materials import rgb


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    world = bpy.data.worlds.new('sky')
    bpy.context.scene.world = world
    world.use_nodes = True


def quality(width, height, samples=96, transparent=False, exposure=0.0, look='AgX - Medium High Contrast'):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.get_devices()
    for device in prefs.devices:
        device.use = device.type == 'OPTIX'
    cycles = scene.cycles
    cycles.device = 'GPU'
    cycles.samples = samples
    cycles.use_adaptive_sampling = True
    cycles.adaptive_threshold = 0.03
    cycles.use_denoising = True
    cycles.denoiser = 'OPENIMAGEDENOISE'
    cycles.max_bounces = 6
    cycles.caustics_reflective = False
    cycles.caustics_refractive = False
    cycles.sample_clamp_indirect = 6
    scene.render.use_persistent_data = True
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = transparent
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = look
    scene.view_settings.exposure = exposure


def camera(at, target, lens=50, focus=None, fstop=0.0, ortho=None):
    data = bpy.data.cameras.new('camera')
    data.lens = lens
    if ortho:
        data.type = 'ORTHO'
        data.ortho_scale = ortho
    obj = bpy.data.objects.new('camera', data)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = at
    obj.rotation_euler = (Vector(target) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    if fstop:
        data.dof.use_dof = True
        data.dof.focus_distance = (Vector(focus or target) - Vector(at)).length
        data.dof.aperture_fstop = fstop
    bpy.context.scene.camera = obj
    return obj


def _light(kind, name, at, colour, energy):
    data = bpy.data.lights.new(name, kind)
    data.color = rgb(colour)[:3]
    data.energy = energy
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = at
    return obj, data


def sun(direction, colour, strength, softness=4.0):
    obj, data = _light('SUN', 'sun', (0, 0, 10), colour, strength)
    data.angle = math.radians(softness)
    obj.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler()
    return obj


def lamp(at, colour='#ffb066', energy=20, radius=0.12):
    obj, data = _light('POINT', 'lamp', at, colour, energy)
    data.shadow_soft_size = radius
    return obj


def panel(at, target, size, colour, energy):
    obj, data = _light('AREA', 'panel', at, colour, energy)
    data.size = size
    obj.rotation_euler = (Vector(target) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    obj.visible_camera = False
    return obj


def gradient_sky(stops, strength=1.0, stars=0.0):
    """Colours from the horizon (0) to the top (1), with optional stars."""
    tree = bpy.context.scene.world.node_tree
    nodes, links = tree.nodes, tree.links
    background = nodes['Background']
    coords = nodes.new('ShaderNodeTexCoord')
    split = nodes.new('ShaderNodeSeparateXYZ')
    ramp = nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'EASE'
    elements = ramp.color_ramp.elements
    while len(elements) < len(stops):
        elements.new(0.5)
    for element, (position, colour) in zip(elements, stops):
        element.position = position
        element.color = rgb(colour)
    links.new(coords.outputs['Generated'], split.inputs['Vector'])
    links.new(split.outputs['Z'], ramp.inputs['Fac'])
    source = ramp.outputs['Color']
    if stars:
        cells = nodes.new('ShaderNodeTexVoronoi')
        cells.inputs['Scale'].default_value = 150
        pick = nodes.new('ShaderNodeMapRange')
        pick.inputs['From Min'].default_value = 0.11
        pick.inputs['From Max'].default_value = 0.02
        pick.inputs['To Max'].default_value = stars
        add = nodes.new('ShaderNodeMix')
        add.data_type = 'RGBA'
        add.blend_type = 'ADD'
        add.inputs['Factor'].default_value = 1
        links.new(coords.outputs['Generated'], cells.inputs['Vector'])
        links.new(cells.outputs['Distance'], pick.inputs['Value'])
        links.new(source, add.inputs[6])
        links.new(pick.outputs['Result'], add.inputs[7])
        source = add.outputs[2]
    links.new(source, background.inputs['Color'])
    background.inputs['Strength'].default_value = strength


def finish(fog=None, fog_start=14, fog_depth=45, fog_amount=0.8, glare=0.35):
    """Depth haze and a soft bloom around lights."""
    scene = bpy.context.scene
    scene.use_nodes = True
    tree = scene.node_tree
    tree.nodes.clear()
    layers = tree.nodes.new('CompositorNodeRLayers')
    output = tree.nodes.new('CompositorNodeComposite')
    image = layers.outputs['Image']
    if fog:
        scene.view_layers[0].use_pass_mist = True
        scene.world.mist_settings.start = fog_start
        scene.world.mist_settings.depth = fog_depth
        scene.world.mist_settings.falloff = 'LINEAR'
        amount = tree.nodes.new('CompositorNodeMath')
        amount.operation = 'MULTIPLY'
        amount.inputs[1].default_value = fog_amount
        tree.links.new(layers.outputs['Mist'], amount.inputs[0])
        mix = tree.nodes.new('CompositorNodeMixRGB')
        mix.inputs[2].default_value = rgb(fog)
        tree.links.new(amount.outputs[0], mix.inputs[0])
        tree.links.new(image, mix.inputs[1])
        image = mix.outputs[0]
    if glare:
        bloom = tree.nodes.new('CompositorNodeGlare')
        bloom.glare_type = 'BLOOM'
        bloom.quality = 'HIGH'
        tree.links.new(image, bloom.inputs['Image'])
        for name, value in (('Threshold', 1.1), ('Strength', glare), ('Size', 0.55)):
            bloom.inputs[name].default_value = value
        image = bloom.outputs['Image']
    tree.links.new(image, output.inputs['Image'])


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
