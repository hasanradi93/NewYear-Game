import { easeInOut, easeOut, easeOutBack, linear } from '@shared/animations/easing';
import { glowSprite, sparkSprite } from '@shared/animations/sprites';
import { clamp, lerp, TAU } from '@shared/utilities/math';
import type { Disguise } from './disguises';
import { digitSprite } from './hooks';
import { drawLantern } from '../effects/lantern';
import { PIXELS_PER_METRE } from '../village/pictures';
import { mark, type MarkName } from '../village/places';
import { hit, type Thing, type World } from '../village/world';

const GOLD = '255, 200, 96';
/** Size of a golden number in village units while it flies and when it hangs on the tower. */
const FLYING = 88;
const HOME = 0.68;

export interface HiddenNumber extends Thing {
  readonly disguise: Disguise;
  readonly found: boolean;
  /** The middle of the disguise, in village units. */
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  /** Shiver and shine, to help a player who cannot see it. */
  glint(): void;
  /** Laugh, turn into gold and fly to a hook of the tower. Resolves when it hangs there. */
  goHome(hook: number, onOpen: () => void, onTakeOff: () => void): Promise<void>;
  /** The golden number flies in front of everything else. */
  drawFlight(ctx: CanvasRenderingContext2D): void;
}

export function createHiddenNumber(world: World, disguise: Disguise, onTap: (self: HiddenNumber) => void): HiddenNumber {
  const { camera, glitter, sounds, sprites, timeline } = world;
  const place = mark(disguise.place);
  const size = place.size * (disguise.scale ?? 1);
  const x = place.x + disguise.middle[0] * size;
  const y = place.y + disguise.middle[1] * size;
  const phase = (x % 10) * 0.6;
  let found = false;
  let shake = 0;
  let wobble = 0;
  let swell = 1;
  /** 0 is the disguise, 1 is the golden number. Between them it spins like a coin. */
  let turned = 0;
  let shine = 99;
  let gone = false;
  const gold = { x, y, height: FLYING, turn: 0, on: false };

  const self: HiddenNumber = {
    disguise,
    near: disguise.near,
    x,
    y,
    radius: Math.max(disguise.wide * size, camera.reach),
    get found() { return found; },
    // Hidden numbers win against everything around them.
    touch: (px, py) => (found ? 9 : hit(px, py, self, disguise.wide * size * 1.12, disguise.tall * size * 1.08, camera.reach * 1.25) * 0.7),
    tap: () => onTap(self),
    glint() {
      if (found) return;
      shine = 0;
      shake = world.calm ? 0 : 1;
    },
    async goHome(hook, onOpen, onTakeOff) {
      found = true;
      sounds.play('giggle', x);
      sounds.play('boing', x, { volume: 0.5 });
      await timeline.play(0.5, (t) => {
        wobble = Math.sin(t * TAU * 2.5) * (1 - t) * (world.calm ? 0.05 : 0.17);
        swell = 1 + Math.sin(t * Math.PI) * 0.14;
      }, linear);
      gold.on = true;
      glitter.burst(x, y, 30, 190);
      sounds.play('discover', x, { volume: 0.85 });
      onOpen();
      await timeline.play(0.5, (t) => { turned = t; }, easeInOut);
      gone = true;
      await timeline.play(0.34, (t) => { gold.y = y - Math.sin(t * Math.PI * 0.5) * 26; gold.height = FLYING * (1 + 0.22 * Math.sin(t * Math.PI)); }, easeOut);
      onTakeOff();
      sounds.play('whoosh', x, { volume: 0.7 });
      const target = mark(`tower_hook${hook}` as MarkName);
      const start = { x: gold.x, y: gold.y };
      // The number takes a wide bow through the sky, like a child on a slide.
      const top = Math.min(start.y, target.y) - 150;
      await timeline.play(world.calm ? 0.7 : 1.35, (t) => {
        gold.x = lerp(start.x, target.x, t);
        gold.y = lerp(lerp(start.y, top, t), lerp(top, target.y, t), t);
        gold.height = lerp(FLYING, target.size * HOME, clamp(t * 1.4 - 0.4));
        gold.turn = Math.sin(t * Math.PI * 2) * 0.35 * Math.sign(target.x - start.x);
        if (!world.calm) glitter.trail(gold.x, gold.y);
      }, easeInOut);
      gold.on = false;
      glitter.burst(target.x, target.y, 16, 110);
    },
    update(dt) {
      shine += dt;
      shake = Math.max(0, shake - dt * 0.7);
    },
    draw(ctx, time) {
      if (gone || turned >= 0.5 || !camera.sees(x, size * 1.3)) return;
      const sway = disguise.hangs && !world.calm ? Math.sin(time * 1.3 + phase) * 0.025 : 0;
      const shiver = Math.sin(time * 26) * 0.07 * shake;
      sprites.draw(ctx, disguise.look, place.x, place.y, { scale: (size * swell) / PIXELS_PER_METRE, turn: sway + shiver + wobble, stretchX: Math.cos(turned * Math.PI) });
      const { lantern } = disguise;
      if (lantern) drawLantern(ctx, place.x + lantern[0] * size, place.y + lantern[1] * size, size, 1 - turned * 2);
      if (shine < 1.5) drawGlint(ctx, shine / 1.5);
    },
    drawFlight(ctx) {
      if (!gold.on) return;
      const width = turned < 1 ? -Math.cos(turned * Math.PI) : 1;
      if (width <= 0.02) return;
      const glow = gold.height * 2.3;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.6;
      ctx.drawImage(glowSprite(GOLD), gold.x - glow / 2, gold.y - glow / 2, glow, glow);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      sprites.draw(ctx, digitSprite(disguise.digit), gold.x, gold.y, { scale: (gold.height / PIXELS_PER_METRE) * easeOutBack(clamp(width)), stretchX: Math.max(0.05, width), turn: gold.turn });
    },
  };

  /** A light runs over the disguise and leaves a star. */
  const drawGlint = (ctx: CanvasRenderingContext2D, t: number): void => {
    const strength = Math.sin(t * Math.PI);
    const wide = size * (0.6 + strength * 1.5);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = strength * 0.5;
    ctx.drawImage(glowSprite(GOLD), x - wide / 2, y - wide / 2, wide, wide);
    ctx.globalAlpha = strength;
    const star = size * 0.75 * strength;
    const sx = x + (t - 0.5) * disguise.wide * size * 1.5;
    const sy = y - disguise.tall * size * (0.5 - (t - 0.5) * 0.7);
    ctx.drawImage(sparkSprite(GOLD), sx - star / 2, sy - star / 2, star, star);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  };
  return self;
}
