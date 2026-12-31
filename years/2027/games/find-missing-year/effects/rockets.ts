import { glowSprite } from '@shared/animations/sprites';
import { TAU } from '@shared/utilities/math';
import type { World } from '../village/world';

const COLOURS = ['255, 214, 122', '255, 120, 106', '127, 224, 182', '150, 194, 255', '255, 176, 218'];
/** The rockets rise behind the roofs, between the village and the mountains. */
const DEPTH = 0.6;

interface Rocket {
  x: number;
  y: number;
  top: number;
  colour: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  colour: string;
}

export interface Rockets {
  /** One rocket. `x` is a place in the village, `top` the height where it opens. */
  launch(x: number, top: number): void;
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
}

/** Fireworks that belong to the village: they open behind the clock tower and light up the sky. */
export function createRockets(world: World): Rockets {
  const { camera, sounds, simple } = world;
  const count = simple ? 44 : 84;
  let rockets: Rocket[] = [];
  let sparks: Spark[] = [];
  let flashes: { x: number; y: number; age: number; colour: string }[] = [];
  let next = 0;

  const open = ({ x, y, colour }: Rocket): void => {
    const second = COLOURS[(next * 2 + 1) % COLOURS.length]!;
    const power = 190 + Math.random() * 70;
    for (let i = 0; i < count; i += 1) {
      // Every third spark draws the round edge, the others fill the ball.
      const edge = i % 3 === 0;
      const a = edge ? (i / count) * TAU : Math.random() * TAU;
      const reach = power * (edge ? 1 : 0.2 + 0.75 * Math.sqrt(Math.random()));
      sparks.push({ x, y, vx: Math.cos(a) * reach, vy: Math.sin(a) * reach, age: 0, life: 1.1 + Math.random() * 0.9, colour: edge ? second : colour });
    }
    flashes.push({ x, y, age: 0, colour });
    sounds.play('firework', x, { volume: 0.8 });
  };

  return {
    launch(x, top) {
      next += 1;
      // Seen through the parallax the rocket must open where the caller wants it.
      const seen = 900 + (camera.x - 900) * DEPTH + (x - camera.x);
      rockets.push({ x: seen, y: 520, top, colour: COLOURS[next % COLOURS.length]! });
      sounds.play('rocket', x, { volume: 0.6 });
    },
    update(dt) {
      rockets = rockets.filter((rocket) => {
        rocket.y -= Math.max(120, (rocket.y - rocket.top) * 3.4) * dt;
        if (rocket.y > rocket.top + 4) return true;
        open(rocket);
        return false;
      });
      const air = Math.exp(-2 * dt);
      for (const spark of sparks) {
        spark.vx *= air;
        spark.vy = spark.vy * air + 60 * dt;
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        spark.age += dt;
      }
      sparks = sparks.filter((spark) => spark.age < spark.life);
      for (const flash of flashes) flash.age += dt;
      flashes = flashes.filter((flash) => flash.age < 0.7);
    },
    draw(ctx) {
      if (rockets.length + sparks.length + flashes.length === 0) return;
      camera.enter(ctx, DEPTH);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (const { x, y, age, colour } of flashes) {
        const wide = 330;
        ctx.globalAlpha = 0.6 * (1 - age / 0.7);
        ctx.drawImage(glowSprite(colour), x - wide / 2, y - wide / 2, wide, wide);
      }
      ctx.lineWidth = 2.6;
      for (const { x, y, colour } of rockets) {
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = `rgb(${colour})`;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 26);
        ctx.stroke();
      }
      ctx.lineWidth = 2.5;
      for (const { x, y, vx, vy, age, life, colour } of sparks) {
        const left = 1 - age / life;
        // Old sparks glitter before they go out.
        ctx.globalAlpha = Math.min(1, left * 1.9) * (left < 0.45 && Math.random() < 0.4 ? 0.25 : 1);
        ctx.strokeStyle = `rgb(${colour})`;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - vx * 0.085, y - vy * 0.085);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    },
  };
}
