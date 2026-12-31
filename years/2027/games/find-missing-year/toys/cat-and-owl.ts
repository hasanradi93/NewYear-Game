import { easeInOut, linear } from '@shared/animations/easing';
import { PIXELS_PER_METRE, type Sprite } from '../village/pictures';
import { mark } from '../village/places';
import { hit, type Thing, type World } from '../village/world';

/** The baker's cat guards the garden wall and has an opinion about being tapped. */
export function createCat(world: World): Thing {
  const { x, y, size } = mark('wall_top');
  let awake = 0;
  let stretch = 0;

  return {
    near: 5.5,
    touch: (px, py) => hit(px, py, { x: x - size * 0.02, y: y - size * 0.48 }, size * 0.36, size * 0.5, world.camera.reach),
    tap() {
      awake = 1.7;
      world.sounds.play('meow', x, { pitch: 0.9 + Math.random() * 0.25, volume: 0.9 });
      void world.timeline.play(0.5, (t) => { stretch = Math.sin(t * Math.PI) * 0.12; }, linear);
      world.timeline.after(0.7, () => world.glitter.heart(x, y - size * 0.95, size * 0.24));
    },
    update(dt) {
      awake = Math.max(0, awake - dt);
    },
    draw(ctx, time) {
      if (!world.camera.sees(x, size)) return;
      const breath = Math.sin(time * 1.7) * 0.012;
      world.sprites.draw(ctx, awake > 0 ? 'cat_meow' : 'cat', x, y, { scale: size / PIXELS_PER_METRE, stretchY: 1 + breath + stretch, stretchX: 1 - breath - stretch * 0.6 });
    },
  };
}

/** The owl sees everything and says almost nothing. */
export function createOwl(world: World): Thing {
  const { x, y, size: metre } = mark('oak_perch');
  const size = metre * 1.08;
  let look: Sprite = 'owl_head';
  let flip = false;
  let puffed = 0;
  let tilt = 0;
  let bored = 3;
  let busy = false;

  /** One small move of the head at a time. */
  const act = async (moves: readonly (readonly [Sprite, boolean, number])[]): Promise<void> => {
    busy = true;
    for (const [next, side, seconds] of moves) {
      look = next;
      flip = side;
      await world.timeline.play(seconds, (t) => { tilt = Math.sin(t * Math.PI) * 0.07 * (side ? -1 : 1); }, linear);
    }
    look = 'owl_head';
    tilt = 0;
    busy = false;
  };

  return {
    near: 4.4,
    touch: (px, py) => hit(px, py, { x, y: y - size * 0.5 }, size * 0.36, size * 0.52, world.camera.reach),
    tap() {
      world.sounds.play('hoot', x);
      void world.timeline.play(0.7, (t) => { puffed = Math.sin(t * Math.PI) * 0.12; }, easeInOut);
      if (!busy) void act([['owl_side', false, 0.32], ['owl_head', false, 0.16], ['owl_side', true, 0.32], ['owl_head', false, 0.2], ['owl_wink', false, 0.45]]);
    },
    update(dt) {
      bored -= dt;
      if (bored > 0 || busy) return;
      bored = 2.5 + Math.random() * 4;
      const side = Math.random() < 0.5;
      void act(Math.random() < 0.6 ? [['owl_side', side, 1.3]] : [['owl_wink', side, 0.22]]);
    },
    draw(ctx) {
      if (!world.camera.sees(x, size)) return;
      const scale = size / PIXELS_PER_METRE;
      world.sprites.draw(ctx, 'owl', x, y, { scale, stretchX: 1 + puffed, stretchY: 1 + puffed * 0.4 });
      world.sprites.draw(ctx, look, x, y - size * (0.5 + puffed * 0.3), { scale, flip, turn: tilt });
    },
  };
}
