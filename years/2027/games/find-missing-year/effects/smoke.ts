import { flakeSprite } from '@shared/animations/sprites';
import { mark, type MarkName } from '../village/places';
import { hit, type Thing, type World } from '../village/world';

const PUFFS = 6;

/** Soft smoke above a chimney. A tap makes the house breathe out a heart. */
export function createSmoke(world: World, name: MarkName, near: number, shift = { x: 0, y: 0 }): Thing {
  const place = mark(name);
  const x = place.x + shift.x;
  const y = place.y + shift.y;
  const { size } = place;
  const sprite = flakeSprite();
  const pace = 0.13 + (x % 7) * 0.006;
  const offset = (x * 0.37) % 1;
  let cough = 0;

  return {
    near,
    touch: (px, py) => hit(px, py, { x, y }, size * 0.3, size * 0.34, world.camera.reach),
    tap() {
      cough = 1;
      world.sounds.play('pop', x, { pitch: 0.7, volume: 0.7 });
      world.glitter.puff(x, y - 4, size * 0.3, 5);
      for (let i = 0; i < 3; i += 1) world.timeline.after(0.12 + i * 0.34, () => world.glitter.heart(x + (i - 1) * 5, y - 12, size * (0.42 - i * 0.07)));
      world.timeline.after(0.15, () => world.sounds.note('E5', 0.5));
      world.timeline.after(0.5, () => world.sounds.note('G5', 0.4));
    },
    update(dt) {
      cough = Math.max(0, cough - dt * 0.5);
    },
    draw(ctx, time) {
      if (!world.camera.sees(x, 90)) return;
      for (let i = 0; i < PUFFS; i += 1) {
        const t = (time * pace + i / PUFFS + offset) % 1;
        const wide = size * (0.16 + t * 0.62);
        const drift = Math.sin(t * 5 + i + time * 0.3) * size * 0.1 * t + size * 0.34 * t * t;
        ctx.globalAlpha = Math.min(1, t * 6) * (1 - t) * (0.34 + cough * 0.3);
        ctx.drawImage(sprite, x + drift - wide / 2, y - t * size * 1.7 - wide / 2, wide, wide);
      }
      ctx.globalAlpha = 1;
    },
  };
}
