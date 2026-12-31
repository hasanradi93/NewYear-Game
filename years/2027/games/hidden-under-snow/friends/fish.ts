import { SPRITE } from '../world/pictures';
import type { Hidden } from '../search/things';
import type { World } from '../world/world';
import { body, type FriendAct } from './act';

/** A clear drop of water with a light on it, painted once. */
function paintDrop(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const water = ctx.createRadialGradient(12, 11, 1, 16, 16, 15);
  water.addColorStop(0, '#ffffff');
  water.addColorStop(0.28, '#bfe6fb');
  water.addColorStop(0.8, '#5aa5d4');
  water.addColorStop(1, 'rgba(74, 146, 200, 0)');
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, 32, 32);
  return canvas;
}

/** Says blub. */
export function fish(_thing: Hidden, { sprites, timeline, sounds }: World): FriendAct {
  const pose = body(210, 0.42);
  const drop = paintDrop();
  let leap = 0;
  let splash = 1;
  let side = 1;
  let nextBlub = 2.6;
  let puffed = 0;
  const blub = (): void => {
    puffed = 0.34;
    sounds.play('pop', { volume: 0.6, pitch: 0.5 });
    sounds.play('pop', { volume: 0.5, pitch: 0.38, delay: 0.17 });
  };
  const jump = (): void => {
    if (leap > 0) return;
    pose.to({ rise: -30 });
    timeline.after(0.18, () => {
      splash = 0;
      sounds.play('snowPuff', { volume: 0.6, pitch: 1.9 });
      side = -side;
      void timeline.play(0.95, (t) => { leap = t; }, (t) => t).then(() => {
        leap = 0;
        splash = 0;
        sounds.play('snowPuff', { volume: 0.7, pitch: 1.6 });
        timeline.after(0.4, () => { pose.to({ rise: 6 }); blub(); });
      });
    });
  };
  return {
    gone: false,
    offsetX: 0,
    wake: jump,
    poke: jump,
    update(dt) {
      pose.update(dt);
      splash = Math.min(1, splash + dt * 1.7);
      puffed -= dt;
      nextBlub -= dt;
      if (nextBlub > 0 || leap > 0) return;
      nextBlub = 2.4 + Math.random() * 2.5;
      puffed = 0.4;
      pose.kick('rise', 50);
    },
    draw(ctx) {
      const scale = SPRITE * 0.86;
      sprites.draw(ctx, 'pond', 0, 0, { scale: SPRITE * 0.98 });
      const look = puffed > 0 ? 'fish_puff' : 'fish';
      ctx.save();
      ctx.beginPath();
      ctx.rect(-90, -220, 180, 217);
      ctx.ellipse(0, -3, 30, 14, 0, 0, Math.PI);
      ctx.clip();
      if (leap > 0) sprites.draw(ctx, look, side * (leap - 0.5) * 34, 20 - Math.sin(leap * Math.PI) * 118, { scale, flip: side > 0, turn: side * (leap - 0.5) * 2.6 });
      else sprites.draw(ctx, look, 0, 6 - pose.now.rise + Math.sin(nextBlub * 3) * 1.6, { scale, flip: side > 0, turn: -side * 0.35 });
      ctx.restore();
      if (splash >= 1) return;
      for (let i = 0; i < 9; i += 1) {
        const a = -Math.PI * (0.12 + (i / 8) * 0.76);
        const far = 46 + (i % 3) * 14;
        const size = (7 + (i % 4) * 2) * (1 - splash * 0.5);
        ctx.drawImage(drop, Math.cos(a) * far * splash * 1.1 - size / 2, -4 + Math.sin(a) * far * 1.7 * splash + 120 * splash * splash - size / 2, size, size);
      }
    },
  };
}
