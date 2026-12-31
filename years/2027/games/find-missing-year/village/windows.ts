import { glowSprite } from '@shared/animations/sprites';
import { guests } from './guests';
import { panes, type Pane } from './places';
import { hit, type Thing, type World } from './world';

const WARM = '255, 176, 84';

export interface Windows {
  readonly things: Thing[];
  /** Everybody wakes up, turns on the light and comes to the window. */
  wakeAll(): void;
}

/** One painted window that can light up. Large windows also have somebody at home. */
function createWindow(world: World, pane: Pane): Thing & { wake(seconds: number): void } {
  const [x0 = 0, y0 = 0, x1 = 0, y1 = 0, x2 = 0, y2 = 0, x3 = 0, y3 = 0] = pane.corners;
  const middle = { x: (x0 + x1 + x2 + x3) / 4, y: (y0 + y1 + y2 + y3) / 4 };
  const wide = Math.max(x0, x1, x2, x3) - Math.min(x0, x1, x2, x3);
  const tall = Math.max(y0, y1, y2, y3) - Math.min(y0, y1, y2, y3);
  const guest = pane.large ? guests[pane.home] : undefined;
  let light = pane.lit ? 1 : 0;
  let goal = light;
  let visit = 0;
  let here = 0;
  let clock = Math.random() * 9;

  const outline = (ctx: CanvasRenderingContext2D): void => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.closePath();
  };

  const wake = (seconds: number): void => {
    goal = 1;
    visit = Math.max(visit, seconds);
  };

  return {
    near: 2.4,
    wake,
    touch: (x, y) => (pane.large ? hit(x, y, middle, wide * 0.6, tall * 0.6, world.camera.reach) : 9),
    tap() {
      world.sounds.play('click', middle.x, { pitch: 1.2 });
      if (pane.home === 'sky') world.sounds.play('meow', middle.x, { pitch: 1.3, volume: 0.6, delay: 0.25 });
      else if (pane.home === 'rose' || pane.home === 'cabin') world.sounds.play('giggle', middle.x, { delay: 0.25, volume: 0.8 });
      else for (const [index, note] of ['C5', 'E5', 'G5', 'E5'].entries()) world.sounds.note(note, 0.4, 0.2 + index * 0.16);
      wake(3.4);
    },
    update(dt) {
      clock += dt;
      visit = Math.max(0, visit - dt);
      light += Math.sign(goal - light) * Math.min(Math.abs(goal - light), dt * 5);
      const wanted = visit > 0 ? 1 : 0;
      here += Math.sign(wanted - here) * Math.min(Math.abs(wanted - here), dt * 3.6);
    },
    draw(ctx) {
      if (!world.camera.sees(middle.x, 70)) return;
      if (!pane.lit && light > 0) {
        ctx.globalAlpha = light;
        ctx.fillStyle = '#ffbe6a';
        outline(ctx);
        ctx.fill();
        const glow = Math.max(wide, tall) * 3;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.34 * light;
        ctx.drawImage(glowSprite(WARM), middle.x - glow / 2, middle.y - glow / 2, glow, glow);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
      }
      if (here <= 0 && (pane.lit || light === 0)) return;
      ctx.save();
      outline(ctx);
      ctx.clip();
      ctx.transform(x1 - x0, y1 - y0, x3 - x0, y3 - y0, x0, y0);
      if (guest && here > 0) {
        ctx.save();
        ctx.translate(0, (1 - here) * 0.9);
        ctx.fillStyle = ctx.strokeStyle = '#7a3420';
        guest(ctx, clock);
        ctx.restore();
      }
      // The wooden cross stands in front of the guests.
      ctx.fillStyle = pane.home === 'rose' ? '#c9b9a4' : '#d9b98c';
      ctx.fillRect(0.47, 0, 0.06, 1);
      ctx.fillRect(0, 0.47, 1, 0.06);
      ctx.restore();
    },
  };
}

export function createWindows(world: World): Windows {
  const all = panes.filter((pane) => pane.large || !pane.lit).map((pane) => createWindow(world, pane));
  return {
    things: all,
    wakeAll() {
      for (const one of all) world.timeline.after(Math.random() * 1.3, () => one.wake(60));
    },
  };
}
