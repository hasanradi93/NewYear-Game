import { SPRITE } from '../world/pictures';
import { drawShadow, type Hidden } from '../search/things';
import type { World } from '../world/world';
import { body, type FriendAct } from './act';

/** Very relaxed, until somebody touches him. */
export function frog(thing: Hidden, world: World): FriendAct {
  const { sprites, timeline, sounds, crumbs } = world;
  const pose = body(200, 0.34);
  let croaking = 0;
  let nextCroak = 1.2;
  let jump = 0;
  let flips = 0;
  const croak = (): void => {
    croaking = 0.5;
    pose.kick('squash', 2.2);
    sounds.play('honk', { volume: 0.42, pitch: 0.5 });
  };
  return {
    gone: false,
    offsetX: 0,
    wake() {
      pose.kick('rise', 220);
      timeline.after(0.4, croak);
      timeline.after(1.1, croak);
    },
    poke() {
      if (jump > 0) return croak();
      sounds.play('boing', { volume: 0.7, pitch: 1.1 });
      flips += 1;
      const turnOver = flips % 2 === 0;
      void timeline.play(0.85, (t) => {
        jump = t;
        pose.goal.turn = turnOver ? t * Math.PI * 2 : Math.sin(t * Math.PI * 2) * 0.25;
      }, (t) => t).then(() => {
        jump = 0;
        pose.now.turn = 0;
        pose.goal.turn = 0;
        pose.kick('squash', 5);
        sounds.play('snowPuff', { volume: 0.5, pitch: 1.3 });
        crumbs.burst(thing.x, thing.y, 24 * world.layout.size, 10);
        timeline.after(0.3, croak);
      });
    },
    update(dt) {
      pose.update(dt);
      croaking -= dt;
      nextCroak -= dt;
      if (nextCroak > 0 || jump > 0) return;
      nextCroak = 3 + Math.random() * 3;
      croaking = 0.45;
      pose.kick('squash', 1.2);
    },
    draw(ctx) {
      const height = Math.sin(jump * Math.PI) * 92;
      const { squash, rise, turn } = pose.now;
      drawShadow(ctx, 0, 4, 42 * (1 - height / 260), 0.34);
      ctx.save();
      ctx.translate(0, -30 - height - Math.max(0, rise));
      ctx.rotate(turn);
      sprites.draw(ctx, croaking > 0 ? 'frog_croak' : 'frog', 0, 30, { scale: SPRITE * 0.92, stretchX: 1 + squash * 0.35, stretchY: 1 - squash * 0.4 + Math.min(0.12, jump * 0.5) });
      ctx.restore();
    },
  };
}
