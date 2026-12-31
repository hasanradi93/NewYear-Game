import { easeOutBack } from '@shared/animations/easing';
import { loadImage } from '@shared/game-engine/images';
import board from '../../assets/sign.webp';
import seven from '../../assets/seven.webp';
import two from '../../assets/two.webp';
import zero from '../../assets/zero.webp';
import { glow, part, spring, type Ctx } from '../../painting/paint';
import { WIDTH } from '../../timeline';
import { FOUND, START } from './plan';

const BOARD = { width: 600, top: -6 } as const;
/** Where the numbers hang, as parts of the width and the height of the picture. */
const SLOTS = [0.155, 0.387, 0.617, 0.852] as const;
const LINE = 0.845;
const DIGIT = 142;

export interface Sign {
  draw(ctx: Ctx, t: number): void;
}

/** The sign of the clock tower in large. It comes down on its ropes and collects the golden numbers. */
export async function createSign(): Promise<Sign> {
  const [wood, ...numbers] = await Promise.all([board, two, zero, two, seven].map(loadImage));
  const height = (BOARD.width * wood!.naturalHeight) / wood!.naturalWidth;

  return {
    draw(ctx, t) {
      const come = easeOutBack(part(t, START.swan - 0.1, START.swan + 0.45));
      const leave = part(t, START.last - 0.22, START.last) ** 2;
      if (come <= 0 || leave >= 1) return;
      const last = Math.max(...FOUND.filter((at) => at <= t), -9);
      const swing = Math.sin((t - last) * 9) * Math.exp(-(t - last) * 3.2) * 0.035;
      ctx.save();
      ctx.translate(WIDTH / 2, BOARD.top - (1 - come + leave) * (height + 40));
      ctx.rotate(swing);
      ctx.drawImage(wood!, -BOARD.width / 2, 0, BOARD.width, height);
      FOUND.forEach((at, index) => {
        const age = t - at;
        if (age <= 0) return;
        const [x, y] = [(SLOTS[index]! - 0.5) * BOARD.width, height * LINE];
        const picture = numbers[index]!;
        const size = (DIGIT * (0.3 + 0.7 * spring(age, 14, 0.5))) / picture.naturalHeight;
        glow(ctx, x, y, 210, '255, 214, 120', 0.35 + 0.65 * Math.exp(-age * 3.5));
        ctx.drawImage(picture, x - (picture.naturalWidth * size) / 2, y - (picture.naturalHeight * size) / 2, picture.naturalWidth * size, picture.naturalHeight * size);
      });
      ctx.restore();
    },
  };
}
