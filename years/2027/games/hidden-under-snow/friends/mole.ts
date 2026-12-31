import { SPRITE } from '../world/pictures';
import type { Hidden } from '../search/things';
import type { World } from '../world/world';
import { body, type FriendAct } from './act';

/** Pops up, sees nothing without cleaning his glasses, and hides again. */
export function mole(thing: Hidden, world: World): FriendAct {
  const { sprites, timeline, sounds, crumbs } = world;
  const pose = body(250, 0.4);
  let squint = 0;
  let side = 1;
  const appear = (): void => {
    pose.to({ rise: 34 });
    pose.kick('squash', -3);
    sounds.play('pop', { volume: 0.8, pitch: 0.75 });
    crumbs.burst(thing.x, thing.y - 14 * world.layout.size, 20 * world.layout.size, 9);
    timeline.after(0.5, () => { squint = 0.7; });
    timeline.after(1.3, () => { side = -side; pose.kick('turn', 2.4 * side); });
  };
  return {
    gone: false,
    offsetX: 0,
    wake: () => timeline.after(0.25, () => {
      appear();
      sounds.play('squeak', { volume: 0.4, pitch: 0.7, delay: 0.2 });
    }),
    poke() {
      pose.to({ rise: -40 });
      sounds.play('squeak', { volume: 0.55, pitch: 0.75 });
      timeline.after(0.5, () => { side = -side; appear(); });
    },
    update(dt) {
      pose.update(dt);
      squint -= dt;
      if (squint < -3 - side) squint = 0.35;
    },
    draw(ctx) {
      const { rise, squash, turn } = pose.now;
      ctx.save();
      ctx.beginPath();
      ctx.rect(-60, -150, 120, 152);
      ctx.ellipse(0, 2, 34, 13, 0, 0, Math.PI);
      ctx.clip();
      ctx.fillStyle = '#3a2620';
      ctx.beginPath();
      ctx.ellipse(0, -3, 33, 14, 0, 0, 7);
      ctx.fill();
      sprites.draw(ctx, squint > 0 ? 'mole_squint' : 'mole', 0, 10 - rise, { scale: SPRITE * 1.02, turn, flip: side < 0, stretchX: 1 + squash * 0.3, stretchY: 1 - squash * 0.3 });
      ctx.restore();
      sprites.draw(ctx, 'molehill', 0, 0, { scale: SPRITE * 1.05 });
    },
  };
}
