import { easeIn } from '@shared/animations/easing';
import { lerp } from '@shared/utilities/math';
import { COLOUR, part, rounded, spring, type Ctx } from '../../painting/paint';
import { WIDTH } from '../../timeline';
import { beat, GAME_BEATS, START } from './plan';

export interface GameStrip {
  title: string;
  /** Pictures of the real game, 30 for every second. */
  frames: readonly HTMLImageElement[];
}

const CARD = { width: 880, height: 710, border: 26, caption: 86 } as const;
const PICTURE = { width: CARD.width - CARD.border * 2, height: CARD.height - CARD.border - CARD.caption } as const;
const MIDDLE = { x: WIDTH / 2, y: 875 } as const;
/** How each photo lies on the pile. */
const REST = [-0.034, 0.028, -0.02, 0.036, -0.016] as const;

function drawCard(ctx: Ctx, strip: GameStrip, frame: number, shade: number): void {
  const { width, height, border } = CARD;
  ctx.save();
  ctx.translate(-width / 2, -height / 2);
  ctx.save();
  ctx.shadowColor = 'rgba(5, 10, 36, 0.6)';
  ctx.shadowBlur = 54;
  ctx.shadowOffsetY = 26;
  ctx.fillStyle = COLOUR.paper;
  ctx.fill(rounded(0, 0, width, height, 26));
  ctx.restore();
  ctx.save();
  ctx.clip(rounded(border, border, PICTURE.width, PICTURE.height, 16));
  const picture = strip.frames[Math.max(0, Math.min(strip.frames.length - 1, frame))];
  if (picture) {
    const scale = Math.max(PICTURE.width / picture.naturalWidth, PICTURE.height / picture.naturalHeight);
    const [w, h] = [picture.naturalWidth * scale, picture.naturalHeight * scale];
    ctx.drawImage(picture, border + (PICTURE.width - w) / 2, border + (PICTURE.height - h) / 2, w, h);
  }
  ctx.restore();
  ctx.fillStyle = COLOUR.ink;
  ctx.font = "600 47px 'Sansita Swashed'";
  ctx.textAlign = 'center';
  ctx.fillText(strip.title, width / 2, height - 30);
  if (shade > 0) {
    ctx.fillStyle = `rgba(14, 24, 74, ${shade})`;
    ctx.fill(rounded(0, 0, width, height, 26));
  }
  ctx.restore();
}

/** Five photos land on a pile, two beats each. They fly apart when the wish arrives. */
export function drawCards(ctx: Ctx, t: number, strips: readonly GameStrip[]): void {
  const leave = easeIn(part(t, START.wish - 0.06, START.wish + 0.34));
  if (leave >= 1) return;
  strips.forEach((strip, index) => {
    const age = t - START.games - beat(index * GAME_BEATS);
    if (age < -0.1) return;
    const side = index % 2 ? 1 : -1;
    const land = spring(age + 0.1, 11.5, 0.66);
    const covered = part(age, beat(GAME_BEATS) - 0.05, beat(GAME_BEATS) + 0.25);
    const outward = (index / strips.length) * Math.PI * 2 + 0.6;
    ctx.save();
    ctx.translate(
      lerp(MIDDLE.x + side * 1150, MIDDLE.x + side * 6, land) + Math.cos(outward) * leave * 1500,
      lerp(MIDDLE.y - 160, MIDDLE.y, land) - Math.abs(Math.sin(outward)) * leave * 1500,
    );
    ctx.rotate(lerp(side * 0.42, REST[index % REST.length] ?? 0, land) + side * leave * 0.9);
    const size = 1 - covered * 0.03 + Math.exp(-Math.max(0, age) * 3) * 0.03;
    ctx.scale(size, size);
    drawCard(ctx, strip, Math.floor(Math.max(0, age) * 30), covered * 0.4);
    ctx.restore();
  });
}
