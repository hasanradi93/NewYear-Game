import { clamp } from '@shared/utilities/math';
import { createFace } from './face';
import type { Layout } from '../world/layout';
import { SPRITE, UNIT, type Sprites } from '../world/pictures';
import { createSprings, type Springs } from '../world/springs';

/** The five things that belong to him. */
export type Belonging = 'nose' | 'hat' | 'scarf' | 'mittens' | 'buttons';

const RESTING = {
  squash: 0, lean: 0, lift: 0, turn: 0.07, headX: 0, headY: 0,
  eyes: 0, lids: -1, wink: 0, lookX: 0, lookY: 0, brows: 0, cheeks: 0.25, mouth: 0, wide: 0.12, smile: 0.25, sniff: 0,
  left: -0.95, right: -0.95, twist: 0, hat: 0, heap: 0,
};
export type PosePart = keyof typeof RESTING;

/** The snowman as a puppet. Others move `pose`, he only knows how to draw himself. */
export interface Snowman {
  readonly pose: Springs<PosePart>;
  /** Slow breathing: how deep and how fast. */
  readonly breath: { depth: number; pace: number };
  readonly size: number;
  place(layout: Layout): void;
  /** Put on something he just got back. */
  wear(thing: Belonging): void;
  wears(thing: Belonging): boolean;
  /** Night snow on his head. It falls off when he moves too much. */
  heap: boolean;
  /** Where a thing belongs, on the screen. */
  spot(thing: Belonging | 'mouth' | 'top' | 'left hand' | 'right hand'): { x: number; y: number };
  touches(x: number, y: number): boolean;
  /** Breathing in gives 1, breathing out 0. */
  readonly lungs: number;
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
}

const NECK = 1.8 * UNIT;
const FACE = 0.82 * UNIT;
const SHOULDER = { x: 0.97 * UNIT, y: 1.42 * UNIT };
const WRIST = 0.56 * UNIT;
/** From the shoulder to the middle of a mitten. */
const PALM = 0.86 * UNIT;
const BUTTONS = [1.34, 0.98, 0.62].map((z) => z * UNIT);

export function createSnowman(sprites: Sprites): Snowman {
  const pose = createSprings<PosePart>(RESTING);
  const breath = { depth: 1, pace: 1.7 };
  /** Things pop in from nothing to full size, a little too big first. */
  const fit = createSprings<Belonging>({ nose: 0, hat: 0, scarf: 0, mittens: 0, buttons: 0 }, 210, 0.36);
  const worn = new Set<Belonging>();
  const drawFace = createFace(sprites);
  const look = { ...RESTING, nose: 0 };
  let place = { x: 0, y: 0, size: 1 };
  let time = 0;
  let swing = 0;
  let swingSpeed = 0;
  let lastLean = 0;

  const wave = (): number => Math.sin(time * breath.pace);
  const tall = (): number => 1 - pose.now.squash * 0.62 + wave() * 0.017 * breath.depth;
  const broad = (): number => 1 + pose.now.squash * 0.46 - wave() * 0.008 * breath.depth;

  /** A place on his arm, `far` from the shoulder. */
  const hand = (side: -1 | 1, far: number): { x: number; y: number; turn: number } => {
    const raise = side < 0 ? pose.now.left : pose.now.right;
    const x = side * (SHOULDER.x * broad() + Math.cos(raise) * far);
    return { x, y: -SHOULDER.y * tall() - Math.sin(raise) * far, turn: -side * raise };
  };

  const arm = (ctx: CanvasRenderingContext2D, side: -1 | 1): void => {
    const { turn } = hand(side, WRIST);
    sprites.draw(ctx, 'arm', side * SHOULDER.x * broad(), -SHOULDER.y * tall(), { scale: SPRITE, turn, flip: side < 0 });
  };

  const self: Snowman = {
    pose,
    breath,
    heap: true,
    get size() {
      return place.size;
    },
    get lungs() {
      return wave() * 0.5 + 0.5;
    },
    place(layout) {
      place = layout.snowman;
    },
    wear(thing) {
      worn.add(thing);
      fit.now[thing] = 0.45;
      fit.goal[thing] = 1;
    },
    wears: (thing) => worn.has(thing),
    spot(thing) {
      const { x, y, size } = place;
      const head = -NECK * tall() - pose.now.lift + pose.now.headY;
      if (thing === 'left hand' || thing === 'right hand') {
        const at = hand(thing === 'left hand' ? -1 : 1, PALM);
        return { x: x + at.x * size, y: y + (at.y - pose.now.lift) * size };
      }
      const heights = { nose: head - FACE + 4, mouth: head - FACE + 26, hat: head - 98, top: head - 128, scarf: head, mittens: -SHOULDER.y, buttons: -BUTTONS[1]! };
      return { x: x + pose.now.headX * size, y: y + heights[thing] * size };
    },
    touches(px, py) {
      const x = (px - place.x) / place.size;
      const y = (py - place.y) / place.size;
      return Math.hypot(x / 78, (y + 52) / 66) < 1 || Math.hypot(x / 70, (y + 152) / 62) < 1;
    },
    update(dt) {
      time += dt;
      pose.update(dt);
      fit.update(dt);
      // The loose end of the scarf swings after every movement.
      const move = (pose.now.lean - lastLean) / Math.max(dt, 0.001);
      lastLean = pose.now.lean;
      swingSpeed += (-swing * 60 - swingSpeed * 4.5 - move * 6 + Math.sin(time * 1.3) * 1.2) * dt;
      swing += swingSpeed * dt;
    },
    draw(ctx) {
      const p = pose.now;
      const h = tall();
      const w = broad();
      ctx.save();
      ctx.translate(place.x, place.y - p.lift * place.size);
      ctx.scale(place.size, place.size);
      ctx.rotate(p.lean);
      arm(ctx, -1);
      arm(ctx, 1);
      sprites.draw(ctx, 'body', 0, 0, { scale: SPRITE, stretchX: w, stretchY: h });
      BUTTONS.forEach((y, i) => {
        if (worn.has('buttons')) {
          const pop = clamp(fit.now.buttons * 3 - i * 0.6, 0, 1.25);
          sprites.draw(ctx, 'button', 0, -y * h, { scale: SPRITE * pop });
        } else {
          ctx.fillStyle = 'rgba(124, 146, 214, 0.30)';
          ctx.beginPath();
          ctx.ellipse(0, -y * h, 4.6, 4, 0, 0, 7);
          ctx.fill();
        }
      });
      if (worn.has('scarf')) {
        sprites.draw(ctx, 'wrap', 0, -NECK * h - 1, { scale: SPRITE * fit.now.scarf, stretchX: w });
        sprites.draw(ctx, 'tail', 0.38 * UNIT * w, -NECK * h + 8, { scale: SPRITE * fit.now.scarf, turn: swing - p.lean * 0.5 });
      }
      ctx.save();
      ctx.translate(p.headX, -NECK * h + p.headY);
      ctx.rotate(p.turn);
      sprites.draw(ctx, 'head', 0, 0, { scale: SPRITE, stretchX: 1 + p.squash * 0.16, stretchY: 1 - p.squash * 0.2 });
      ctx.save();
      ctx.translate(0, -FACE * (1 - p.squash * 0.2));
      Object.assign(look, p).nose = fit.now.nose;
      drawFace(ctx, look, worn.has('nose'));
      ctx.restore();
      if (self.heap) sprites.draw(ctx, 'heap', p.lookX * 1.5, -p.heap, { scale: SPRITE, stretchY: 1 + wave() * 0.02 });
      if (worn.has('hat')) sprites.draw(ctx, 'hat', 1.2 + p.lookX * 1.5, -86 * (1 - p.squash * 0.2) - p.hat, { scale: SPRITE * fit.now.hat, turn: -0.05 - p.turn * 0.5 - p.hat * 0.008 });
      ctx.restore();
      if (worn.has('mittens')) {
        for (const side of [-1, 1] as const) {
          const at = hand(side, WRIST);
          sprites.draw(ctx, 'mitten', at.x, at.y, { scale: SPRITE * fit.now.mittens, turn: at.turn - p.twist, flip: side < 0 });
        }
      }
      ctx.restore();
    },
  };
  return self;
}
