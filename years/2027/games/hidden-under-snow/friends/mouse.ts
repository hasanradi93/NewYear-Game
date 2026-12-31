import { glowSprite } from '@shared/animations/sprites';
import { SPRITE } from '../world/pictures';
import { drawShadow, type Hidden } from '../search/things';
import type { World } from '../world/world';
import { body, type FriendAct } from './act';

/** Lives in a cup of tea and does not like to be disturbed. */
export function mouse(_thing: Hidden, { sprites, timeline, sounds, calm }: World): FriendAct {
  const pose = body(230, 0.42);
  const steam = glowSprite('255, 250, 244');
  let time = 0;
  let nextPeek = 3;
  const up = (height = 30): void => {
    pose.to({ rise: height });
    sounds.play('squeak', { volume: 0.5, pitch: 1.25 });
  };
  return {
    gone: false,
    offsetX: 0,
    wake() {
      sounds.play('collect', { volume: 0.25, pitch: 1.4 });
      timeline.after(0.45, () => up(34));
      timeline.after(1.1, () => pose.to({ turn: 0.16 }));
      timeline.after(1.6, () => pose.to({ turn: -0.16 }));
      timeline.after(2.1, () => pose.to({ turn: 0 }));
    },
    poke() {
      // Down into the tea, and up again somewhere else in the cup.
      pose.to({ rise: -34, squash: 0 });
      pose.kick('squash', 2);
      sounds.play('snowPuff', { volume: 0.3, pitch: 2 });
      timeline.after(0.55, () => {
        pose.now.x = (Math.random() - 0.5) * 16;
        pose.goal.x = 0;
        up(36);
        pose.kick('turn', 3);
      });
    },
    update(dt) {
      time += dt;
      nextPeek -= dt;
      pose.update(dt);
      if (nextPeek > 0) return;
      nextPeek = 2.4 + Math.random() * 2;
      pose.kick('turn', Math.random() < 0.5 ? 2.4 : -2.4);
      pose.kick('rise', 60);
    },
    draw(ctx) {
      const scale = SPRITE * 0.98;
      drawShadow(ctx, 0, 4, 42);
      const cup = { scale, stretchX: 1 + pose.now.squash * 0.1 };
      sprites.draw(ctx, 'cup', 0, 0, cup);
      ctx.save();
      ctx.beginPath();
      // The mouse is only seen above the front edge of the cup.
      ctx.rect(-60, -140, 120, 105.5);
      ctx.ellipse(0, -34.8, 31.4, 16.4, 0, 0, Math.PI);
      ctx.clip();
      sprites.draw(ctx, 'mouse', pose.now.x, 6 - pose.now.rise, { scale: scale * 0.94, turn: pose.now.turn });
      ctx.restore();
      if (calm) return;
      for (let i = 0; i < 4; i += 1) {
        const p = (time * 0.32 + i / 4) % 1;
        const puff = 12 + p * 22;
        ctx.globalAlpha = Math.sin(p * Math.PI) * 0.42;
        ctx.drawImage(steam, (i % 2 ? 24 : -24) + Math.sin(p * 5 + i) * 5 - puff / 2, -46 - p * 46 - puff / 2, puff, puff);
      }
      ctx.globalAlpha = 1;
    },
  };
}
