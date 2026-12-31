import { glowSprite } from '@shared/animations/sprites';
import { TAU } from '@shared/utilities/math';
import { stamp } from '../stars/star-sprites';

const EMBER = '255, 112, 34';
const AMBER = '255, 170, 62';
const SMOKE = '150, 165, 215';

interface Mote {
  age: number;
  life: number;
  x: number;
  drift: number;
  size: number;
}

/** From the edge of a flame to its heart. */
const OUTER = ['rgba(236, 76, 26, 0.2)', 'rgba(246, 100, 26, 0.34)', 'rgba(254, 134, 34, 0.42)', 'rgba(255, 166, 48, 0.46)'];
const INNER = ['rgba(255, 150, 40, 0.3)', 'rgba(255, 190, 66, 0.42)', 'rgba(255, 220, 110, 0.5)', 'rgba(255, 244, 190, 0.56)'];
/** Place, height and width of every tongue, compared to the firewood. The first ones stand behind. */
const TONGUES = [[-0.24, 1.75, 0.92], [0.27, 1.85, 0.92], [0.02, 2.35, 1.05], [-0.33, 1.15, 0.7], [0.36, 1.2, 0.7], [0.05, 1.5, 0.85]] as const;

/** One soft tongue of fire: narrow at the top, round below, and it fades out at its foot. */
function paintTongue(colours: readonly string[]): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  for (let i = 0; i < 20; i += 1) {
    const s = 1 - i * 0.041;
    ctx.save();
    ctx.translate(48, 154 - i * 0.7);
    ctx.scale(s * 0.94, s);
    ctx.fillStyle = colours[Math.floor(i / 5)]!;
    ctx.beginPath();
    ctx.moveTo(6, -150);
    ctx.bezierCurveTo(2, -112, 42, -88, 42, -44);
    ctx.bezierCurveTo(42, -12, 22, 0, 0, 0);
    ctx.bezierCurveTo(-24, 0, -42, -14, -41, -46);
    ctx.bezierCurveTo(-40, -84, -4, -104, 6, -150);
    ctx.fill();
    ctx.restore();
  }
  const foot = ctx.createLinearGradient(0, 100, 0, 156);
  foot.addColorStop(0, 'rgba(0, 0, 0, 0)');
  foot.addColorStop(1, 'rgba(0, 0, 0, 1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = foot;
  ctx.fillRect(0, 100, 96, 60);
  return canvas;
}

export interface Campfire {
  /** Brightness of the fire right now, about 0.6 to 1. */
  readonly light: number;
  /** `power` is an extra breath of air, for example when a star sings. */
  update(dt: number, power: number): void;
  /** Draw with (0, 0) at the foot of the flames. `unit` is the height of the firewood in pixels. */
  draw(ctx: CanvasRenderingContext2D, unit: number): void;
}

const spread = (count: number, make: () => Mote): Mote[] =>
  Array.from({ length: count }, (_, index) => {
    const mote = make();
    return { ...mote, age: (index / count) * mote.life };
  });

/** Flames, sparks that climb to the stars, and thin smoke. Calm fires do not flicker. */
export function createCampfire(calm: boolean, busy: boolean): Campfire {
  const flames = [paintTongue(OUTER), paintTongue(INNER)] as const;
  const spark = (): Mote => ({ age: 0, life: 1.6 + Math.random() * 2, x: Math.random() - 0.5, drift: Math.random() * TAU, size: 0.045 + Math.random() * 0.06 });
  const puff = (): Mote => ({ age: 0, life: 5 + Math.random() * 2, x: Math.random() - 0.5, drift: Math.random() * TAU, size: 0.7 + Math.random() * 0.5 });
  const sparks = spread(calm ? 4 : busy ? 16 : 8, spark);
  const smoke = spread(6, puff);
  let clock = 0;
  let light = 0.8;
  let draught = 0;

  const age = (motes: Mote[], dt: number, make: () => Mote): void => {
    for (const mote of motes) {
      mote.age += dt;
      if (mote.age >= mote.life) Object.assign(mote, make());
    }
  };

  const drawTongue = (ctx: CanvasRenderingContext2D, image: HTMLCanvasElement, x: number, foot: number, tall: number, wide: number, lean: number, alpha: number): void => {
    ctx.save();
    ctx.transform(1, 0, lean, 1, x, foot);
    ctx.globalAlpha = alpha;
    ctx.drawImage(image, -wide / 2, -tall, wide, tall);
    ctx.restore();
  };

  /** Every tongue has a red coat and a yellow heart. Small flames break free at the top. */
  const drawFlames = (ctx: CanvasRenderingContext2D, unit: number): void => {
    for (const [layer, image] of flames.entries()) {
      const size = layer === 0 ? 1 : 0.66;
      TONGUES.forEach(([place, height, width], i) => {
        const wave = clock * (5.4 + i * 0.8) + i * 2.1;
        const tall = unit * height * size * (0.88 + 0.1 * Math.sin(wave) + 0.07 * Math.sin(wave * 2.3) + draught * 0.3);
        const wide = unit * width * size * (1 + 0.07 * Math.sin(wave * 1.7));
        drawTongue(ctx, image, unit * place, unit * 0.22, tall, wide, -0.17 * Math.sin(wave * 0.8) + place * 0.5, 0.92);
      });
    }
    for (let i = 0; i < 3; i += 1) {
      const t = (clock * 0.9 + i / 3) % 1;
      const x = unit * (0.16 * Math.sin(i * 2.4 + Math.floor(clock * 0.9 + i / 3) * 1.9) + 0.12 * Math.sin(t * 6 + i));
      drawTongue(ctx, flames[0], x, -unit * (1.2 + t * 1.3), unit * (0.6 - t * 0.3), unit * (0.28 - t * 0.16), 0.2 * Math.sin(t * 9), Math.sin(t * Math.PI) * 0.75);
    }
  };

  return {
    get light() {
      return light;
    },
    update(dt, power) {
      clock += calm ? dt * 0.35 : dt;
      draught += (power - draught) * Math.min(1, dt * 9);
      light = 0.78 + 0.07 * Math.sin(clock * 7.3) + 0.05 * Math.sin(clock * 12.9 + 1) + 0.04 * Math.sin(clock * 3.1) + draught * 0.16;
      age(sparks, dt * (1 + draught), spark);
      age(smoke, dt, puff);
    },
    draw(ctx, unit) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      for (const { age: time, life, x, drift, size } of smoke) {
        const t = time / life;
        const sway = Math.sin(t * 3 + drift) * 0.5 + t * 0.8;
        stamp(ctx, glowSprite(SMOKE), (x * 0.4 + sway) * unit, -(1.4 + t * 6.5) * unit, (size + t * 2.6) * unit, 0.13 * Math.sin(t * Math.PI));
      }
      ctx.globalCompositeOperation = 'lighter';
      stamp(ctx, glowSprite(EMBER), 0, -unit * 0.7, unit * 7.5, light * 0.24);
      stamp(ctx, glowSprite(AMBER), 0, -unit * 0.5, unit * 3.4, light * 0.3);
      ctx.globalCompositeOperation = 'source-over';
      drawFlames(ctx, unit);
      for (const { age: time, life, x, drift, size } of sparks) {
        const t = time / life;
        const swirl = Math.sin(t * 7 + drift) * 0.45 * t;
        stamp(ctx, glowSprite(t < 0.45 ? AMBER : EMBER), (x * 0.5 + swirl + x * t * 1.4) * unit, -(0.9 + t * 5.6) * unit, size * unit * 2.4 * (1 - t * 0.5), (1 - t) * 1.4);
      }
      ctx.restore();
    },
  };
}
