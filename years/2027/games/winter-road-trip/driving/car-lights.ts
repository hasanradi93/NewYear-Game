import type { Play } from '../story/play';

const TAIL = { x: 0.715, y: 0.9, back: 1.72 } as const;
const HEAD = { x: 0.62, y: 0.95, ahead: 1.75 } as const;
const PIPE = { x: 0.52, y: 0.42, back: 2 } as const;

/** Halos around the lamps of the car and small clouds from the exhaust pipe. */
export function createCarLights({ car, sprites, bits, world }: Play): { update(dt: number): void } {
  let waiting = 0;
  let before = 0;
  let brake = 0;

  return {
    update(dt) {
      const c = Math.cos(car.yaw + car.twist);
      const s = Math.sin(car.yaw + car.twist);
      const slower = dt > 0 && car.speed < before - 2.5 * dt;
      before = car.speed;
      brake += ((slower ? 1 : 0) - brake) * Math.min(1, dt * 9);
      // Each lamp sits to the side and behind or ahead of the middle of the car, turned with it.
      for (let side = -1; side <= 1; side += 2) {
        const tail = side * TAIL.x;
        sprites.add('glow', car.x + tail * c + TAIL.back * s, car.y + TAIL.y, car.d + tail * s - TAIL.back * c, 1.15 + brake * 0.9, 1, 0.24, 0.16, 0.42 + brake * 0.5);
        const head = side * HEAD.x;
        sprites.add('glow', car.x + head * c - HEAD.ahead * s, car.y + HEAD.y, car.d + head * s + HEAD.ahead * c, 2.2, 1, 0.86, 0.6, 0.42 * world.uniforms.uBeam.value);
      }
      waiting -= dt * (1 + car.speed * 0.12);
      if (waiting > 0 || car.y > 0.4) return;
      waiting = 0.42;
      bits.smoke(car.x + PIPE.x * c + PIPE.back * s, PIPE.y, car.d + PIPE.x * s - PIPE.back * c);
    },
  };
}
