"""Little houses with thick snow, warm windows and a front door worth coming home to."""
import math

import bmesh
import bpy

from kit import materials as m
from kit import shapes as s
from kit import snow


def _chevron(name, width, depth, rise, thickness, at, material):
    """One continuous folded roof."""
    w, d, t = width / 2, depth / 2, thickness
    drop = t * math.hypot(w, rise) / w
    outline = [(-w, 0), (0, rise), (w, 0), (w - t * 0.4, -t), (0, rise - drop), (-w + t * 0.4, -t)]
    verts = [(x, y, z) for y in (-d, d) for x, z in outline]
    n = len(outline)
    faces = [(0, 1, 4, 5), (1, 2, 3, 4), (n, n + 5, n + 4, n + 1), (n + 1, n + 4, n + 3, n + 2)]
    faces += [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    build = bmesh.new()
    build.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(build, faces=build.faces)
    build.to_mesh(mesh)
    build.free()
    mesh.materials.append(material)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = at
    bpy.context.view_layer.update()
    return s.soften(obj, 0.02, 2)


def window(x, y, z, width=0.3, height=0.36, lit=True, frame='cream', facing=0):
    """A framed pane. `facing` 0 looks to -Y, 1 looks to +X, -1 looks to -X."""
    pane = m.glow('#ffb45c', 5.0) if lit else m.glass()
    wood = m.clay(frame)
    flat = facing == 0
    def size(a, b, c):
        return (a, b, c) if flat else (b, a, c)
    def spot(u, out, v):
        return (x + u, y - out, z + v) if flat else (x + out * facing, y + u, z + v)
    parts = [s.box('pane', size(width, 0.03, height), spot(0, 0.0, 0), pane, bevel=0)]
    bar = 0.045
    for u, v, w, h in ((0, height / 2, width + bar * 2, bar), (0, -height / 2, width + bar * 2.6, bar * 1.2),
                       (-width / 2, 0, bar, height), (width / 2, 0, bar, height), (0, 0, bar * 0.6, height), (0, 0, width, bar * 0.6)):
        parts.append(s.box('frame', size(w, 0.07, h), spot(u, 0.02, v), wood, bevel=0.01, segments=2))
    sill = s.box('sill', size(width + 0.12, 0.13, 0.03), spot(0, 0.05, -height / 2 - 0.03), wood, bevel=0.01)
    bpy.context.view_layer.update()
    parts += [sill, snow.cover(sill, 0.045, 0.02, smooth=5)]
    return parts


def wreath(at, radius=0.12, rot=(math.pi / 2, 0, 0)):
    parts = [s.ring('wreath', radius, radius * 0.34, at, m.clay('pine'), rot)]
    for i in range(7):
        a = i / 7 * math.tau + 0.4
        parts.append(s.ball('berry', radius * 0.13, (at[0] + math.cos(a) * radius, at[1] - radius * 0.32, at[2] + math.sin(a) * radius), m.clay('berry', 0.3, 0)))
    bow = at[2] - radius
    for side in (-1, 1):
        parts.append(s.ball('bow', radius * 0.34, (at[0] + side * radius * 0.3, at[1] - radius * 0.36, bow), m.clay('berry', 0.45), (1, 0.45, 0.62), (0, side * 0.35, 0)))
    parts.append(s.ball('knot', radius * 0.17, (at[0], at[1] - radius * 0.44, bow), m.clay('berry_dark', 0.45)))
    return parts


def fairy_lights(start, end, sag=0.12, count=9, size=0.032, strength=9):
    """A drooping string of coloured bulbs."""
    points = []
    for i in range(count * 2 + 1):
        t = i / (count * 2)
        points.append(tuple(a + (b - a) * t for a, b in zip(start, end)))
        points[-1] = (points[-1][0], points[-1][1], points[-1][2] - sag * 4 * t * (1 - t))
    parts = [s.tube('wire', points, 0.006, m.clay('charcoal', 0.8, 0))]
    colours = ('#ffd27a', '#ff6b5e', '#ffd27a', '#6fd3a8', '#ffd27a', '#7fb4ff')
    for i in range(count):
        x, y, z = points[i * 2 + 1]
        parts.append(s.ball('bulb', size, (x, y, z - size * 0.9), m.glow(colours[i % len(colours)], strength), (1, 1, 1.25), detail=12))
    return parts


def house(name='house', at=(0, 0, 0), rot=0.0, scale=1.0, size=(1.7, 1.5, 1.15), wall='cream', roof='berry',
          door='pine', lit=True, chimney=1, lights=True, upstairs=True, wreathed=True, snow_depth=0.1):
    w, d, h = size
    rise = w * 0.56
    base = 0.12
    paint, timber = m.clay(wall), m.clay('wood_dark')
    parts = [s.box('base', (w + 0.12, d + 0.12, base), (0, 0, base / 2), m.clay('stone'), 0.03),
             s.box('walls', (w, d, h), (0, 0, base + h / 2), paint, 0.03),
             s.prism('gable', w - 0.02, d - 0.02, rise - 0.03, (0, 0, base + h - 0.01), paint, 0.01)]
    top = _chevron('roof', w + 0.42, d + 0.36, rise * (w + 0.42) / w, 0.09, (0, 0, base + h - 0.42 / w * rise / 2 + 0.05), m.clay(roof))
    parts += [top, snow.cover(top, snow_depth, 0.045, slope=0.3, smooth=12)]
    front = -d / 2
    if chimney:
        stack = s.box('chimney', (0.26, 0.26, 0.7), (chimney * w * 0.27, d * 0.16, base + h + rise * 0.72), m.clay('coral'), 0.03)
        bpy.context.view_layer.update()
        parts += [stack, snow.cover(stack, 0.09, 0.03, smooth=8)]
    door_x = -w * 0.2
    parts += [s.box('door_frame', (0.44, 0.06, 0.74), (door_x, front - 0.01, base + 0.37), m.clay('cream' if wall != 'cream' else 'wood'), 0.02),
              s.box('door', (0.34, 0.06, 0.66), (door_x, front - 0.03, base + 0.33), m.clay(door), 0.02),
              s.ball('knob', 0.025, (door_x + 0.11, front - 0.075, base + 0.32), m.metal())]
    step = s.box('step', (0.56, 0.24, 0.08), (door_x, front - 0.14, 0.05), m.clay('stone'), 0.02)
    bpy.context.view_layer.update()
    parts += [step, snow.cover(step, 0.04, 0.025, smooth=5)]
    if wreathed:
        parts += wreath((door_x, front - 0.075, base + 0.5), 0.085)
    parts += window(w * 0.23, front - 0.01, base + h * 0.5, lit=lit, frame='cream' if wall != 'cream' else 'wood')
    if upstairs:
        parts += window(0, front - 0.01, base + h + rise * 0.3, 0.24, 0.26, lit=lit, frame='cream' if wall != 'cream' else 'wood')
    for side in (-1, 1):
        parts += window(side * (w / 2 + 0.01), 0, base + h * 0.5, 0.34, 0.36, lit, 'cream' if wall != 'cream' else 'wood', side)
    parts.append(s.box('beam', (w + 0.04, 0.05, 0.07), (0, front - 0.02, base + h - 0.02), timber, 0.012))
    if lights:
        edge = front - 0.2
        eave, ridge = base + h - 0.02, base + h + rise + 0.02
        parts += fairy_lights((-w / 2 - 0.12, edge, eave), (0, edge, ridge), 0.05, 7)
        parts += fairy_lights((0, edge, ridge), (w / 2 + 0.12, edge, eave), 0.05, 7)
    return s.group(name, [p for p in parts if p], at, rot, scale)
