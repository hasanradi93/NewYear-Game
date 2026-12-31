"""The first thing a player sees: a tiny village below a golden 2027."""
import math
import random

from kit import materials as m
from kit import shapes as s
from kit import snow, stage
from models.village import buildings, nature, props

ROAD = [(1.6, -9.5), (0.9, -6.5), (-0.9, -4.2), (-0.7, -1.8), (0.9, 0.2), (0.7, 2.2), (-0.2, 4.2)]


def land(x, y):
    hill = 2.1 * math.exp(-((x / 6.2) ** 2) - ((y - 8.4) / 3.1) ** 2)
    sides = 0.09 * max(0.0, abs(x) - 3.2) ** 1.5
    bank = 0.055 * max(0.0, -y - 5.4) ** 1.7
    return hill + sides + bank + snow.height_field(x, y, 3.1, 0.35, 0.13)


def _road():
    points = []
    for (ax, ay), (bx, by) in zip(ROAD, ROAD[1:]):
        points += [(ax + (bx - ax) * t / 8, ay + (by - ay) * t / 8) for t in range(8)]
    smooth = points[:]
    for _ in range(6):
        smooth = [smooth[0]] + [tuple((a + 2 * b + c) / 4 for a, b, c in zip(smooth[i - 1], smooth[i], smooth[i + 1])) for i in range(1, len(smooth) - 1)] + [smooth[-1]]
    path = s.tube('road', [(x, y, land(x, y) - 0.19) for x, y in smooth], 0.42, m.clay('#a9bedd', 0.7))
    path.scale = (1, 1, 1)
    return smooth


def build():
    stage.reset()
    stage.gradient_sky([(0.0, '#ffab7c'), (0.035, '#d97f8f'), (0.075, '#5a58a8'), (0.13, '#22398a'), (0.4, '#122764'), (1.0, '#0c1a48')], 0.6, stars=7)
    snow.ground('land', (46, 34), 190, land, at=(0, 3, 0))
    _road()
    for x, y, r, h, seed in ((-13, 24, 9, 8.5, 1), (-3, 28, 9.5, 6.5, 2), (8, 26, 9, 8.0, 5), (17, 23, 8, 6.5, 4)):
        nature.mountain((x, y, 0.2), r, h, seed, m.snow('#a9bdea'))
    homes = [((-2.55, 0.9), 0.42, 1.0, 'cream', 'berry', 'pine'), ((2.75, 1.7), -0.42, 1.0, 'mint', 'berry_dark', 'berry'),
             ((-2.3, 4.3), 0.28, 0.92, 'coral', 'plum', 'teal'), ((2.35, 5.0), -0.25, 0.9, 'mustard', 'teal', 'berry'),
             ((-5.4, 2.7), 0.6, 1.02, 'sky', 'berry', 'mustard'), ((5.7, 3.3), -0.6, 1.02, 'rose', 'pine_dark', 'cream'),
             ((-8.0, 4.8), 0.7, 1.0, 'mustard', 'berry_dark', 'pine'), ((8.6, 5.2), -0.75, 1.0, 'cream', 'teal', 'berry')]
    for (x, y), rot, scale, wall, roof, door in homes:
        z = land(x, y) - 0.05
        buildings.house(at=(x, y, z), rot=rot, scale=scale, wall=wall, roof=roof, door=door)
        stage.lamp((x + math.sin(rot) * 1.2, y - math.cos(rot) * 1.25, z + 0.7), '#ff9d4a', 20, 0.25)
    props.year('2027', at=(0, 8.3, land(0, 8.3) - 0.14), size=3.15, depth=0.6)
    stage.lamp((-1.6, 6.6, land(0, 6.6) + 0.5), '#ffb45e', 110, 0.4)
    stage.lamp((1.6, 6.6, land(0, 6.6) + 0.5), '#ffb45e', 110, 0.4)
    nature.decorated_tree(at=(-0.75, 2.5, land(-0.75, 2.5)), height=2.35)
    stage.lamp((-0.5, 1.3, 1.0), '#ffc06a', 22, 0.4)
    for x, y in ((1.75, -1.4), (-1.95, -3.0), (1.9, 3.3)):
        props.street_lamp((x, y, land(x, y)), 1.25)
    rng = random.Random(11)
    for x, y, h in ((-4.2, -3.4, 2.7), (-5.6, -1.6, 2.4), (4.3, -2.7, 2.9), (5.9, -0.9, 2.5), (-3.6, -6.6, 2.2), (4.0, -6.2, 2.4), (-7.4, 0.4, 2.6), (7.6, 0.8, 2.6)):
        nature.pine(at=(x, y, land(x, y) - 0.05), height=h, seed=rng.randint(1, 999))
    for _ in range(46):
        side = rng.choice((-1, 1))
        x, y = side * rng.uniform(4.6, 15), rng.uniform(6.0, 15)
        nature.pine(at=(x, y, land(x, y) - 0.1), height=rng.uniform(1.5, 2.8), seed=rng.randint(1, 999), layers=3)
    props.fence((-3.3, -2.2, land(-3.3, -2.2)), (-1.5, -0.6, land(-1.5, -0.6)), 6)
    s.ball('moon', 1.15, (13.5, 60, 14.4), m.glow('#fff1cf', 2.6))
    stage.sun((-0.55, 0.75, -0.75), '#86a8ff', 1.25)
    stage.panel((-9, -13, 9), (0, 1, 1), 7, '#ffc9a3', 300)


def run(out, width='1200', height='900', samples='48', name='welcome'):
    build()
    stage.camera((0, -15.2, 5.0), (0, 2.6, 1.55), 38, focus=(0, 2.4, 1.2), fstop=0.35)
    stage.quality(int(width), int(height), int(samples), exposure=0.35)
    stage.finish(fog='#7d7cc0', fog_start=20, fog_depth=46, fog_amount=0.5, glare=0.45)
    stage.render(f'{out}/{name}.png')
