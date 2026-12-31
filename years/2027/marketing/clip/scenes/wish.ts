import { easeIn } from '@shared/animations/easing';
import { createRandom } from '@shared/utilities/random';
import { glow, part, spring, type Ctx } from '../painting/paint';
import { WIDTH } from '../timeline';

/** Height of the card on the screen, and its middle. Below it stays room for the link. */
const PLACE = { height: 784, y: 852 };

function heart(ctx: Ctx, x: number, y: number, size: number, turn: number, alpha: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size, size);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ff6f7d';
  ctx.beginPath();
  ctx.moveTo(0, 0.9);
  ctx.bezierCurveTo(-1.5, -0.1, -0.9, -1.1, 0, -0.45);
  ctx.bezierCurveTo(0.9, -1.1, 1.5, -0.1, 0, 0.9);
  ctx.fill();
  ctx.restore();
}

/** The real wish card of the website jumps towards us, with hearts around it. `age` is in seconds, it stays for `seconds`. */
export function drawWish(ctx: Ctx, card: HTMLCanvasElement, age: number, seconds: number, place = PLACE): void {
  if (age <= 0) return;
  const middle = { x: WIDTH / 2, y: place.y };
  const appear = spring(age, 12, 0.55);
  // At the end the card flies past us, and the next scene begins.
  const near = easeIn(part(age, seconds - 0.3, seconds));
  const stamp = age > 0.42 ? Math.exp(-(age - 0.42) * 11) * 0.045 : 0;
  glow(ctx, middle.x, middle.y, 760 * appear, '255, 206, 130', 0.55);
  const random = createRandom(77);
  for (let i = 0; i < 16; i += 1) {
    const angle = (i / 16) * Math.PI * 2 + random.range(-0.15, 0.15);
    const far = spring(age - 0.12, 6, 0.9) * random.range(470, 600) + age * 30;
    const fade = part(age, 0.12, 0.3) * (1 - part(age, 0.85, 1.25));
    heart(ctx, middle.x + Math.cos(angle) * far * 0.84, middle.y + Math.sin(angle) * far * 0.6 - 16, random.range(20, 42), random.range(-0.4, 0.4), fade);
  }
  const scale = (place.height / card.height) * (0.25 + 0.75 * appear) * (1 + near * 1.9 - stamp);
  ctx.save();
  ctx.translate(middle.x, middle.y);
  ctx.rotate(-0.05 + (1 - appear) * 0.5);
  ctx.scale(scale, scale);
  ctx.globalAlpha = Math.min(1, age * 12) * (1 - near * 0.9);
  ctx.shadowColor = 'rgba(5, 10, 36, 0.6)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 26;
  ctx.drawImage(card, -card.width / 2, -card.height / 2);
  ctx.restore();
}
