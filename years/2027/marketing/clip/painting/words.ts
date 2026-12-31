import { clamp } from '@shared/utilities/math';
import { COLOUR, spring, type Ctx } from './paint';
import { WIDTH } from '../timeline';

export interface Words {
  text: string;
  y: number;
  size: number;
  /** Seconds since the first word appeared. */
  age: number;
  /** Seconds until the words leave. Leave it out when they stay. */
  left?: number;
  colour?: string;
  x?: number;
  /** Seconds between two words. */
  pace?: number;
  /** Without the dark shadow, for words on snow. */
  plain?: boolean;
}

/** Big friendly words. They pop in one after another and leave together. */
export function drawWords(ctx: Ctx, { text, y, size, age, left = 9, colour = COLOUR.paper, x = WIDTH / 2, pace = 0.09, plain = false }: Words): void {
  if (age <= 0 || left <= 0) return;
  const leaving = clamp(1 - left / 0.18);
  const lines = text.split('\n');
  ctx.save();
  ctx.font = `700 ${size}px 'Sansita Swashed'`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  let index = 0;
  lines.forEach((line, row) => {
    const words = line.split(' ');
    const gap = size * 0.26;
    const widths = words.map((word) => ctx.measureText(word).width);
    let place = x - (widths.reduce((sum, width) => sum + width, 0) + gap * (words.length - 1)) / 2;
    words.forEach((word, column) => {
      const own = age - index * pace;
      const width = widths[column] ?? 0;
      index += 1;
      if (own > 0) {
        const grow = spring(own, 17, 0.5);
        ctx.save();
        ctx.translate(place + width / 2, y + row * size * 1.08 - leaving * 46);
        ctx.rotate((1 - Math.min(1, own * 4)) * (column % 2 ? 0.12 : -0.12));
        ctx.scale(0.4 + 0.6 * grow, 0.4 + 0.6 * grow);
        ctx.globalAlpha = Math.min(1, own * 9) * (1 - leaving);
        ctx.shadowColor = plain ? 'transparent' : 'rgba(8, 14, 46, 0.75)';
        ctx.shadowBlur = size * 0.3;
        ctx.shadowOffsetY = size * 0.06;
        ctx.fillStyle = colour;
        ctx.fillText(word, -width / 2, 0);
        ctx.shadowColor = 'transparent';
        ctx.fillText(word, -width / 2, 0);
        ctx.restore();
      }
      place += width + gap;
    });
  });
  ctx.restore();
}
