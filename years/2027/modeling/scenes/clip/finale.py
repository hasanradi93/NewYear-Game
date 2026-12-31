"""The family photo: everybody from the five games meets around a golden 2027.

bash tools/modeling/render.sh 2027/clip/finale view=clip samples=96     the last scene of the story clip
bash tools/modeling/render.sh 2027/clip/finale view=wide samples=96     the picture for links and posters
"""
import math
import random

import bpy
from mathutils import Vector

from kit import depth
from kit import materials as m
from kit import shapes as s
from kit import snow, stage
from models.box import fox as box_fox
from models.mice import mouse as mice_mouse
from models.snowman import character as snowman_character
from models.village import buildings, nature, props
from models.stars import camp as stars_camp, friends as stars_friends
from scenes.road import preview as road_preview

# In the clip everything stands above the middle: the lower third stays empty for the link sticker.
VIEWS = {
    'clip': dict(size=(1188, 2112), at=(0, -15.4, 3.5), target=(0, 0, 0.85), lens=47),
    'wide': dict(size=(1200, 630), at=(0, -13.2, 2.7), target=(0, 0, 1.72), lens=47),
}
STAGE_Y = 2.7


def land(x, y):
    hill = 0.95 * math.exp(-((x / 4.3) ** 4) - ((y - STAGE_Y) / 1.75) ** 2)
    sides = 0.05 * max(0.0, abs(x) - 3.6) ** 1.6
    return hill + sides + snow.height_field(x, y, 6.4, 0.4, 0.09) * min(1.0, max(0.2, abs(y + 4.5) / 3))


def on_land(x, y, lift=0.0):
    return (x, y, land(x, y) + lift)


def resting_place(left, right, y):
    """A flat spot on top of whatever stands there, so that a mouse can sit on a number."""
    bpy.context.view_layer.update()
    look = bpy.context.evaluated_depsgraph_get()
    spots = []
    for i in range(41):
        start = Vector((left + (right - left) * i / 40, y, 9))
        hit, place, *_ = bpy.context.scene.ray_cast(look, start, Vector((0, 0, -1)))
        if hit:
            spots.append(place)
    top = max(place.z for place in spots)
    flat = [place.x for place in spots if place.z > top - 0.07]
    return (sum(flat) / len(flat), y, top - 0.04)


def mouse(pose, at, turn):
    """A mouse keeps its head in a group of its own, so everything new is collected."""
    known = set(bpy.data.objects)
    pose()
    s.group('mouse', [part for part in bpy.data.objects if part not in known], at, turn, 0.56)


def heroes():
    """Scales are chosen by eye: a toy box, not a zoo."""
    snowman_character.whole(on_land(-2.18, -0.5, -0.06), 0.34, 0.1, 0.95, 0.35).scale = (0.46, 0.46, 0.46)
    box_fox.standing(on_land(-1.3, 0.15), 0.42, 1.2, tilt=0.12, happy=True)
    road_preview.car(on_land(2.06, -0.55, -0.02), math.pi + 0.62).scale = (0.43, 0.43, 0.43)
    mouse(mice_mouse.giggle, on_land(1.12, 0.1), -0.4)
    mouse(mice_mouse.cheer, resting_place(-2.7, -1.5, STAGE_Y), 0.25)
    mouse(mice_mouse.flag, resting_place(1.5, 2.7, STAGE_Y), -0.2)


def audience():
    """Two friends and their dog watch from the log. We sit behind them."""
    seat, y = 0.335, -3.1
    ground = land(0, y)
    stars_camp.log_seat((-0.05, y, ground))
    stars_friends.body((-0.42, y, ground + seat), 'teal', 'mustard', 'cream', 'berry', scale=0.95)
    stars_friends.head((-0.42, y, ground + seat + 0.6), 'berry', 'cream', 'wood_dark', look=(12, 6), scale=0.95)
    stars_friends.body((0.24, y, ground + seat), 'coral', 'mint', 'cream', 'mustard', scale=0.86, tail=-1)
    stars_friends.head((0.24, y, ground + seat + 0.54), 'mustard', 'cream', 'wood', look=(14, -8), scale=0.86)
    stars_friends.dog((0.98, y - 0.05, land(0.98, y)), scale=0.9)


def village():
    homes = (((-4.35, 4.9), 0.5, 1.3, 'cream', 'berry', 'pine'), ((4.45, 5.0), -0.5, 1.3, 'mint', 'berry_dark', 'berry'),
             ((-6.9, 7.2), 0.55, 1.3, 'mustard', 'teal', 'berry'), ((7.1, 7.4), -0.55, 1.3, 'rose', 'plum', 'cream'), ((-8.6, 4.4), 0.7, 1.2, 'coral', 'plum', 'teal'), ((8.8, 4.6), -0.7, 1.2, 'sky', 'berry', 'mustard'))
    for (x, y), turn, scale, wall, roof, door in homes:
        buildings.house(at=on_land(x, y, -0.05), rot=turn, scale=scale, wall=wall, roof=roof, door=door)
        stage.lamp((x + math.sin(turn) * 1.4, y - math.cos(turn) * 1.5, land(x, y) + 0.9), '#ff9d4a', 34, 0.3)
    nature.decorated_tree(at=on_land(-3.15, 7.4), height=3.3)
    nature.decorated_tree(at=on_land(3.4, 7.9), height=2.9, seed=9)
    rng = random.Random(5)
    for x, y, tall in ((-4.3, 0.9, 2.3), (4.4, 1.0, 2.5), (-5.4, -0.9, 2.9), (5.5, -0.8, 2.8)):
        nature.pine(at=on_land(x, y, -0.05), height=tall, seed=rng.randint(1, 999))
    for _ in range(46):
        x, y = rng.uniform(-14, 14), rng.uniform(10.5, 17)
        nature.pine(at=on_land(x, y, -0.1), height=rng.uniform(1.7, 2.9), seed=rng.randint(1, 999), layers=3)
    for x, y, r, h, seed in ((-13, 29, 10, 7.6, 1), (-2, 33, 10, 5.4, 2), (9, 31, 10, 7.8, 5), (19, 28, 9, 7, 4), (-23, 29, 10, 8, 3)):
        nature.mountain((x, y, 0), r, h, seed, m.snow('#8fa6e6'))
    for x, y in ((-3.05, 1.15), (3.1, 1.2)):
        props.street_lamp(on_land(x, y), 1.5)


def build():
    stage.reset()
    stage.gradient_sky([(0.0, '#8a6fb4'), (0.05, '#4b4f9f'), (0.12, '#22398a'), (0.35, '#122764'), (1.0, '#0b1742')], 0.4, stars=3)
    snow.ground('land', (46, 38), 210, land, at=(0, 4, 0))
    village()
    props.year('2027', at=on_land(0, STAGE_Y, -0.14), size=3.6, depth=0.72, snow_depth=0.17)
    for x in (-2.1, -0.7, 0.7, 2.1):
        stage.lamp((x, STAGE_Y - 1.25, land(x, STAGE_Y - 1.25) + 0.4), '#ffb45e', 52, 0.35)
    heroes()
    audience()
    for x, y, paper, ribbon, size, turn in ((-2.75, -1.35, 'teal', 'gold', 0.95, 0.4), (-2.35, -1.75, 'berry', 'cream', 0.7, -0.2), (2.62, -1.65, 'mustard', 'berry', 0.85, 0.3)):
        props.gift(on_land(x, y), paper=paper, ribbon=ribbon, rot=turn, scale=size)
    stage.sun((-0.5, 0.75, -0.8), '#8fb0ff', 1.3)
    stage.panel((-6, -11, 8), (0, 0, 1.2), 6, '#ffcfa6', 380)
    stage.panel((7, -8, 5), (0, 0, 1.0), 5, '#a9c2ff', 170)


def run(out, view='clip', scale='1', samples='64'):
    look = VIEWS[view]
    build()
    stage.camera(look['at'], look['target'], look['lens'], focus=(0, 0.4, 1.4), fstop=0.8)
    stage.quality(int(look['size'][0] * float(scale)), int(look['size'][1] * float(scale)), int(samples), exposure=0.4)
    stage.finish(fog='#4c56a6', fog_start=19, fog_depth=40, fog_amount=0.45, glare=0.5)
    depth.save(out, f'clip_{view}_depth', near=8.0)
    stage.render(f'{out}/clip_{view}.png')
