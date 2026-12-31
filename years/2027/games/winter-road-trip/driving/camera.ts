import { easeInOut } from '@shared/animations/easing';
import type { Viewport } from '@shared/game-engine/viewport';
import { clamp, damp, lerp } from '@shared/utilities/math';
import { Vector3, type PerspectiveCamera } from 'three';
import type { Car } from './car';

/** Where the eye is, measured from the car: right, up, behind; and the point it looks at. */
interface Shot {
  x: number; y: number; back: number;
  lookX: number; lookY: number; lookAhead: number;
  lens: number;
}

/** greet: the car from the front. drive: from behind and above. home: car and house. hug: closer to the open door. */
type ShotName = 'greet' | 'drive' | 'home' | 'hug';

export interface Chase {
  /** Fly to another view. */
  show(name: ShotName, seconds: number): void;
  shake(power: number): void;
  frame(view: Viewport): void;
  update(dt: number, time: number): void;
}

/** How much of the way to the side the camera goes along with the car. */
const FOLLOW = { eye: 0.36, look: 0.42 } as const;

/** Every view for tall (0) and wide (1) screens, and everything between. */
function shotsFor(wide: number): Record<ShotName, Shot> {
  const mix = (tall: Shot, broad: Shot): Shot => {
    const shot = { ...tall };
    for (const key of Object.keys(shot) as (keyof Shot)[]) shot[key] = lerp(tall[key], broad[key], wide);
    return shot;
  };
  return {
    greet: mix({ x: -4.4, y: 2.1, back: -9.4, lookX: 0.1, lookY: 2.5, lookAhead: 0, lens: 48 }, { x: -5.2, y: 1.9, back: -7.4, lookX: 1.6, lookY: 1.9, lookAhead: 0, lens: 38 }),
    drive: mix({ x: 0, y: 8.7, back: 12.4, lookX: 0, lookY: 0.8, lookAhead: 10, lens: 54 }, { x: 0, y: 7, back: 11, lookX: 0, lookY: 0.9, lookAhead: 9.5, lens: 43 }),
    home: mix({ x: -0.8, y: 4.2, back: 14.6, lookX: 1.9, lookY: 4.5, lookAhead: 14, lens: 53 }, { x: 2.2, y: 3.3, back: 12, lookX: 3.3, lookY: 2.9, lookAhead: 14, lens: 40 }),
    hug: mix({ x: -1.5, y: 3.8, back: 13.8, lookX: 2, lookY: 4.1, lookAhead: 12, lens: 50.5 }, { x: 1.9, y: 3, back: 10.8, lookX: 3, lookY: 2.5, lookAhead: 14, lens: 37 }),
  };
}

/** A calm camera on soft springs. It never rolls, and turns only as far as the road. */
export function createChase(camera: PerspectiveCamera, car: Car, still: boolean): Chase {
  let shots = shotsFor(0);
  let goal: ShotName = 'greet';
  const now: Shot = { ...shots.greet };
  const from: Shot = { ...now };
  let around = false;
  let blend = 1;
  let blendTime = 1;
  let drive = 0;
  let driveFrom = 0;
  let x = 0;
  let look = 0;
  let tremble = 0;
  let rush = 0;
  let rise = 0;
  const target = new Vector3();
  camera.near = 0.3;
  camera.far = 420;

  /** From the front to the back, around the left side of the car and never through it. */
  const swing = (end: Shot, t: number): void => {
    const angle = lerp(Math.atan2(from.x, from.back), Math.atan2(end.x, end.back), t);
    const reach = lerp(Math.hypot(from.x, from.back), Math.hypot(end.x, end.back), t);
    now.x = Math.sin(angle) * reach;
    now.back = Math.cos(angle) * reach;
    now.lookAhead = lerp(from.lookAhead, end.lookAhead, t ** 3);
    now.lookY = lerp(from.lookY, end.lookY, t ** 2);
  };

  return {
    show(name, seconds) {
      Object.assign(from, now);
      around = goal === 'greet';
      goal = name;
      driveFrom = drive;
      blend = 0;
      blendTime = still ? 0.01 : seconds;
    },
    shake(power) {
      if (!still) tremble = Math.min(0.5, tremble + power);
    },
    frame(view) {
      shots = shotsFor(clamp((view.width / view.height - 0.5) / 0.95));
      if (blend >= 1) Object.assign(now, shots[goal]);
    },
    update(dt, time) {
      const end = shots[goal];
      blend = Math.min(1, blend + dt / blendTime);
      const t = easeInOut(blend);
      for (const key of Object.keys(now) as (keyof Shot)[]) now[key] = lerp(from[key], end[key], blend < 1 ? t : 1);
      if (around && blend < 1) swing(end, t);
      drive = lerp(driveFrom, goal === 'drive' ? 1 : 0, t);
      x = damp(x, car.x * FOLLOW.eye, 5, dt);
      look = damp(look, car.x * FOLLOW.look, 6, dt);
      rise = damp(rise, car.y * 0.4, 6, dt);
      rush = damp(rush, still ? 0 : clamp((car.speed - 12) / 8) * 5, 1.5, dt);
      tremble = damp(tremble, 0, 7, dt);
      const breathe = goal === 'greet' && !still ? Math.sin(time * 0.35) : 0;
      const shakeX = Math.sin(time * 61) * tremble * 0.35;
      const shakeY = Math.sin(time * 47 + 1) * tremble * 0.5;
      camera.position.set(now.x + x * drive + breathe * 0.7 + shakeX, now.y + rise * drive + shakeY + Math.abs(breathe) * 0.15, -(car.d - now.back));
      target.set(now.lookX + look * drive, now.lookY + rise * drive * 0.8 + shakeY * 0.6, -(car.d + now.lookAhead));
      camera.lookAt(target);
      const lens = now.lens + rush * drive;
      if (Math.abs(camera.fov - lens) < 0.01) return;
      camera.fov = lens;
      camera.updateProjectionMatrix();
    },
  };
}
