"""A second picture that says how near everything is. The clip uses it to move the camera through a finished render."""
import bpy


def save(folder, name, near):
    """Call after stage.finish(). White is `near` metres away, half as bright is twice as far."""
    scene = bpy.context.scene
    scene.view_layers[0].use_pass_z = True
    tree = scene.node_tree
    layers = next(node for node in tree.nodes if node.bl_idname == 'CompositorNodeRLayers')
    closeness = tree.nodes.new('CompositorNodeMath')
    closeness.operation = 'DIVIDE'
    closeness.use_clamp = True
    closeness.inputs[0].default_value = near
    tree.links.new(layers.outputs['Depth'], closeness.inputs[1])
    output = tree.nodes.new('CompositorNodeOutputFile')
    output.base_path = folder
    output.format.file_format = 'PNG'
    output.format.color_mode = 'BW'
    output.format.color_depth = '8'
    output.format.color_management = 'OVERRIDE'
    output.format.view_settings.view_transform = 'Raw'
    output.file_slots[0].path = f'{name}_'
    tree.links.new(closeness.outputs[0], output.inputs[0])
