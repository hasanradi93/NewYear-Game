import { glowSprite } from '@shared/animations/sprites';
import { createRandom } from '@shared/utilities/random';
import { pointCount, type Line } from './lines';

export interface Brush {
  /** Light at the start and at the end of the line, as "r, g, b". */
  readonly from: string;
  readonly to: string;
  /** Thickness in screen pixels. */
  readonly width: number;
  readonly strength?: number;
}

const WHITE = '255, 252, 244';

/** The same small random number for the same point, so a line can be painted again exactly. */
const grain = (seed: number): number => {
  const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return value - Math.floor(value);
};

function dab(ctx: CanvasRenderingContext2D, sprite: HTMLCanvasElement, x: number, y: number, size: number, alpha: number): void {
  ctx.globalAlpha = alpha;
  ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
}

/**
 * Paint part of a line with light, dab after dab, like luminous chalk: a wide faint glow, a coloured body,
 * a bright heart and a little star dust beside it. Points `start` to `end` are painted, so a line can grow.
 */
export function paintLine(ctx: CanvasRenderingContext2D, line: Line, scale: number, start: number, end: number, brush: Brush, seed = 1): void {
  const count = pointCount(line);
  const warm = glowSprite(brush.from);
  const late = glowSprite(brush.to);
  const white = glowSprite(WHITE);
  const { width, strength = 1 } = brush;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = Math.max(0, start); i < Math.min(count, end); i += 1) {
    const key = seed * 1000 + i;
    const t = i / count;
    const wobble = Math.sin(i * 0.13 + seed) * 0.5 + Math.sin(i * 0.047 + seed * 2.3) * 0.7;
    const x = (line[i * 2] ?? 0) * scale + wobble;
    const y = (line[i * 2 + 1] ?? 0) * scale + Math.sin(i * 0.09 + seed * 1.7) * 0.7;
    const press = (0.78 + 0.22 * Math.sin(i * 0.06 + seed * 3)) * (0.8 + 0.4 * grain(key));
    const colour = grain(key + 0.3) > t ? warm : late;
    if (i % 4 === 0) dab(ctx, colour, x, y, width * 13, 0.07 * strength);
    dab(ctx, colour, x, y, width * 2.7 * press, 0.4 * strength);
    dab(ctx, white, x, y, width * 1.35 * press, (0.35 + 0.4 * grain(key + 0.6)) * strength);
    if (grain(key + 0.9) > 0.78) {
      const away = (grain(key + 0.2) - 0.5) * width * 7;
      dab(ctx, white, x + away, y + (grain(key + 0.7) - 0.5) * width * 7, 1.5 + grain(key + 0.4) * 2.5, 0.55 * strength);
    }
  }
  ctx.restore();
}

export interface Cloud {
  readonly shape: Path2D;
  readonly hole: Path2D | null;
  /** Left, top, width and height of the shape. */
  readonly box: readonly [number, number, number, number];
  readonly colours: readonly string[];
  readonly strength: number;
}

/** Fill a shape with soft clouds of coloured light and tiny stars, like a nebula caught inside. */
export function paintCloud(ctx: CanvasRenderingContext2D, { shape, hole, box, colours, strength }: Cloud): void {
  const random = createRandom(7);
  const sprites = colours.map(glowSprite);
  const white = glowSprite(WHITE);
  const test = document.createElement('canvas').getContext('2d');
  const [left, top, width, height] = box;
  const puff = Math.min(width, height) / 2;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 380; i += 1) {
    const x = left + random.next() * width;
    const down = random.next();
    const y = top + down * height;
    if (!test?.isPointInPath(shape, x, y) || (hole && test.isPointInPath(hole, x, y))) continue;
    const sprite = sprites[Math.min(sprites.length - 1, Math.max(0, Math.floor(down * sprites.length + random.range(-0.8, 0.8))))]!;
    if (i % 4 === 0) dab(ctx, white, x, y, random.range(1.6, 4), random.range(0.3, 0.9));
    else dab(ctx, sprite, x, y, puff * random.range(0.32, 0.85), random.range(0.05, 0.12) * strength);
  }
  ctx.restore();
}
