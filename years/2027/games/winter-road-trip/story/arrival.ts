import { createTimeline } from '@shared/animations/timeline';
import { easeInOut, easeOut, easeOutBack } from '@shared/animations/easing';
import type { Chase } from '../driving/camera';
import type { Home } from './home';
import type { Play } from './play';
import { STOPS } from '../landscape/route';

/** Where the car comes to rest. */
export const PARK = { x: -0.8, d: STOPS.home - 1, twist: -0.62 } as const;
/** The brakes start here. */
const BRAKE = PARK.d - 31;

export interface Arrival {
  /** True as soon as the car drives by itself. */
  readonly begun: boolean;
  readonly over: boolean;
  /** The speed the car may still have at its present place. */
  limit(d: number): number;
  update(dt: number, time: number): void;
}

/** The last seconds of the year: slide, honk, light after light, the door, and everybody who waited. */
export function createArrival(play: Play, home: Home, chase: Chase, onHome: () => void): Arrival {
  const { car, audio, bits } = play;
  const timeline = createTimeline();
  let begun = false;
  let parked = false;
  let over = false;

  const celebrate = (): void => {
    const later = timeline.after;
    audio.play('honk', { volume: 0.9 });
    later(0.12, () => car.shake(0.3, 0));
    later(0.62, () => audio.play('honk', { volume: 0.9 }));
    later(1.05, () => {
      void timeline.play(1.5, (t) => { home.windows = t; }, (t) => t);
      ['G4', 'B4', 'D5', 'G5', 'A5', 'B5', 'D6'].forEach((note, i) => audio.note(note, { instrument: 'celesta', strength: 0.55, delay: i * 0.17 }));
    });
    later(1.5, () => void timeline.play(1.2, (t) => { home.tree = t; }, easeOut));
    later(2.35, () => {
      audio.play('discover', { volume: 0.8 });
      void timeline.play(0.75, (t) => { home.door = t; }, easeOutBack);
    });
    later(2.45, () => chase.show('hug', 2.6));
    later(2.6, () => {
      home.outside = 0;
      audio.play('giggle', { volume: 0.7 });
      audio.play('giggle', { volume: 0.5, pitch: 1.25, delay: 0.5 });
    });
    later(2.9, () => audio.play('yip', { volume: 0.7 }));
    later(4.7, () => {
      audio.play('sparkle');
      car.shake(0.8, 0);
      bits.sparkle(car.x, 3.6, car.d, 26, 6);
      bits.confetti(car.x, 3.4, car.d, 30, 0);
      over = true;
      onHome();
    });
  };

  return {
    get begun() {
      return begun;
    },
    get over() {
      return over;
    },
    limit(d) {
      if (d < BRAKE) return Infinity;
      return Math.sqrt(Math.max(0, 2 * 4.1 * (PARK.d - d))) + 0.02;
    },
    update(dt, time) {
      timeline.update(dt);
      if (!begun && car.d > BRAKE - 14) {
        begun = true;
        chase.show('home', 3.6);
      }
      if (!begun) return;
      car.aim = PARK.x;
      const left = PARK.d - car.d;
      if (left < 9 && !parked) {
        const t = Math.min(1, 1 - left / 9);
        car.twist = PARK.twist * easeInOut(t);
        if (Math.sin(time * 40) > 0.2) bits.puff(car.x + 0.6, 0.1, car.d - 1, 2, 2.4, 2);
      }
      if (parked || left > 0.12) return;
      parked = true;
      car.speed = 0;
      audio.play('crunch', { volume: 0.7 });
      car.shake(0.9, 1);
      timeline.after(0.35, celebrate);
    },
  };
}
