import type { ParticleOptions, Particles } from '@shared/animations/particles';
import { sparkSprite } from '@shared/animations/sprites';
import { smoothstep } from '@shared/utilities/math';
import type { Point } from '../drawing/lines';
import type { Picture, PictureName } from '../drawing/pictures';
import { GOLD, heartSprite, puffSprite } from './star-sprites';

/** How a finished picture is held in this moment. */
export interface Pose {
  x: number;
  y: number;
  turn: number;
  scale: number;
  /** 1 is the wing as it was drawn, -1 is the wing all the way down. */
  flap: number;
  /** Brightness of the little lights inside. */
  lamp: number;
}

/** The lantern hangs from its top star. */
const HOOK = -110;

/** Two quick beats, then a rest. One round lasts one second. */
function heartbeat(t: number): number {
  const phase = t % 1;
  const thump = (at: number, power: number): number => power * Math.exp(-(((phase - at) / 0.07) ** 2));
  return thump(0.12, 1) + thump(0.36, 0.62);
}

/** Small movements that make each picture live. `time` is in seconds since it was finished, `life` grows from 0 to 1. */
export function poseOf(name: PictureName, time: number, life: number, pose: Pose): Pose {
  pose.x = 0;
  pose.y = 0;
  pose.turn = 0;
  pose.scale = 1;
  pose.flap = 1;
  pose.lamp = life;
  if (name === 'house') {
    pose.scale = 1 + 0.014 * life * Math.sin(time * 2.1);
    pose.lamp = life * (0.86 + 0.1 * Math.sin(time * 5.3) + 0.06 * Math.sin(time * 11.7));
  } else if (name === 'lantern') {
    pose.turn = life * (0.17 * Math.sin(time * 1.9) * Math.exp(-time * 0.05));
    pose.x = HOOK * Math.sin(pose.turn);
    pose.y = HOOK * (1 - Math.cos(pose.turn));
    pose.lamp = life * (0.84 + 0.1 * Math.sin(time * 6.1) + 0.08 * Math.sin(time * 13.3));
  } else if (name === 'heart') {
    const beat = heartbeat(time / 1.2);
    pose.scale = 1 + life * 0.075 * beat;
    pose.lamp = life * (0.35 + 0.6 * beat);
  } else {
    // A few strong beats, then it glides with open wings.
    const beating = life * (1 - smoothstep(0.35, 0.8, Math.sin(time * 1.15 - 1.4)));
    pose.flap = 1 - beating * (0.6 - 0.6 * Math.cos(time * 6.4));
    pose.y = life * 3 * Math.sin(time * 1.4) + beating * 5 * Math.sin(time * 6.4 + 0.5);
    pose.turn = life * -0.07;
  }
  return pose;
}

type Breath = Omit<ParticleOptions, 'x' | 'y'> & {
  /** Where it begins and how wide it is spread, in picture units. */
  readonly from: readonly [number, number, number];
};

const about = (range: number): number => (Math.random() * 2 - 1) * range;

/** Small things that leave a living picture: smoke, sparks, tiny hearts, shining dust. Sizes are in picture units. */
const BREATHS: Record<PictureName, () => Breath> = {
  house: () => ({ from: [56, -104, 3], sprite: puffSprite('198, 210, 255'), vx: 5 + about(3), vy: -17, size: 15 + about(3), shrink: 3.6, life: 3.4, fadeIn: 0.5, spin: about(0.6) }),
  lantern: () => ({ from: [0, 8, 9], sprite: sparkSprite(GOLD), glow: true, vx: about(9), vy: -34 + about(8), size: 8 + about(3), life: 2.2, fadeIn: 0.3, spin: about(2) }),
  heart: () => ({ from: [0, -40, 58], sprite: heartSprite('255, 140, 170'), glow: true, vx: about(7), vy: -30 + about(8), size: 15 + about(5), shrink: 0.6, life: 2.4, fadeIn: 0.4, drag: 0.3 }),
  bird: () => ({ from: [-40, 30, 40], sprite: sparkSprite('190, 236, 255'), glow: true, vx: -16 + about(8), vy: 12 + about(10), size: 9 + about(4), life: 1.8, fadeIn: 0.2, spin: about(2) }),
};
/** Seconds between two of them. */
const EVERY: Record<PictureName, number> = { house: 0.42, lantern: 0.16, heart: 0.3, bird: 0.1 };

/** Lets small things leave a living picture. `spotAt` turns picture units into screen pixels. */
export function createBreathing(sparkles: Particles) {
  let air = 0;
  return (dt: number, { name, side }: Picture, unit: number, spotAt: (point: Point) => Point): void => {
    air += dt;
    if (air < EVERY[name]) return;
    air = 0;
    const { from: [x, y, spread], vx = 0, vy = 0, size = 10, ...looks } = BREATHS[name]();
    const spot = spotAt({ x: side * (x + about(spread)), y: y + about(spread / 2) });
    sparkles.add({ ...looks, ...spot, vx: vx * unit * side, vy: vy * unit, size: size * unit });
  };
}
