import { easeIn, easeOut, easeOutBack, linear } from '@shared/animations/easing';
import { lerp } from '@shared/utilities/math';
import type { Digit } from '../hiding/disguises';
import { GROUND } from './hideouts';
import { digitSprite } from '../hiding/hooks';
import { PIXELS_PER_METRE, type Sprite } from '../village/pictures';
import { hit, type Thing, type World } from '../village/world';

export interface Mouse extends Thing {
  /** Hidden and free for the next joke. */
  readonly free: boolean;
  readonly x: number;
  readonly y: number;
  /** Look out from behind an edge at height `y`. `heap` digs a small hole in the snow first. */
  peek(x: number, y: number, size: number, seconds: number, heap: boolean): void;
  /** Run along the ground, perhaps with a stolen number on the back. */
  run(from: { x: number; y: number }, to: { x: number; y: number }, size: number, loot?: Digit): Promise<void>;
  /** Jump out in surprise, then run away. `towards` is the place in the village it runs to. */
  caught(towards: number, from?: { x: number; y: number; size: number }): void;
  /** Dance until somebody hides it. */
  party(x: number, y: number, size: number, pose: 'mouse_cheer' | 'mouse_flag', delay: number): void;
  hide(): void;
}

const STEP = 7.5;
const SPEED = 215;

/** One little thief. Everything it does ends by itself and never blocks the player. */
export function createMouse(world: World, onTap: (mouse: Mouse) => void): Mouse {
  const { camera, glitter, sounds, sprites, timeline } = world;
  let act = 0;
  let mode: 'free' | 'peek' | 'run' | 'jump' | 'party' = 'free';
  let pose: Sprite = 'mouse_peek';
  let x = 0;
  let y = 0;
  let size = 80;
  let face = 1;
  let shown = 0;
  let hop = 0;
  let squash = 0;
  let steps = 0;
  let loot: Digit | null = null;
  let heap = false;
  let shake = 0;

  /** Begin something new. The answer tells an older action that it is no longer wanted. */
  const begin = (next: typeof mode): (() => boolean) => {
    const mine = (act += 1);
    mode = next;
    hop = squash = shake = 0;
    loot = null;
    heap = false;
    return () => mine === act;
  };

  /** From a roof down into the soft snow. */
  const leap = async (current: () => boolean, way: number): Promise<void> => {
    const from = { x, y };
    const land = GROUND + Math.random() * 20;
    face = way;
    sounds.play('whoosh', x, { pitch: 1.5, volume: 0.4 });
    await timeline.play(0.3 + (land - y) / 700, (t) => {
      if (!current()) return;
      x = from.x + way * 74 * t;
      y = lerp(from.y, land, t * t) - Math.sin(t * Math.PI) * 34;
    }, linear);
    if (!current()) return;
    sounds.play('snowPuff', x, { volume: 0.7 });
    glitter.puff(x, y, size * 0.5, 11);
  };

  const mouse: Mouse = {
    near: 9,
    get free() { return mode === 'free'; },
    get x() { return x; },
    get y() { return y; },
    touch: (px, py) => (mode === 'free' || shown < 0.4 ? 9 : hit(px, py, { x, y: y - size * 0.42 }, size * 0.42, size * 0.52, camera.reach) * 0.85),
    tap: () => onTap(mouse),
    peek(atX, atY, metre, seconds, digs) {
      const current = begin('peek');
      [x, y, size, heap, pose, shown] = [atX, atY, metre, digs, 'mouse_peek', 0];
      face = Math.random() < 0.5 ? -1 : 1;
      const up = async (): Promise<void> => {
        if (digs) glitter.puff(x, y, size * 0.3, 5);
        await timeline.play(0.42, (t) => { if (current()) shown = t; }, easeOutBack);
        if (!current()) return;
        if (Math.random() < 0.6) sounds.play('giggle', x, { volume: 0.4, pitch: 1.1 + Math.random() * 0.25 });
        await timeline.play(seconds, (t) => { if (current()) shake = Math.sin(t * seconds * 21) * Math.max(0, Math.sin(t * Math.PI * 3)); }, linear);
        await timeline.play(0.24, (t) => { if (current()) shown = 1 - t; }, easeIn);
        if (current()) mouse.hide();
      };
      void up();
    },
    async run(from, to, metre, number) {
      const current = begin('run');
      loot = number ?? null;
      size = metre;
      face = to.x >= from.x ? 1 : -1;
      shown = 1;
      steps = 0;
      x = from.x;
      y = from.y;
      const seconds = Math.hypot(to.x - from.x, to.y - from.y) / SPEED;
      await timeline.play(seconds, (t) => {
        if (!current()) return;
        x = lerp(from.x, to.x, t);
        y = lerp(from.y, to.y, t);
        const before = Math.floor(steps);
        steps = t * seconds * STEP;
        hop = Math.abs(Math.sin(steps * Math.PI * 0.5));
        if (Math.floor(steps) !== before && before % 2 === 0 && camera.sees(x)) glitter.puff(x - face * size * 0.2, y, size * 0.14, 2);
      }, linear);
      if (!current()) return;
      glitter.puff(x, y, size * 0.3, 7);
      mouse.hide();
    },
    caught(towards, from) {
      const current = begin('jump');
      if (from) [x, y, size] = [from.x, from.y, from.size];
      pose = 'mouse_squeak';
      shown = 1;
      sounds.play('squeak', x, { pitch: 0.95 + Math.random() * 0.3 });
      glitter.puff(x, y, size * 0.35, 8);
      const flee = async (): Promise<void> => {
        await timeline.play(0.5, (t) => {
          if (!current()) return;
          hop = Math.sin(t * Math.PI) * 5.2;
          squash = Math.sin(t * Math.PI * 2) * -0.12;
        }, linear);
        const way = towards >= x ? 1 : -1;
        if (y < GROUND - 60) await leap(current, way);
        if (!current()) return;
        await mouse.run({ x, y }, { x: x + way * (camera.width * 0.5 + 90), y: Math.min(690, y + 26) }, size);
      };
      void flee();
    },
    party(atX, atY, metre, look, delay) {
      const current = begin('party');
      [x, y, size, pose, shown] = [atX, atY, metre, look, 0];
      face = 1;
      timeline.after(delay, () => {
        if (!current()) return;
        sounds.play('squeak', x, { pitch: 1 + Math.random() * 0.4, volume: 0.6 });
        glitter.puff(x, y, size * 0.25, 4);
        void timeline.play(0.4, (t) => { if (current()) shown = t; }, easeOutBack);
      });
    },
    hide() {
      begin('free');
      shown = 0;
    },
    draw(ctx, time) {
      if (mode === 'free' || shown <= 0 || !camera.sees(x, size)) return;
      const scale = size / PIXELS_PER_METRE;
      if (mode === 'peek') {
        if (heap) sprites.draw(ctx, 'heap', x, y - size * 0.02, { scale: scale * easeOut(Math.min(1, shown)) * 0.95, alpha: shown * 2 });
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - size, y - size * 1.6, size * 2, size * 1.68);
        ctx.clip();
        const look = Math.sin(time * 2.1 + x) * 0.05;
        sprites.draw(ctx, pose, x, y + (1 - shown) * size * 0.72 + Math.abs(shake) * -size * 0.03, { scale, turn: look + shake * 0.03, flip: face < 0 });
        ctx.restore();
        if (heap) sprites.draw(ctx, 'heap', x, y + size * 0.16, { scale: scale * easeOut(Math.min(1, shown)), alpha: shown * 2 });
        return;
      }
      if (mode === 'run') {
        const first = Math.floor(steps) % 2 === 0;
        const lift = hop * size * 0.11;
        shadow(ctx, 1 - hop * 0.3);
        if (loot !== null) sprites.draw(ctx, digitSprite(loot), x - face * size * 0.34, y - size * 0.74 - lift * 1.3, { scale: scale * 0.72, turn: -face * (0.42 + hop * 0.1) });
        sprites.draw(ctx, first ? 'mouse_run1' : 'mouse_run2', x, y - lift, { scale, flip: face < 0, turn: face * (hop - 0.5) * 0.12, stretchX: first ? 1.05 : 0.97, stretchY: first ? 0.97 : 1.04 });
        return;
      }
      const dance = mode === 'party' && !world.calm ? Math.abs(Math.sin(time * 5.2 + x)) : 0;
      const lift = (hop * 0.1 + dance * 0.16) * size;
      shadow(ctx, 1 - Math.min(0.6, lift / size));
      sprites.draw(ctx, pose, x, y - lift, { scale: scale * Math.min(1.15, shown), stretchX: 1 + squash - dance * 0.05, stretchY: 1 - squash + dance * 0.06, turn: mode === 'party' ? Math.sin(time * 2.6 + x) * 0.07 : 0 });
    },
  };

  const shadow = (ctx: CanvasRenderingContext2D, strength: number): void => {
    ctx.fillStyle = `rgba(38, 48, 110, ${(0.26 * strength).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, size * 0.32 * strength, size * 0.075, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  return mouse;
}
