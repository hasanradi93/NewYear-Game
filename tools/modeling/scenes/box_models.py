"""Exports the game models of The Secret Winter Box.

bash tools/modeling/render.sh box_models only=tiles
node tools/modeling/pack-models.mjs years/2027/games/secret-winter-box/assets box_tiles.glb
"""
from kit import shapes as s
from kit import snow, stage
from models import box_export
from models.box_export import Part


def _tiles():
    from models import box_garden, box_tiles
    parts = {name: Part(box_tiles.tile(name)) for name in box_tiles.ARMS}
    parts.update({name: Part(build()) for name, build in box_garden.GARDEN.items()})
    return parts


def _case():
    from models import box_case, box_lid
    return {'box': Part(box_case.box(back=False)), 'lid': Part(box_lid.lid()), 'emblem': Part(box_lid.emblem())}


def _fox():
    from models import box_fox as fox
    return {'body': Part(fox.body()), 'head': Part(fox.head()), 'ear': Part(fox.ear()), 'leg': Part(fox.leg()), 'tail': Part(fox.tail()),
            'eyes': Part(fox.eyes()), 'joy': Part(fox.joy()), 'lamp': Part(fox.lantern())}


def _gift():
    from models import box_gift as gift
    return {'gift': Part(gift.body()), 'cover': Part(gift.cover()), 'bow': Part(gift.bow()), 'year': Part(gift.year(), keep=0.5),
            'firefly': Part(gift.firefly()), 'wing': Part(gift.wing())}


LEAN = dict(bevel=1, round=16, tube=1, sides=14)
SETS = {
    'tiles': (_tiles, LEAN, dict(distance=0.34, boost=1.2)),
    'case': (_case, LEAN, dict(distance=0.7, boost=1.15)),
    'fox': (_fox, dict(bevel=1, round=20, tube=1, sides=14), dict(distance=0.22, boost=1.25)),
    'gift': (_gift, LEAN, dict(distance=0.25, boost=1.2)),
}


def run(out, only='', samples='48'):
    for name in (only.split(',') if only else SETS):
        build, detail, options = SETS[name]
        stage.reset()
        s.lighten(**detail)
        snow.COARSE['snow'] = 2.4
        box_export.save(f'{out}/box_{name}.glb', build(), samples=int(samples), **options)
