"""Two friends on a log and their dog, seen from behind while they look at the sky (The Song of the Stars)."""
import math
import random

from mathutils import Vector

from kit import materials as m
from kit import shapes as s

SKIN = '#e9b48f'


def _fluff(name, at, radius, material, count=34, seed=3, puff=0.42):
    """A soft woolly ball."""
    rng = random.Random(seed)
    parts = [s.ball(name, radius * 0.86, at, material, detail=16)]
    for i in range(count):
        z = 1 - 2 * (i + 0.5) / count
        a = i * 2.39996
        r = math.sqrt(1 - z * z)
        spot = Vector((math.cos(a) * r, math.sin(a) * r, z)) * radius * rng.uniform(0.68, 0.82)
        parts.append(s.ball(name, radius * puff * rng.uniform(0.85, 1.15), Vector(at) + spot, material, detail=10))
    return parts


def _knitted_hat(z, colour, trim, radius=0.262):
    """A warm hat with ribs, a thick rim and a woolly pompom."""
    wool = m.clay(colour, 0.85, 0.3)
    parts = [s.ball('hat', radius, (0, 0, z), wool, (1, 1, 1.02))]
    for i in range(20):
        a = i / 20 * math.tau
        points = []
        for step in range(8):
            t = math.radians(4 + step * 11)
            r = (radius + 0.004) * math.cos(t)
            points.append((math.cos(a) * r, math.sin(a) * r, z + (radius * 1.02 + 0.004) * math.sin(t)))
        parts.append(s.tube('rib', points, 0.016, wool, sides=3))
    band = m.clay(trim, 0.85, 0.3)
    parts.append(s.ring('rim', radius * 0.97, 0.056, (0, 0, z + 0.005), band))
    for i in range(40):
        a = i / 40 * math.tau
        rib = [(math.cos(a) * (radius * 0.97 + out), math.sin(a) * (radius * 0.97 + out), z + up) for up, out in ((-0.036, 0.034), (0.005, 0.05), (0.046, 0.034))]
        parts.append(s.tube('rim_rib', rib, 0.0125, band, sides=3))
    return parts + _fluff('pompom', (0, 0, z + radius * 1.02 + 0.075), 0.1, band)


def _braid(side, colour, ribbon):
    hair = m.clay(colour, 0.5, 0.2)
    parts = []
    for i in range(5):
        parts.append(s.ball('braid', 0.062 - i * 0.005, (side * (0.185 + i * 0.012), -0.13 - i * 0.012, 0.1 - i * 0.072), hair, (1, 0.85, 0.82), detail=14))
    parts.append(s.ball('ribbon', 0.034, (side * 0.246, -0.19, -0.232), m.clay(ribbon, 0.4), (1.3, 1, 0.7), detail=12))
    parts.append(s.ball('end', 0.036, (side * 0.25, -0.192, -0.285), hair, (0.8, 0.8, 1.4), detail=12))
    return parts


def head(at, hat, trim, hair, ribbon=None, look=(16, 0), scale=1.0):
    """Big round head with a hat. `look` tips the head back and turns it, in degrees. The neck is the pivot."""
    parts = [s.ball('hair', 0.25, (0, -0.005, 0.2), m.clay(hair, 0.5, 0.2), (1, 0.97, 0.94)),
             s.ball('face', 0.236, (0, 0.035, 0.185), m.clay(SKIN, 0.55, 0), (1, 0.96, 0.92))]
    for side in (-1, 1):
        parts.append(s.ball('ear', 0.05, (side * 0.243, 0.015, 0.175), m.clay(SKIN, 0.55, 0), (0.55, 0.8, 1.1), detail=14))
        if ribbon:
            parts += _braid(side, hair, ribbon)
    parts += _knitted_hat(0.262, hat, trim)
    handle = s.group('head', parts, at, 0, scale)
    handle.rotation_euler = (math.radians(look[0]), 0, math.radians(look[1]))
    return handle


def _sleeve(points, coat, mitten, thickness=0.088):
    """A padded arm with a mitten at the end."""
    cloth = m.clay(coat, 0.6, 0.1)
    path = [Vector(p) for p in points]
    parts = []
    count = 5
    for i in range(count):
        t = i / (count - 1) * (len(path) - 1)
        a = path[min(int(t), len(path) - 2)]
        b = path[min(int(t) + 1, len(path) - 1)]
        spot = a.lerp(b, t - min(int(t), len(path) - 2))
        parts.append(s.ball('sleeve', thickness * (1.06 - i * 0.03), spot, cloth, detail=18))
    parts.append(s.tube('arm', points, thickness * 0.9, cloth))
    along = (path[-1] - path[-2]).normalized()
    wool = m.clay(mitten, 0.85, 0.3)
    parts.append(s.ball('cuff', thickness * 0.86, path[-1] + along * 0.045, wool, (1, 1, 0.8), detail=16))
    parts.append(s.ball('mitten', thickness * 0.82, path[-1] + along * 0.115, wool, (1, 1, 1.1), detail=18))
    return parts


def body(at, coat, scarf, stripe, mitten, left=True, right=True, tail=1, scale=1.0, lean=0.0):
    """A padded winter coat on the log, with a long striped scarf over the back."""
    cloth = m.clay(coat, 0.6, 0.1)
    parts = []
    for z, r, tall in ((0.07, 0.3, 0.42), (0.2, 0.298, 0.42), (0.33, 0.274, 0.42), (0.445, 0.226, 0.4)):
        parts.append(s.ball('coat', r, (0, 0, z), cloth, (1, 0.86, tall)))
    for side, wanted in ((-1, left), (1, right)):
        if wanted:
            parts += _sleeve([(side * 0.215, 0.0, 0.42), (side * 0.315, 0.05, 0.25), (side * 0.27, 0.23, 0.12)], coat, mitten)
        parts.append(s.tube('leg', [(side * 0.12, 0.1, 0.03), (side * 0.14, 0.46, 0.02), (side * 0.15, 0.52, -0.24)], 0.092, m.clay('ink', 0.7)))
        parts.append(s.ball('boot', 0.1, (side * 0.15, 0.57, -0.26), m.clay('wood_dark', 0.5), (0.95, 1.5, 0.8), detail=16))
    wool, other = m.clay(scarf, 0.85, 0.3), m.clay(stripe, 0.85, 0.3)
    parts.append(s.ring('scarf', 0.158, 0.068, (0, 0.0, 0.53), wool))
    # Fills the scarf, so there is no dark hole when the head leans to the side.
    parts.append(s.ball('neck', 0.13, (0, 0, 0.545), wool, (1, 1, 0.5)))
    parts.append(s.ring('scarf', 0.166, 0.056, (0, -0.01, 0.468), wool, (0.12, 0.08, 0)))
    x, z = tail * 0.09, 0.44
    for i in range(6):
        slope = 0.12 + i * 0.035
        parts.append(s.box('scarf_tail', (0.125, 0.04, 0.074), (x + tail * i * 0.007, -0.225 - 0.012 * math.sin(i * 0.8) - i * 0.013, z - i * 0.07),
                           other if i % 3 == 1 else wool, 0.016, (-slope, tail * 0.06, 0)))
    for i in range(4):
        fx = x + tail * 0.045 + (i - 1.5) * 0.031
        parts.append(s.tube('fringe', [(fx, -0.302, z - 0.385), (fx + 0.004, -0.312, z - 0.45)], 0.01, other, sides=3))
    handle = s.group('body', parts, at, 0, scale)
    handle.rotation_euler = (0, math.radians(lean), 0)
    return handle


def pointing_arm(at, coat, mitten, scale=1.0):
    """The arm that shows the stars. It points straight up here, the game turns it around the shoulder."""
    parts = _sleeve([(0, 0, 0), (0.012, 0, 0.16), (0, 0, 0.32)], coat, mitten)
    wool = m.clay(mitten, 0.85, 0.3)
    parts.append(s.ball('thumb', 0.032, (-0.062, -0.01, 0.4), wool, (0.9, 0.9, 1.5), (0, -0.5, 0), detail=12))
    return s.group('arm', parts, at, 0, scale)


def dog(at, fur='#c5803c', light='#f4e2c4', scarf='berry', scale=1.0, look=(12, 38)):
    """A sitting puppy from behind. Returns body, head and tail as separate groups."""
    coat, cream = m.clay(fur, 0.8, 0.25), m.clay(light, 0.8, 0.25)
    x, y, z = at
    parts = [s.ball('trunk', 0.215, (0, 0.02, 0.27), coat, (0.92, 0.95, 1.25)), s.ball('chest', 0.17, (0, 0.12, 0.33), cream, (0.9, 0.8, 1.15))]
    for side in (-1, 1):
        parts.append(s.ball('hip', 0.155, (side * 0.13, -0.01, 0.135), coat, (0.82, 1.15, 0.92)))
        parts.append(s.ball('paw', 0.06, (side * 0.17, 0.17, 0.04), cream, (0.9, 1.5, 0.7), detail=14))
        parts.append(s.tube('front_leg', [(side * 0.08, 0.17, 0.3), (side * 0.085, 0.2, 0.05)], 0.05, coat))
    parts.append(s.ring('collar', 0.137, 0.047, (0, 0.03, 0.5), m.clay(scarf, 0.8, 0.3)))
    parts.append(s.box('knot', (0.1, 0.05, 0.15), (0.05, -0.15, 0.42), m.clay(scarf, 0.8, 0.3), 0.02, (-0.2, 0.25, 0)))
    trunk = s.group('dog', parts, at, 0, scale)

    parts = [s.ball('skull', 0.178, (0, 0, 0.14), coat, (1.02, 0.98, 0.94)), s.ball('cheeks', 0.142, (0, 0.075, 0.1), cream, (1.08, 0.9, 0.82)),
             s.ball('snout', 0.082, (0, 0.215, 0.085), cream, (0.9, 1.2, 0.78)), s.ball('nose', 0.032, (0, 0.305, 0.108), m.clay('ink', 0.3, 0), (1.2, 0.8, 0.85), detail=12)]
    for side in (-1, 1):
        ear = s.ball('ear', 0.092, (side * 0.142, 0.0, 0.255), m.clay('#8a5226', 0.8, 0.25), (0.36, 0.72, 1.18), (0.12, side * 0.62, 0), detail=16)
        parts.append(ear)
    skull = s.group('dog_head', parts, (x, y + 0.03 * scale, z + 0.53 * scale), 0, scale)
    skull.rotation_euler = (math.radians(look[0]), 0, math.radians(look[1]))

    curve = [Vector(p) for p in ((0, 0, 0), (0.06, -0.09, 0.02), (0.13, -0.125, 0.09), (0.172, -0.13, 0.19), (0.165, -0.115, 0.29), (0.115, -0.095, 0.36))]
    parts = []
    for i in range(26):
        t = i / 25
        step = min(int(t * 5), 4)
        a, b, c, d = curve[max(step - 1, 0)], curve[step], curve[step + 1], curve[min(step + 2, 5)]
        u = t * 5 - step
        spot = 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)
        parts.append(s.ball('tail_fur', 0.044 + 0.034 * math.sin(min(t * 1.18, 1) ** 0.8 * math.pi * 0.86), spot, cream if t > 0.7 else coat, detail=18))
    tail = s.group('tail', parts, (x, y - 0.17 * scale, z + 0.1 * scale), 0, scale)
    return trunk, skull, tail
