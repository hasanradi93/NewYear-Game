"""Neighbours who are awake on New Year's Eve: a cat, an owl, a skating penguin, a duck and the baker bear."""
import math

from kit import materials as m
from kit import shapes as s
from kit.bodies import melt
from kit.shapes import flow
from models.mice.forms import arc, eye, pipe


def cat(state='doze'):
    """Sits on the garden wall. The tail is a separate picture."""
    ginger, dark, cream = m.clay('#e0843a', 0.8, 0.2), m.clay('#b85d1f', 0.8, 0.2), m.clay('cream', 0.8, 0.15)
    parts = [melt([s.ball('hips', 0.30, (0.06, 0.05, 0.24), ginger, (1.12, 1.0, 0.86), detail=32), s.ball('chest', 0.22, (-0.05, -0.07, 0.40), ginger, (1, 0.95, 1.15), detail=28)], 0.022, 8)]
    parts.append(s.ball('bib', 0.15, (-0.08, -0.215, 0.37), cream, (0.95, 0.55, 1.25), detail=24))
    head = (-0.08, -0.12, 0.72)
    parts.append(melt([s.ball('head', 0.225, head, ginger, (1.18, 0.98, 0.94), detail=32)] + [s.cylinder('ear', 0.105, 0.19, (head[0] + side * 0.16, head[1] + 0.02, head[2] + 0.20), ginger, 0.0, (0, side * 0.30, 0), top=0.012, sides=20) for side in (-1, 1)], 0.018, 5))
    for side in (-1, 1):
        parts.append(s.cylinder('inner', 0.060, 0.115, (head[0] + side * 0.158, head[1] - 0.058, head[2] + 0.195), m.clay('#f2a09c', 0.7, 0), 0.0, (0.12, side * 0.30, 0), top=0.008, sides=16))
        parts.append(s.ball('muzzle', 0.072, (head[0] + side * 0.052, head[1] - 0.205, head[2] - 0.065), cream, (1.05, 0.75, 0.82), detail=20))
        at = (head[0] + side * 0.105, head[1] - 0.208, head[2] + 0.03)
        parts += eye(at, 0.043, (0.9, 0.6, 1.25)) if state == 'meow' else [arc((at[0], at[1] - 0.008, at[2] - 0.01), 0.10, '#4a2716', -0.75, 0.013)]
        for i in range(2):
            parts.append(s.tube('whisker', [(head[0] + side * 0.08, head[1] - 0.24, head[2] - 0.07), (head[0] + side * 0.29, head[1] - 0.22, head[2] - 0.085 + i * 0.05)], 0.005, cream))
        parts.append(s.ball('paw', 0.075, (-0.06 + side * 0.10, -0.27, 0.05), cream, (0.95, 1.25, 0.75), detail=20))
        parts.append(s.box('stripe', (0.022, 0.03, 0.085), (head[0] + side * 0.05, head[1] - 0.182, head[2] + 0.148), dark, 0.008, (-0.5, side * -0.14, 0)))
    parts.append(s.ball('nose', 0.026, (head[0], head[1] - 0.262, head[2] - 0.028), m.clay('#e8757a', 0.4, 0), (1.2, 0.8, 0.8), detail=14))
    if state == 'meow':
        parts.append(s.ball('mouth', 0.046, (head[0], head[1] - 0.225, head[2] - 0.135), m.clay('#7a2436', 0.6, 0), (0.95, 0.6, 1.1), detail=18))
    collar = s.ring('collar', 0.165, 0.030, (-0.07, -0.09, 0.535), m.clay('teal', 0.5, 0), (0.12, 0, 0))
    return parts + [collar, s.ball('bell', 0.042, (-0.08, -0.275, 0.505), m.metal('gold', 0.25), detail=18)]


def lazy_tail():
    """The cat's tail on days when it is only a tail: resting on the wall, a little wavy."""
    line = flow([(0, 0, 0.02), (0.22, -0.05, -0.03), (0.46, -0.10, 0.03), (0.70, -0.10, 0.10), (0.86, -0.08, 0.24)], 9)
    thick = [0.080 - 0.014 * i / len(line) for i in range(len(line))]
    thick[-4:] = [0.064, 0.056, 0.042, 0.018]
    tail = pipe('tail', line, thick, m.clay('#e0843a', 0.8, 0.2), 20)
    tail.data.materials.append(m.clay('cream', 0.8, 0.2))
    for polygon in tail.data.polygons:
        polygon.material_index = 1 if min(polygon.vertices) // 20 > len(line) - 8 else 0
    return [tail]


def owl_body():
    brown, light = m.clay('#8b6248', 0.8, 0.3), m.clay('#e7cda8', 0.8, 0.2)
    parts = [s.ball('body', 0.27, (0, 0, 0.29), brown, (1.0, 0.88, 1.12), detail=32), s.ball('belly', 0.22, (0, -0.075, 0.27), light, (0.92, 0.80, 1.10), detail=28)]
    for row in range(3):
        for i in range(3 - row % 2):
            parts.append(arc((-0.10 + i * 0.10 + (0.05 if row % 2 else 0), -0.262 + abs(i - 1) * 0.012, 0.36 - row * 0.085), 0.075, '#a97b56', -0.8, 0.010))
    for side in (-1, 1):
        parts.append(s.ball('wing', 0.21, (side * 0.235, 0.02, 0.29), m.clay('#6f4b38', 0.8, 0.3), (0.36, 0.72, 1.1), (0, side * 0.16, 0), detail=24))
        for toe in (-0.045, 0, 0.045):
            parts.append(s.ball('claw', 0.032, (side * 0.10 + toe, -0.17, 0.02), m.clay('mustard', 0.5, 0), (0.8, 1.5, 0.9), detail=12))
    return parts


def owl_head(turn=0.0, wink=False):
    """The neck is the pivot. Owls turn their heads further than anybody else."""
    brown, light = m.clay('#8b6248', 0.8, 0.3), m.clay('#f3dfc0', 0.8, 0.15)
    parts = [s.ball('head', 0.255, (0, 0, 0.13), brown, (1.12, 0.92, 0.84), detail=32)]
    for side in (-1, 1):
        parts.append(s.cylinder('tuft', 0.07, 0.17, (side * 0.19, -0.02, 0.32), brown, 0.0, (0, side * 0.42, 0), top=0.008, sides=16))
        parts.append(s.ball('disc', 0.135, (side * 0.115, -0.165, 0.145), light, (1, 0.52, 1.0), detail=26))
        if wink and side < 0:
            parts.append(arc((side * 0.115, -0.244, 0.135), 0.13, '#4a2f24', 0.8, 0.015))
        else:
            parts += eye((side * 0.112, -0.218, 0.15), 0.068, (1, 0.45, 1.05))
    parts.append(s.cylinder('beak', 0.042, 0.10, (0, -0.255, 0.085), m.clay('mustard', 0.4, 0), 0.0, (2.55, 0, 0), top=0.006, sides=14))
    whole = s.group('owl_head', parts)
    whole.rotation_euler = (0, 0, turn)
    return whole


def penguin(state='glide'):
    """On skates. Gliding to the right with open arms, or sitting on the ice and wondering what happened."""
    coat, white, orange = m.clay('#2c3a66', 0.55, 0.1), m.clay('#fbf3e4', 0.6, 0), m.clay('#f08a2c', 0.45, 0)
    parts = [s.ball('body', 0.285, (0, 0, 0.36), coat, (1.0, 0.92, 1.14), detail=32), s.ball('belly', 0.24, (0, -0.075, 0.335), white, (0.93, 0.87, 1.10), detail=28), s.ball('head', 0.215, (0, -0.02, 0.76), coat, (1.05, 0.98, 0.96), detail=30),
             s.cylinder('beak', 0.055, 0.13, (0, -0.255, 0.735), orange, 0.0, (math.pi / 2, 0, 0), top=0.012, sides=16)]
    for side in (-1, 1):
        parts.append(s.ball('face', 0.115, (side * 0.078, -0.125, 0.78), white, (0.95, 0.78, 1.10), detail=22))
        if state == 'glide':
            parts += eye((side * 0.088, -0.212, 0.80), 0.036)
            parts.append(pipe('wing', flow([(side * 0.22, 0, 0.50), (side * 0.40, -0.02, 0.50), (side * 0.52, -0.03, 0.60)], 5), [0.088, 0.088, 0.086, 0.083, 0.08, 0.076, 0.072, 0.066, 0.058, 0.046, 0.028], coat, 16))
            foot, tilt = (side * 0.13, -0.05 + side * 0.08, 0.085), 0.0
        else:
            parts.append(s.ring('dizzy', 0.03, 0.009, (side * 0.088, -0.222, 0.80), m.clay('ink', 0.3, 0), (math.pi / 2, 0, 0)))
            parts.append(pipe('wing', flow([(side * 0.22, 0, 0.48), (side * 0.38, -0.05, 0.30), (side * 0.44, -0.10, 0.10)], 5), [0.088, 0.088, 0.086, 0.083, 0.08, 0.076, 0.072, 0.066, 0.058, 0.046, 0.028], coat, 16))
            foot, tilt = (side * 0.19, -0.36, 0.20), -0.9
        shoe = [s.ball('boot', 0.095, (0, -0.02, 0.0), orange, (0.85, 1.35, 0.62), detail=20), s.box('blade', (0.02, 0.30, 0.04), (0, -0.02, -0.075), m.metal('#c4cfe6', 0.2), 0.008)]
        skate = s.group('skate', shoe, foot)
        skate.rotation_euler = (tilt, 0, 0)
        parts.append(skate)
    wool = m.clay('mustard', 0.85, 0.3)
    parts += [s.ring('scarf', 0.175, 0.058, (0, -0.01, 0.585), wool), pipe('end', flow([(0.05, 0.14, 0.58), (0.10, 0.36, 0.60), (0.08, 0.56, 0.52)], 6), 0.052, wool, 14),
              s.ball('hat', 0.185, (0, 0.0, 0.87), m.clay('berry', 0.85, 0.3), (1.05, 1.0, 0.78), detail=26), s.ring('brim', 0.178, 0.040, (0, -0.005, 0.865), m.clay('cream', 0.85, 0.3), (0.06, 0, 0)), s.ball('pompom', 0.062, (0, 0, 1.035), m.clay('cream', 0.85, 0.4), detail=16)]
    whole = s.group('penguin', parts, (0, 0, 0.0 if state == 'glide' else -0.06), 0.95 if state == 'glide' else 0.25)
    if state == 'glide':
        whole.rotation_euler = (0, 0.13, 0.95)
    return whole


def duck():
    """Lives on the pond when the swan is only a swan somewhere else. No long neck, a warm hat."""
    yellow, orange = m.clay('#f2c14e', 0.6, 0.1), m.clay('#ee7a24', 0.45, 0)
    parts = [melt([s.ball('body', 0.27, (0.06, 0, 0.17), yellow, (1.35, 0.95, 0.72), detail=30), s.ball('head', 0.19, (-0.20, -0.02, 0.44), yellow, (1.02, 0.96, 0.98), detail=28), s.cylinder('tail', 0.13, 0.24, (0.42, 0, 0.27), yellow, 0.0, (0, 0.85, 0), top=0.02, sides=18)], 0.02, 7)]
    parts += [s.ball('bill', 0.085, (-0.385, -0.05, 0.405), orange, (1.25, 0.95, 0.42), (0, 0, 0.2), detail=20), s.ball('wing', 0.18, (0.10, -0.215, 0.21), m.clay('#e0a838', 0.6, 0.1), (1.25, 0.35, 0.72), (0, -0.15, 0), detail=22)]
    parts += eye((-0.262, -0.175, 0.49), 0.034)
    return parts + [s.ball('hat', 0.155, (-0.17, -0.01, 0.56), m.clay('berry', 0.85, 0.3), (1.05, 1.02, 0.80), (0, 0.15, 0), detail=22), s.ring('brim', 0.150, 0.033, (-0.178, -0.01, 0.555), m.clay('cream', 0.85, 0.3), (0, 0.15, 0)), s.ball('pompom', 0.052, (-0.145, -0.01, 0.70), m.clay('cream', 0.85, 0.4), detail=14)]


def baker():
    """A bear with a white hat and something warm for everybody."""
    fur, light, white = m.clay('#8a5a3c', 0.8, 0.3), m.clay('#d9b48c', 0.8, 0.2), m.clay('#fff8ec', 0.7, 0.1)
    parts = [s.ball('body', 0.30, (0, 0.03, 0.30), fur, (1.02, 0.86, 1.12), detail=30), s.ball('apron', 0.27, (0, -0.045, 0.28), white, (0.90, 0.86, 1.10), detail=28), s.ball('head', 0.235, (0, -0.02, 0.76), fur, (1.10, 0.95, 0.94), detail=30),
             s.ball('snout', 0.115, (0, -0.215, 0.71), light, (1.08, 0.82, 0.80), detail=24), s.ball('nose', 0.040, (0, -0.305, 0.745), m.clay('ink', 0.25, 0), (1.3, 0.8, 0.85), detail=16), arc((0, -0.302, 0.675), 0.10, '#3a2219', -0.75, 0.010)]
    for side in (-1, 1):
        parts += [s.ball('ear', 0.082, (side * 0.205, 0.0, 0.93), fur, (1, 0.6, 1), detail=20), s.ball('inner', 0.05, (side * 0.205, -0.035, 0.93), light, (1, 0.5, 1), detail=16), s.ball('cheek', 0.05, (side * 0.17, -0.20, 0.70), m.clay('#e59a86', 0.8, 0), (1, 0.4, 0.8), detail=14)]
        parts += eye((side * 0.092, -0.222, 0.80), 0.036)
        parts += [pipe('arm', flow([(side * 0.24, 0.0, 0.46), (side * 0.33, -0.16, 0.36), (side * 0.22, -0.32, 0.38)], 5), 0.078, fur, 16), s.ball('paw', 0.082, (side * 0.21, -0.335, 0.385), fur, detail=18), s.ball('foot', 0.10, (side * 0.14, -0.13, 0.045), fur, (0.95, 1.4, 0.65), detail=18)]
    parts += [s.cylinder('band', 0.155, 0.10, (0, 0.0, 0.985), white, 0.02, sides=26)] + [s.ball('puff', 0.105, (math.cos(a) * 0.095, math.sin(a) * 0.075, 1.09), white, detail=20) for a in (i / 5 * math.tau for i in range(5))]
    parts.append(s.box('tray', (0.62, 0.30, 0.03), (0, -0.43, 0.41), m.metal('#aab4c8', 0.35), 0.012))
    for i, (x, y) in enumerate(((-0.19, -0.44), (0.0, -0.46), (0.19, -0.44), (-0.09, -0.36), (0.10, -0.36))):
        parts.append(s.ball('bun', 0.078, (x, y, 0.462), m.clay('#cf8640' if i % 2 else '#b9702f', 0.45, 0), (1, 1, 0.78), detail=18))
    return parts
