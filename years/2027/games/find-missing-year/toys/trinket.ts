import { easeOutElastic, linear } from '@shared/animations/easing';
import { TAU } from '@shared/utilities/math';
import { PIXELS_PER_METRE, type Sprite } from '../village/pictures';
import { mark, type MarkName } from '../village/places';
import { hit, type Thing, type World } from '../village/world';

export interface TrinketLook {
  sprite: Sprite;
  place: MarkName;
  near: number;
  /** The middle for the finger, in metres from the place. */
  middle: readonly [number, number];
  wide: number;
  tall: number;
  scale?: number;
  /** Shift of the picture itself, in metres. */
  shift?: readonly [number, number];
  hangs?: boolean;
  /** What else happens after a tap. */
  answer(x: number, y: number, size: number): void;
}

/** Anything that hops on the snow or swings on its rope when somebody taps it. */
export function createTrinket(world: World, look: TrinketLook): Thing {
  const place = mark(look.place);
  const size = place.size * (look.scale ?? 1);
  const x = place.x + (look.shift?.[0] ?? 0) * place.size;
  const y = place.y + (look.shift?.[1] ?? 0) * place.size;
  const middle = { x: x + look.middle[0] * size, y: y + look.middle[1] * size };
  let hop = 0;
  let squash = 0;
  let swing = 99;
  let turns = 0;

  const jump = async (): Promise<void> => {
    const mine = turns;
    await world.timeline.play(0.36, (t) => {
      if (mine !== turns) return;
      hop = Math.sin(t * Math.PI);
      squash = Math.sin(t * TAU) * -0.1;
    }, linear);
    if (mine !== turns) return;
    world.glitter.puff(x, y, size * 0.26, 5);
    await world.timeline.play(0.5, (t) => { if (mine === turns) squash = (1 - t) * 0.16; }, easeOutElastic);
  };

  return {
    near: look.near,
    touch: (px, py) => hit(px, py, middle, look.wide * size, look.tall * size, world.camera.reach),
    tap() {
      turns += 1;
      swing = 0;
      look.answer(middle.x, middle.y, size);
      if (!look.hangs) void jump();
    },
    update(dt) {
      swing += dt;
    },
    draw(ctx, time) {
      if (!world.camera.sees(middle.x, size * 1.4)) return;
      const breeze = look.hangs && !world.calm ? Math.sin(time * 1.2 + x) * 0.025 : 0;
      const push = swing > 4 ? 0 : Math.sin(swing * 7.5) * Math.exp(-swing * 1.3) * (look.hangs ? 0.36 : 0.12);
      world.sprites.draw(ctx, look.sprite, x, y - hop * size * 0.2, { scale: size / PIXELS_PER_METRE, turn: breeze + push, stretchX: 1 + squash, stretchY: 1 - squash });
    },
  };
}
