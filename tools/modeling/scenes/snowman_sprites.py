"""Cut-out pictures for Wake the Snowman.

    bash tools/modeling/render.sh snowman_sprites                 all pictures, in full quality
    bash tools/modeling/render.sh snowman_sprites only=hat ppu=90 samples=12   a quick look at one
"""
import json
import os

import bpy

from kit import sprites, stage
from models import snowman_animals as animals
from models import snowman_character as him
from models import snowman_clothes as clothes
from models import snowman_digits as digits
from models import snowman_pals as pals

# The sun of this game stands low on the left, as in the snow and in the background.
SUN = (0.80, 0.50, -0.52)
sprites.LIGHTS['snowman'] = dict(sky='#a4bfff', strength=0.95, sun=('#ffd9a4', 4.3, SUN), rim=('#ffc08c', 80))
sprites.LIGHTS['snowman_snow'] = dict(sky='#b0c6ff', strength=0.92, sun=('#ffdcaa', 3.25, SUN), rim=('#ffc08c', 60))
# White snow and coloured wool need their own light and film to look right side by side.
SNOWY = ('body', 'head', 'heap', 'snowball', 'crumb1', 'crumb2', 'crumb3', 'two', 'zero', 'seven')
FILM = {True: ('Standard', 'None', -0.20), False: ('AgX', 'AgX - Punchy', 0.32)}
_quality = stage.quality


def _use_film(snowy):
    def quality(*args, **options):
        _quality(*args, **options)
        view = bpy.context.scene.view_settings
        view.view_transform, view.look, view.exposure = FILM[snowy]
    stage.quality = quality

# Seen from the front, like the snowman himself.
FRONT = {
    'body': him.body,
    'head': him.head,
    'heap': him.heap,
    'arm': him.arm,
    'brow': him.brow,
    'nose': lambda: clothes.carrot((0, 0, 0), (0, 0.16, -1.05), 0.88, 0.165),
    'hat': lambda: clothes.hat(size=0.98),
    'wrap': lambda: clothes.scarf_wrap(radius=0.68),
    'tail': clothes.scarf_tail,
    'mitten': lambda: clothes.mitten(size=0.92),
    'button': lambda: clothes.button(radius=0.155),
    'robin': lambda: pals.bird('sit'),
    'robin_up': lambda: pals.bird('up'),
    'robin_down': lambda: pals.bird('down'),
    'blue_up': lambda: pals.bird('up', pals.BLUEBIRD),
    'blue_down': lambda: pals.bird('down', pals.BLUEBIRD),
    'snowball': pals.snowball,
    'crumb1': lambda: pals.crumb(1),
    'crumb2': lambda: pals.crumb(2),
    'crumb3': lambda: pals.crumb(3),
    'two': lambda: digits.digit('2'),
    'zero': lambda: digits.digit('0'),
    'seven': lambda: digits.digit('7'),
}

# Seen from higher up, because they lie or sit on the slope.
SLOPE = {
    'carrot': lambda: clothes.carrot((-0.36, 0.06, 0.16), (0, 0.05, -0.42), 1.10, 0.20, True),
    'tophat': lambda: clothes.hat((0, 0, 0.12), (0.10, 0.32, 0.25), 0.92),
    'scarf': clothes.scarf_lying,
    'mittens': clothes.mittens_lying,
    'buttons': clothes.buttons_lying,
    'brush': clothes.hand_brush,
    'hog_sleep': animals.hedgehog,
    'hog_yawn': lambda: animals.hedgehog('yawn'),
    'hog_ball': animals.hedgehog_ball,
    'cup': animals.teacup,
    'mouse': animals.mouse,
    'frog': animals.frog,
    'frog_croak': lambda: animals.frog('croak'),
    'mole': pals.mole,
    'mole_squint': lambda: pals.mole('squint'),
    'molehill': pals.molehill,
    'fish': pals.fish,
    'fish_puff': lambda: pals.fish('puff'),
    'pond': pals.pond,
}


def run(out, ppu='200', samples='64', only='', prefix='snowman'):
    """`only` is a comma separated list of names. Positions of earlier pictures are kept."""
    wanted = [name for name in only.split(',') if name]
    known = {}
    path = f'{out}/{prefix}_anchors.json'
    if wanted and os.path.exists(path):
        with open(path, encoding='utf-8') as file:
            known = json.load(file)
    for builders, pitch, snowy in ((FRONT, 7.0, True), (FRONT, 7.0, False), (SLOPE, 32.0, False)):
        chosen = {name: build for name, build in builders.items() if (not wanted or name in wanted) and (name in SNOWY) == snowy}
        if not chosen:
            continue
        _use_film(snowy)
        sprites.shoot(out, prefix, chosen, ppu=float(ppu), samples=int(samples), light='snowman_snow' if snowy else 'snowman', pitch=pitch, margin=0.06)
        with open(path, encoding='utf-8') as file:
            known.update(json.load(file))
    with open(path, 'w', encoding='utf-8') as file:
        json.dump(known, file, indent=1)
