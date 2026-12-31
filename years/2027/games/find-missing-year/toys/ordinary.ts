import { clamp } from '@shared/utilities/math';
import type { Disguise } from '../hiding/disguises';
import { drawLantern } from '../effects/lantern';
import type { Sprite } from '../village/pictures';
import { mark } from '../village/places';
import type { Thing, World } from '../village/world';
import { createTrinket } from './trinket';

type Answer = (world: World, x: number, y: number, size: number) => void;

/** What each ordinary thing says when somebody taps it. */
const ANSWERS: Partial<Record<Sprite, Answer>> = {
  duck: ({ sounds }, x) => sounds.play('honk', x, { pitch: 1.6, volume: 0.7 }),
  skates: ({ sounds, glitter }, x, y) => {
    sounds.play('click', x, { pitch: 1.6 });
    sounds.play('sparkle', x, { delay: 0.1, volume: 0.6 });
    glitter.burst(x, y, 8, 80);
  },
  tail: ({ sounds }, x) => sounds.play('meow', x, { pitch: 1.35, volume: 0.7 }),
  cupcake: ({ sounds, glitter }, x, y, size) => {
    sounds.play('pop', x);
    glitter.heart(x, y - size * 0.6, size * 0.3);
  },
  ginger: ({ sounds }, x) => sounds.play('giggle', x, { pitch: 0.8 }),
  chimney: ({ sounds, glitter }, x, y, size) => {
    sounds.play('pop', x, { pitch: 0.7 });
    glitter.heart(x, y - size * 0.7, size * 0.4);
  },
  bells: ({ sounds }) => {
    for (const [index, note] of ['E6', 'G6', 'C7', 'G6'].entries()) sounds.note(note, 0.6, index * 0.09);
  },
  lamp_plain: ({ sounds }, x) => sounds.play('lantern', x),
  gift_red: ({ sounds, glitter }, x, y) => {
    sounds.play('gift', x, { volume: 0.7 });
    glitter.burst(x, y, 14, 120);
  },
  birdhouse: ({ sounds }, x) => {
    sounds.play('yip', x, { pitch: 1.9, volume: 0.5 });
    sounds.play('yip', x, { pitch: 2.1, volume: 0.5, delay: 0.16 });
  },
};

/** Height of the light in an ordinary street lamp, in metres. */
const LANTERN = 1.44;

/** Something that only looks like itself in this game. */
export function createOrdinary(world: World, disguise: Disguise): Thing {
  const sprite = disguise.instead ?? 'gift_red';
  const { place, near, middle, wide, tall, scale, hangs } = disguise;
  let sinceTap = 99;
  const thing = createTrinket(world, {
    sprite, place, near, middle, wide, tall, scale, hangs,
    answer(x, y, size) {
      sinceTap = 0;
      ANSWERS[sprite]?.(world, x, y, size);
    },
  });
  if (sprite !== 'lamp_plain') return thing;

  const foot = mark(place);
  return {
    ...thing,
    update(dt, time) {
      sinceTap += dt;
      thing.update?.(dt, time);
    },
    draw(ctx, time) {
      thing.draw?.(ctx, time);
      // After a tap the light flickers and comes back.
      const light = sinceTap < 0.9 ? 0.5 + 0.5 * Math.sin(sinceTap * 34) : 1;
      if (world.camera.sees(foot.x, 150)) drawLantern(ctx, foot.x, foot.y - LANTERN * foot.size, foot.size, clamp(light));
    },
  };
}
