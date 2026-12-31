"""Cut-out pictures for Who Hid the New Year?

    bash tools/modeling/render.sh mice_sprites                                  all pictures, in full quality
    bash tools/modeling/render.sh mice_sprites only=cat,owl ppu=80 samples=10    a quick look at some of them
"""
import json
import os
import traceback

from kit import sprites
from models import mice_animals as animals
from models import mice_disguises as disguises
from models import mice_mouse as mouse
from models import mice_props as things
from models import mice_sevens as sevens

# Warm lamps shine from the front, the moon draws a cool line around everything.
sprites.LIGHTS['mice'] = dict(sky='#6277cf', strength=0.86, sun=('#ffd3a6', 2.5, (0.42, 0.74, -0.58)), rim=('#8fb0ff', 170))

# Seen a little from above, like the snow in front of the houses.
GROUND = {
    'swan': disguises.swan, 'duck': animals.duck,
    'ring': disguises.life_ring, 'skates': sevens.skates,
    'hockey': sevens.hockey_stick,
    'cane': sevens.candy_cane, 'ginger': sevens.gingerbread,
    'lamp': sevens.lamp, 'lamp_plain': sevens.straight_lamp,
    'sled': disguises.sled, 'gift_red': lambda: things.present('berry', 'cream'), 'gift_teal': lambda: things.present('teal', 'mustard'),
    'signpost': sevens.signpost,
    'penguin': animals.penguin, 'penguin_sit': lambda: animals.penguin('sit'),
    'baker': animals.baker, 'door': things.door,
    'mailbox': things.mailbox, 'mailbox_full': lambda: things.mailbox(True),
    'snowman': things.snowman_body, 'snowman_head': things.snowman_head, 'heap': things.snow_lump,
}
# Straight from the front, for everything that hangs or sits higher up.
HIGH = {
    'tail_two': disguises.cat_tail, 'tail': animals.lazy_tail, 'cat': animals.cat, 'cat_meow': lambda: animals.cat('meow'),
    'pipe': disguises.stove_pipe, 'chimney': sevens.plain_chimney,
    'doughnut': disguises.doughnut, 'cupcake': sevens.cupcake,
    'wreath': disguises.wreath, 'bells': sevens.bells,
    'tyre': disguises.tyre_swing, 'birdhouse': sevens.birdhouse,
    'owl': animals.owl_body, 'owl_head': animals.owl_head, 'owl_side': lambda: animals.owl_head(0.95), 'owl_wink': lambda: animals.owl_head(0, True),
    'bell': things.bell, 'letter': things.letter, 'sign': things.little_sign,
    'n2': lambda: things.digit('2'), 'n0': lambda: things.digit('0'), 'n7': lambda: things.digit('7'),
}
MICE = {
    'mouse_run1': lambda: mouse.run(0), 'mouse_run2': lambda: mouse.run(1), 'mouse_peek': mouse.peek, 'mouse_giggle': mouse.giggle,
    'mouse_squeak': mouse.squeak, 'mouse_cheer': mouse.cheer, 'mouse_flag': mouse.flag,
}
MOON = {'moon': things.moon, 'moon_awake': lambda: things.moon(True)}


def _careful(name, build):
    """One broken model must not stop the others."""
    def attempt():
        try:
            return build()
        except Exception:
            print('Error in', name, traceback.format_exc())
            from kit import shapes
            return shapes.ball('broken', 0.2)
    return attempt


def run(out, ppu='160', samples='64', only='', prefix='mice', exposure='0.32'):
    """`only` is a comma separated list of names. Positions of earlier pictures are kept."""
    wanted = [name for name in only.split(',') if name]
    path, known = f'{out}/{prefix}_anchors.json', {}
    if wanted and os.path.exists(path):
        with open(path, encoding='utf-8') as file:
            known = json.load(file)
    for builders, pitch, size in ((GROUND, 14.0, 1.0), (HIGH, 3.0, 1.0), (MICE, 9.0, 1.0), (MOON, 0.0, 0.5)):
        chosen = {name: _careful(name, build) for name, build in builders.items() if not wanted or name in wanted}
        if not chosen:
            continue
        sprites.shoot(out, prefix, chosen, ppu=float(ppu) * size, samples=int(samples), light='mice', pitch=pitch, margin=0.05, exposure=float(exposure))
        with open(path, encoding='utf-8') as file:
            known.update(json.load(file))
    with open(path, 'w', encoding='utf-8') as file:
        json.dump(known, file, indent=1)
