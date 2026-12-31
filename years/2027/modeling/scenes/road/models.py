"""Exports the game models of Home Before Midnight.

bash tools/modeling/render.sh 2027/road/models only=car
node tools/modeling/pack-models.mjs years/2027/games/winter-road-trip/assets road_car.glb
"""
from kit import export, snow, stage
from kit import shapes as s
from models.road import export as road_export


def _car():
    from models.road import car as road_car, riders as road_riders
    return {
        'body': export.Part(road_car.body()),
        'wheel': export.Part(road_car.wheel()),
        'gift': export.Part(road_riders.gift()),
        'hat': export.Part(road_riders.snow_hat(), keep=0.5),
        'dog': export.Part(road_riders.dog_head()),
        'ear': export.Part(road_riders.dog_ear()),
        'scarf': export.Part(road_riders.scarf_tail()),
    }


def _woods():
    from models.road import woods as w
    return {
        'pine_a': export.Part(w.pine(6.6, 4, 0.36, 1)),
        'pine_b': export.Part(w.pine(8.0, 5, 0.29, 2)),
        'pine_c': export.Part(w.pine(4.2, 3, 0.42, 3, teeth=7)),
        'party_tree': export.Part(w.party_tree()),
        'lantern': export.Part(w.lantern()),
        'lamp': export.Part(w.street_lamp()),
        'fence': export.Part(w.fence()),
    }


def _folk():
    from models.road import folk as f
    return {
        'snowman': export.Part(f.snowman_body()),
        'snowman_head': export.Part(f.snowman_head()),
        'penguin': export.Part(f.penguin()),
        'wing': export.Part(f.wing()),
        'person': export.Part(f.person()),
        'surprise': export.Part(f.surprise()),
        'heap': export.Part(f.heap()),
        'ramp': export.Part(f.ramp()),
        'star': export.Part(f.gold_star()),
    }


def _village():
    from models.road import village as v
    return {
        'cottage': export.Part(v.cottage()),
        'tall_house': export.Part(v.tall_house()),
        'wide_house': export.Part(v.wide_house()),
        'clock_tower': export.Part(v.clock_tower()),
        'gate': export.Part(v.gate()),
        'garland': export.Part(v.garland()),
    }


def _home():
    from models.road import home as h
    return {
        'home': export.Part(h.house()),
        'door': export.Part(h.door()),
        'letter_box': export.Part(h.letter_box()),
    }


LEAN = dict(bevel=1, round=12, tube=1, sides=12)
SETS = {
    'folk': (_folk, LEAN, 2.4, dict(distance=0.7)),
    'village': (_village, LEAN, 2.2, dict(distance=1.6, ground=0.02, floor=True, front=True)),
    'home': (_home, LEAN, 2.2, dict(distance=1.6, ground=0.02, floor=True, front=True)),
    'woods': (_woods, LEAN, 2.4, dict(distance=1.1, ground=0.02, floor=True)),
    'car': (_car, dict(bevel=1, round=14, tube=1, sides=16), 2.2, dict(distance=0.9)),
}


def run(out, only='', samples='48'):
    for name in (only.split(',') if only else SETS):
        build, detail, coarse, options = SETS[name]
        stage.reset()
        s.lighten(**detail)
        snow.COARSE['snow'] = coarse
        road_export.save(f'{out}/road_{name}.glb', build(), samples=int(samples), **options)
