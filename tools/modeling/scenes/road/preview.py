"""Quick looks at the road trip models while building them: bash tools/modeling/render.sh road/preview what=car"""
from kit import materials as m
from kit import shapes as s
from kit import snow, stage


def put(parts, at=(0, 0, 0), rot=0.0, scale=1.0):
    return s.group('set', [part for part in parts if part], at, rot, scale)


def car(at=(0, 0, 0), rot=0.0, hat=False, lean=0.0, sway=0.0, wind=0.75, dog=0.0):
    """The complete car as it stands in the game. `lean` rolls the body, `sway` tips the gift, `wind` lifts the ears."""
    from models.road import car as road_car, riders as road_riders
    handle = put([], at, rot)
    shell = put(road_car.body())
    shell.rotation_euler = (0, lean, 0)
    cargo = put(road_riders.gift() + (road_riders.snow_hat() if hat else []), (0, -0.36, 1.9))
    cargo.rotation_euler = (0, lean + sway, 0)
    head = put(road_riders.dog_head(), (-0.98, 0.02, 1.5), dog)
    head.rotation_euler = (0, -0.2, dog)
    tail = put(road_riders.scarf_tail(), (-0.1, -0.2, -0.14))
    extras = [shell, cargo, head] + [put(road_car.wheel(), spot) for spot in road_car.WHEELS]
    for side in (-1, 1):
        ear = put(road_riders.dog_ear(), (side * 0.2, 0.0, 0.28))
        ear.scale = (side, 1, 1)
        ear.rotation_euler = (-wind, side * -0.35 * wind, 0)
        ear.parent = head
    tail.parent = head
    for extra in extras:
        extra.parent = handle
    return handle


def run(out, what='car', width='960', height='540', samples='24', turn='0', **options):
    stage.reset()
    stage.gradient_sky([(0.0, '#ffab7c'), (0.05, '#d97f8f'), (0.2, '#5a58a8'), (1.0, '#2c4391')], 0.8)
    snow.ground('land', (40, 40), 40, lambda x, y: 0.0)
    if what == 'car':
        car((-2.6, 0, 0), 2.5 + float(turn))
        car((2.0, 0, 0), 0.35 + float(turn), hat=options.get('hat') == '1')
        stage.camera((0, -9, 3.6), (-0.1, 0, 1.6), 40)
    stage.sun((-0.55, 0.75, -0.75), '#86a8ff', 1.25)
    stage.panel((-6, -9, 7), (0, 0, 1), 5, '#ffc9a3', 700)
    stage.quality(int(width), int(height), int(samples), exposure=0.3)
    stage.render(f'{out}/road_preview.png')
