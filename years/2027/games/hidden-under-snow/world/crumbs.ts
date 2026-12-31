import { sparkSprite } from '@shared/animations/sprites';
import type { QualityTier } from '@shared/utilities/device';
import { TAU } from '@shared/utilities/math';
import type { Sprite, Sprites } from './pictures';

/** Everything small that flies: lumps of snow with a shadow, soft powder in the sunlight, and golden stars. */
export interface Crumbs {
  /** Throw a crumb from the slope. `up` is its speed away from the ground. */
  crumb(x: number, y: number, vx: number, vy: number, up: number, size: number): void;
  powder(x: number, y: number, vx: number, vy: number, size: number, life?: number): void;
  star(x: number, y: number, size: number): void;
  /** A round burst: crumbs and powder to every side. */
  burst(x: number, y: number, size: number, count?: number): void;
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  clear(): void;
}

type Kind = 'crumb' | 'powder' | 'star';

const LIMIT: Record<QualityTier, number> = { high: 170, medium: 110, low: 60 };
/** A frame that takes longer than this, in seconds, means that the phone has too much to do. */
const SLOW_FRAME = 1 / 44;
const LOOKS: readonly Sprite[] = ['crumb1', 'crumb2', 'crumb3'];
const GRAVITY = 760;
/** Every crumb is painted in this many positions, on tiles of this size. */
const TURNS = 8;
const TILE = 44;

/** A small canvas that is painted once. */
function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx);
  return canvas;
}

/** Soft white cloud, a little blue at its edge, so it is visible in front of snow too. */
const paintPowder = (): HTMLCanvasElement =>
  paint(64, 64, (ctx) => {
    const cloud = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    cloud.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
    cloud.addColorStop(0.45, 'rgba(246, 249, 255, 0.42)');
    cloud.addColorStop(1, 'rgba(214, 226, 255, 0)');
    ctx.fillStyle = cloud;
    ctx.fillRect(0, 0, 64, 64);
  });

/** All crumbs in all positions side by side: turning pictures while playing would cost too much on small phones. */
const paintTiles = (sprites: Sprites): HTMLCanvasElement =>
  paint(TILE * TURNS, TILE * LOOKS.length, (ctx) => {
    ctx.imageSmoothingQuality = 'high';
    LOOKS.forEach((look, row) => {
      const { width, height, anchorX, anchorY } = sprites.size(look);
      const scale = (TILE * 0.82) / Math.max(width, height);
      for (let turn = 0; turn < TURNS; turn += 1) {
        ctx.save();
        ctx.translate((turn + 0.5) * TILE, (row + 0.5) * TILE);
        ctx.rotate((turn / TURNS) * TAU);
        sprites.draw(ctx, look, (anchorX - width / 2) * scale, (anchorY - height / 2) * scale, { scale });
        ctx.restore();
      }
    });
  });

export function createCrumbs(sprites: Sprites, quality: QualityTier): Crumbs {
  const limit = LIMIT[quality];
  const cloud = paintPowder();
  const tiles = paintTiles(sprites);
  const star = sparkSprite('255, 226, 150');
  // Every bit is made once and used again, so a fast hand never fills the memory.
  const bits = Array.from({ length: limit }, () => ({ kind: 'crumb' as Kind, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0, angle: 0, spin: 0, age: 1, life: 0, look: 0 }));
  let next = 0;
  let frame = 1 / 60;

  const throwBit = (kind: Kind, x: number, y: number, vx: number, vy: number, vz: number, size: number, life: number): void => {
    // A phone that cannot keep up gets fewer crumbs, so the hand always feels direct.
    next = (next + 1) % (frame > SLOW_FRAME ? limit >> 1 : limit);
    const bit = bits[next]!;
    bit.kind = kind;
    bit.x = x;
    bit.y = y;
    bit.z = kind === 'crumb' ? 4 : 0;
    bit.vx = vx;
    bit.vy = vy;
    bit.vz = vz;
    bit.size = size;
    bit.age = 0;
    bit.life = life;
    bit.angle = Math.random() * TAU;
    bit.spin = (Math.random() - 0.5) * 14;
    bit.look = Math.floor(Math.random() * LOOKS.length);
  };

  const self: Crumbs = {
    crumb: (x, y, vx, vy, up, size) => throwBit('crumb', x, y, vx, vy, up, size, 0.7 + Math.random() * 0.6),
    powder: (x, y, vx, vy, size, life = 0.8) => throwBit('powder', x, y, vx, vy, 0, size, life * (0.8 + Math.random() * 0.5)),
    star(x, y, size) {
      const a = Math.random() * TAU;
      const speed = size * (0.6 + Math.random() * 1.6);
      throwBit('star', x + Math.cos(a) * size * 0.5, y + Math.sin(a) * size * 0.5, Math.cos(a) * speed, Math.sin(a) * speed, 0, size * (0.5 + Math.random() * 0.8), 0.5 + Math.random() * 0.6);
    },
    burst(x, y, size, count = 14) {
      const total = quality === 'low' ? Math.ceil(count / 2) : count;
      for (let i = 0; i < total; i += 1) {
        const a = (i / total) * TAU + Math.random() * 0.5;
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        const speed = size * (1.4 + Math.random() * 2.4);
        self.crumb(x + cos * size * 0.3, y + sin * size * 0.25, cos * speed, sin * speed * 0.7, 120 + Math.random() * 200, size * (0.10 + Math.random() * 0.14));
        if (i % 2 === 0) self.powder(x + cos * size * 0.55, y + sin * size * 0.4, cos * speed * 0.5, sin * speed * 0.4 - size * 0.3, size * (0.9 + Math.random() * 0.8));
      }
    },
    update(dt) {
      frame += (dt - frame) * 0.06;
      const heavy = Math.exp(-0.9 * dt);
      const light = Math.exp(-3.2 * dt);
      for (const bit of bits) {
        if (bit.age >= bit.life) continue;
        const air = bit.kind === 'crumb' ? heavy : light;
        bit.age += dt;
        bit.vx *= air;
        bit.vy *= air;
        bit.x += bit.vx * dt;
        bit.y += bit.vy * dt;
        if (bit.kind === 'powder') bit.size += bit.size * 0.9 * dt;
        if (bit.kind !== 'crumb') continue;
        bit.vz -= GRAVITY * dt;
        bit.z += bit.vz * dt;
        bit.angle += bit.spin * dt;
        if (bit.z > 0) continue;
        // It landed: one tiny hop, then it lies still and melts into the rest.
        bit.z = 0;
        bit.vz = bit.vz < -160 ? -bit.vz * 0.28 : 0;
        bit.vx *= 0.35;
        bit.vy *= 0.35;
        bit.spin *= 0.3;
      }
    },
    draw(ctx) {
      // All shadows are one single shape, which is much cheaper than many.
      ctx.fillStyle = 'rgba(92, 116, 196, 0.34)';
      ctx.beginPath();
      for (const bit of bits) {
        if (bit.kind !== 'crumb' || bit.age >= bit.life || bit.z < 2) continue;
        const x = bit.x + bit.z * 0.55;
        const y = bit.y + bit.z * 0.18;
        ctx.moveTo(x + bit.size * 0.5, y);
        ctx.ellipse(x, y, bit.size * 0.5, bit.size * 0.3, 0, 0, TAU);
      }
      ctx.fill();
      for (const { kind, x, y, z, size, angle, age, life, look } of bits) {
        if (age >= life) continue;
        const left = 1 - age / life;
        if (kind === 'crumb') {
          const turn = Math.floor((angle / TAU) * TURNS) & (TURNS - 1);
          const wide = size * 1.36;
          ctx.globalAlpha = Math.min(1, left * 4);
          ctx.drawImage(tiles, turn * TILE, look * TILE, TILE, TILE, x - wide / 2, y - z - wide / 2, wide, wide);
        } else {
          const wide = kind === 'star' ? size * Math.sin(left * Math.PI) : size;
          ctx.globalAlpha = Math.min(1, left * 1.3) * (kind === 'star' ? 1 : 0.62);
          ctx.drawImage(kind === 'star' ? star : cloud, x - wide / 2, y - wide / 2, wide, wide);
        }
      }
      ctx.globalAlpha = 1;
    },
    clear() {
      for (const bit of bits) bit.age = bit.life;
    },
  };
  return self;
}
