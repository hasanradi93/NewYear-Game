import { TAU } from '../utilities/math';

/** Tiny pictures drawn once and reused thousands of times. */
function paint(size: number, draw: (ctx: CanvasRenderingContext2D, size: number) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, size);
  return canvas;
}

const cache = new Map<string, HTMLCanvasElement>();
const cached = (key: string, make: () => HTMLCanvasElement): HTMLCanvasElement => {
  const known = cache.get(key);
  if (known) return known;
  const sprite = make();
  cache.set(key, sprite);
  return sprite;
};

/** A soft round light. `colour` is any CSS colour in the form "r, g, b". */
export const glowSprite = (colour: string): HTMLCanvasElement =>
  cached(`glow ${colour}`, () =>
    paint(64, (ctx, size) => {
      const light = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      light.addColorStop(0, `rgba(${colour}, 1)`);
      light.addColorStop(0.25, `rgba(${colour}, 0.55)`);
      light.addColorStop(1, `rgba(${colour}, 0)`);
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, size, size);
    }),
  );

/** A four-point sparkle with a bright heart. */
export const sparkSprite = (colour: string): HTMLCanvasElement =>
  cached(`spark ${colour}`, () =>
    paint(64, (ctx, size) => {
      const c = size / 2;
      ctx.drawImage(glowSprite(colour), c * 0.45, c * 0.45, c * 1.1, c * 1.1);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const r = i % 2 === 0 ? c * 0.96 : c * 0.12;
        const a = (i / 8) * TAU;
        ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    }),
  );

/** A soft lump of snow. */
export const flakeSprite = (): HTMLCanvasElement =>
  cached('flake', () =>
    paint(48, (ctx, size) => {
      const light = ctx.createRadialGradient(size * 0.42, size * 0.4, 0, size / 2, size / 2, size / 2);
      light.addColorStop(0, 'rgba(255, 255, 255, 1)');
      light.addColorStop(0.5, 'rgba(244, 249, 255, 0.85)');
      light.addColorStop(1, 'rgba(226, 238, 255, 0)');
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, size, size);
    }),
  );

/** One coloured strip of paper confetti. */
export const confettiSprite = (colour: string): HTMLCanvasElement =>
  cached(`confetti ${colour}`, () =>
    paint(20, (ctx, size) => {
      ctx.fillStyle = colour;
      ctx.fillRect(size * 0.28, 0, size * 0.44, size);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(size * 0.28, 0, size * 0.44, size * 0.4);
    }),
  );
