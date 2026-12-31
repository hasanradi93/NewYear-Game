import { easeInOut, easeOut, easeOutBack } from '@shared/animations/easing';
import { sparkSprite } from '@shared/animations/sprites';
import { clamp, lerp } from '@shared/utilities/math';
import { PICTURE_UNIT, SPRITE } from '../world/pictures';
import type { Place, World } from '../world/world';

/** The end: snowballs burst into a big 2027 made of snow, and birds fly up behind it. */
export interface Finale {
  /** How far the picture has moved down to show more sky. */
  readonly sky: number;
  /** Lower edge of what can still be seen after that. */
  readonly floor: number;
  play(): Promise<void>;
  update(dt: number): void;
  /** Year and birds, far behind the snowman. */
  drawBehind(ctx: CanvasRenderingContext2D): void;
  /** Snowballs on their way up. */
  drawBalls(ctx: CanvasRenderingContext2D): void;
}

const YEAR = ['two', 'zero', 'two', 'seven'] as const;
/** Distance between two digits, and their height, in Blender units. */
const STEP = 1.36;
const TALL = 2.1;
const BIRDS = 14;
/** Part of the screen height that shows more sky at the end. */
export const TILT = 0.205;

export function createFinale(world: World): Finale {
  const { sprites, timeline, sounds, crumbs, snowman, calm } = world;
  /** Seconds since each digit burst out of its snowball, below 0 while it is not there. */
  const ages = YEAR.map(() => -1);
  const balls: { x: number; y: number; turn: number }[] = [];
  const star = sparkSprite('255, 232, 168');
  let sky = 0;
  let time = 0;
  let flying = -1;

  /** The middle of a digit's lower edge, and the pixels for one unit. */
  const spot = (index: number): Place & { unit: number } => {
    const { width, height, wide, snowman: him } = world.layout;
    const top = wide ? 66 : 76;
    const space = wide ? width * 0.5 : width * 0.88;
    const room = wide ? height * 0.40 : sky + him.y - 262 * him.size - top;
    const unit = clamp(Math.min(space / (STEP * 4), room / TALL), 20, 130);
    const middle = wide ? width * 0.69 : width * 0.5;
    return { x: middle + (index - 1.5) * STEP * unit, y: top + TALL * unit, unit };
  };

  const throwBall = async (index: number): Promise<void> => {
    const start = snowman.spot(index % 2 ? 'right hand' : 'left hand');
    const ball = { x: start.x, y: start.y + sky, turn: 0 };
    balls.push(ball);
    sounds.play('whoosh', { volume: 0.5, pitch: 1.3 + index * 0.1 });
    await timeline.play(0.46, (t) => {
      const goal = spot(index);
      ball.x = lerp(start.x, goal.x, t);
      ball.y = lerp(start.y + sky, goal.y - goal.unit, easeOut(t)) - Math.sin(t * Math.PI) * 22;
      ball.turn = t * 9;
    }, (t) => t);
    balls.splice(balls.indexOf(ball), 1);
    const { x, y, unit } = spot(index);
    ages[index] = 0;
    crumbs.burst(x, y - unit - sky, unit * 0.62, 18);
    for (let i = 0; i < 6; i += 1) crumbs.star(x, y - unit - sky, unit * 0.9);
    sounds.play('snowPuff', { volume: 1, pitch: 1.1 + index * 0.12 });
    sounds.note(['C5', 'E5', 'G5', 'C6'][index]!, { strength: 0.9, instrument: 'celesta' });
  };

  const drawBird = (ctx: CanvasRenderingContext2D, index: number): void => {
    const t = (flying - index * 0.11) / 2.7;
    if (t <= 0 || t >= 1) return;
    const { width, height, snowman: him } = world.layout;
    const lane = (index * 0.37) % 1;
    // Two flocks cross each other, one from each side.
    const toRight = index % 2 === 0;
    const along = toRight ? t : 1 - t;
    const x = lerp(-0.1, 1.1, along) * width;
    const y = height * (0.66 - lane * 0.16 - 0.74 * t ** 1.5) + Math.sin(time * 5 + index * 2) * 5;
    const up = Math.floor((time + lane) * 13) % 2 === 0;
    const scale = SPRITE * (0.42 + ((index * 7) % 5) * 0.05) * him.size;
    const name = index % 3 === 0 ? (up ? 'robin_up' : 'robin_down') : up ? 'blue_up' : 'blue_down';
    sprites.draw(ctx, name, x, y, { scale, flip: toRight, turn: (toRight ? -1 : 1) * (0.1 + t * 0.35) });
  };

  const drawDigit = (ctx: CanvasRenderingContext2D, index: number): void => {
    const age = ages[index]!;
    if (age < 0) return;
    const { x, y, unit } = spot(index);
    const grown = easeOutBack(clamp(age / 0.45));
    const jelly = Math.sin(age * 15) * Math.exp(-age * 5) * 0.16;
    const sway = calm ? 0 : Math.sin(time * 2.2 + index * 0.9);
    sprites.draw(ctx, YEAR[index]!, x, y - unit * (1 - grown) + sway * unit * 0.035, {
      scale: (unit / PICTURE_UNIT) * lerp(0.35, 1, grown), stretchX: 1 - jelly, stretchY: 1 + jelly, turn: sway * 0.022,
    });
    const shine = Math.sin(time * 2.6 + index * 1.9);
    if (shine <= 0 || age < 0.5) return;
    const size = shine * unit * 0.62;
    const corner = Math.floor(time * 0.83 + index) % 3;
    ctx.drawImage(star, x + (corner - 1) * unit * 0.4 - size / 2, y - unit * (1.6 - corner * 0.5) - size / 2, size, size);
  };

  return {
    get sky() {
      return sky;
    },
    get floor() {
      return world.layout.height * (1 - TILT);
    },
    async play() {
      const down = world.layout.height * TILT;
      void timeline.play(calm ? 0.01 : 1, (t) => { sky = down * t; }, easeInOut);
      await timeline.play(0.85, () => undefined);
      for (let i = 0; i < YEAR.length; i += 1) {
        void throwBall(i);
        await timeline.play(0.36, () => undefined);
      }
      flying = 0;
      sounds.play('yip', { volume: 0.25, pitch: 1.6 });
      await timeline.play(0.5, () => undefined);
      sounds.play('discover', { volume: 0.7 });
      await timeline.play(1.45, () => undefined);
    },
    update(dt) {
      time += dt;
      if (flying >= 0) flying += dt;
      for (let i = 0; i < ages.length; i += 1) if (ages[i]! >= 0) ages[i]! += dt;
    },
    drawBehind(ctx) {
      for (let i = 0; i < YEAR.length; i += 1) drawDigit(ctx, i);
      if (flying >= 0) for (let i = 0; i < BIRDS; i += 1) drawBird(ctx, i);
    },
    drawBalls(ctx) {
      for (const { x, y, turn } of balls) sprites.draw(ctx, 'snowball', x, y, { scale: SPRITE * 0.62 * world.layout.snowman.size, turn });
    },
  };
}
