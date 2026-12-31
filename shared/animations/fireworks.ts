import { createCanvasStage } from '../game-engine/canvas-stage';
import { createLoop } from '../game-engine/loop';
import type { QualityTier } from '../utilities/device';
import { TAU } from '../utilities/math';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  colour: string;
  size: number;
}

type Shape = 'ball' | 'ring' | 'heart' | 'star';

const COLOURS = ['255, 214, 122', '255, 116, 102', '127, 214, 176', '143, 188, 255', '255, 171, 214'];
const SHAPES: Shape[] = ['ball', 'ring', 'ball', 'heart', 'ball', 'star'];
/** Rockets that burst at once when a show begins, so nobody waits for the first light. */
const EARLY = [[0.3, 0.2], [0.72, 0.27], [0.5, 0.14]] as const;
/** Way of an early rocket, in CSS pixels. */
const EARLY_WAY = 110;
const DENSITY: Record<QualityTier, number> = { high: 84, medium: 60, low: 38 };

/** Direction and speed of one spark, so bursts can draw hearts and stars in the sky. */
function outline(shape: Shape, t: number): [number, number] {
  const a = t * TAU;
  if (shape === 'heart') {
    return [(16 * Math.sin(a) ** 3) / 17, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17];
  }
  if (shape === 'star') {
    const r = 0.55 + 0.45 * Math.abs(((t * 5) % 1) * 2 - 1);
    return [Math.sin(a) * r, -Math.cos(a) * r];
  }
  const r = shape === 'ring' ? 1 : Math.sqrt(Math.random());
  return [Math.cos(a) * r, Math.sin(a) * r];
}

export interface Fireworks {
  /** Launch one rocket. x and y are 0..1 across the screen. An early one starts close to its goal and bursts after half a second. */
  launch(x?: number, y?: number, early?: boolean): void;
  /** Keep launching for some seconds. */
  show(seconds: number): void;
  destroy(): void;
}

export function createFireworks(host: HTMLElement, quality: QualityTier, sound: { launch(pan: number): void; burst(pan: number): void }): Fireworks {
  const stage = createCanvasStage(host, quality === 'high' ? 'medium' : 'low');
  stage.canvas.classList.add('stage--overlay');
  let rockets: { x: number; y: number; targetY: number; vy: number; colour: string }[] = [];
  let sparks: Spark[] = [];
  let showing = 0;
  let nextLaunch = 0;
  let early = 0;

  const launch = (x = 0.16 + Math.random() * 0.68, y = 0.12 + Math.random() * 0.26, soon = false): void => {
    const { width, height } = stage.view;
    const targetY = y * height;
    const way = soon ? EARLY_WAY : height + 10 - targetY;
    rockets.push({ x: x * width, y: targetY + way, targetY, vy: -Math.sqrt(2 * 520 * way), colour: COLOURS[Math.floor(Math.random() * COLOURS.length)]! });
    sound.launch(x * 1.6 - 0.8);
    loop.start();
  };

  const burst = (x: number, y: number, colour: string): void => {
    const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)]!;
    const count = DENSITY[quality];
    const power = Math.min(stage.view.width, stage.view.height) * (0.42 + Math.random() * 0.2);
    const second = COLOURS[Math.floor(Math.random() * COLOURS.length)]!;
    for (let i = 0; i < count; i += 1) {
      const [dx, dy] = outline(shape, i / count);
      sparks.push({ x, y, vx: dx * power, vy: dy * power, age: 0, life: 1.1 + Math.random() * 0.8, colour: i % 3 ? colour : second, size: 1.6 + Math.random() * 1.6 });
    }
    sound.burst((x / stage.view.width) * 1.6 - 0.8);
  };

  const loop = createLoop((dt) => {
    const { ctx } = stage;
    if (showing > 0) {
      showing -= dt;
      nextLaunch -= dt;
      if (nextLaunch <= 0) {
        const place = EARLY[early];
        if (place) launch(place[0], place[1], true);
        else launch();
        nextLaunch = place ? 0.28 : 0.32 + Math.random() * 0.5;
        early += 1;
      }
    }
    stage.begin();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    rockets = rockets.filter((rocket) => {
      rocket.vy += 520 * dt;
      rocket.y += rocket.vy * dt;
      ctx.strokeStyle = `rgba(${rocket.colour}, 0.9)`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(rocket.x, rocket.y);
      ctx.lineTo(rocket.x, rocket.y - rocket.vy * 0.05);
      ctx.stroke();
      if (rocket.vy < -30 && rocket.y > rocket.targetY) return true;
      burst(rocket.x, rocket.y, rocket.colour);
      return false;
    });
    sparks = sparks.filter((spark) => {
      const air = Math.exp(-2.1 * dt);
      spark.vx *= air;
      spark.vy = spark.vy * air + 78 * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.age += dt;
      const fade = 1 - spark.age / spark.life;
      if (fade <= 0) return false;
      const twinkle = fade < 0.45 && Math.random() < 0.35 ? 0.25 : 1;
      ctx.strokeStyle = `rgba(${spark.colour}, ${(Math.min(1, fade * 1.7) * twinkle).toFixed(2)})`;
      ctx.lineWidth = spark.size;
      ctx.beginPath();
      ctx.moveTo(spark.x, spark.y);
      ctx.lineTo(spark.x - spark.vx * 0.045, spark.y - spark.vy * 0.045);
      ctx.stroke();
      return true;
    });
    // An empty sky costs no battery.
    if (showing <= 0 && rockets.length + sparks.length === 0) loop.stop();
  });

  return {
    launch,
    show(seconds) {
      showing = seconds;
      nextLaunch = 0;
      early = 0;
      loop.start();
    },
    destroy() {
      loop.stop();
      stage.destroy();
    },
  };
}
