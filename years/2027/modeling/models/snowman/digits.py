"""The year in the sky: digits pressed together from snowballs."""
import math
import random

from kit import materials as m
from kit import shapes as s
from kit.bodies import melt
from models.snowman import forms as f

# Centre lines, about 1.0 wide and 1.7 high.
LINES = {
    '2': [(-0.46, 1.36), (-0.36, 1.62), (-0.05, 1.76), (0.30, 1.66), (0.45, 1.36), (0.34, 1.02), (0.02, 0.66), (-0.30, 0.34), (-0.48, 0.10), (-0.10, 0.07), (0.22, 0.09), (0.52, 0.07)],
    '0': [(math.sin(i / 16 * math.tau) * 0.44, 0.92 + math.cos(i / 16 * math.tau) * 0.82) for i in range(17)],
    '7': [(-0.50, 1.72), (-0.15, 1.74), (0.18, 1.72), (0.50, 1.74), (0.36, 1.30), (0.16, 0.88), (0.00, 0.46), (-0.10, 0.08)],
}


def digit(name):
    """A row of snowballs of different sizes that grew into one soft body."""
    rng = random.Random(ord(name))
    line = s.flow([(x, 0, z) for x, z in LINES[name]], 12)
    parts, last, gap = [], None, 0.0
    for point in line:
        if last is not None and (point - last).length < gap:
            continue
        last, gap = point, rng.uniform(0.10, 0.23)
        radius = 0.235 + rng.uniform(-0.035, 0.040)
        at = (point.x + rng.uniform(-0.025, 0.025), rng.uniform(-0.04, 0.04), point.z + rng.uniform(-0.025, 0.025))
        parts.append(f.packed('ball', radius, at, (1, 1, 1), rng.uniform(0, 90), 0.14, m.snow('#ffffff'), 28))
    # A little fresh snow on top of the upper line.
    top = max(p.z for p in line)
    for point in line[::5]:
        if point.z > top - 0.22:
            parts.append(s.ball('cap', 0.15, (point.x, -0.02, point.z + 0.15), m.snow('#ffffff'), (1.35, 1.1, 0.62), detail=24))
    return [melt(parts, 0.022, 9)]
