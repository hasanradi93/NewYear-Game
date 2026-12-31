import { clamp } from '@shared/utilities/math';
import { Color, Group } from 'three';
import { Herd, type Thing } from '../rendering/herd';
import type { BumpSpot } from '../story/plan';
import type { Play } from '../story/play';
import { pose } from '../rendering/pose';
import { toyMaterial } from '../rendering/toy-material';

const SCARVES = ['#c8283f', '#2f9f9a', '#e2a33a', '#6a4a9c'].map((colour) => new Color(colour));
const HATS = ['#2b3350', '#8f1a30', '#1f6b55', '#5b3524'].map((colour) => new Color(colour));
const NECK = 2.2;
/** Where the top of the gift is, seen from the car. */
const GIFT_TOP = 3.75;
const UP = 0.95;
const OFF = 0.75;

interface Snowman extends Thing {
  /** Seconds since the car ran into him, -1 before. */
  hit: number;
  way: number;
  spin: number;
  bounced: boolean;
  /** Where his head came down after the ride on the gift. */
  fallX: number;
  fallD: number;
}

export interface Snowmen {
  readonly root: Group;
  update(dt: number, time: number, near: number, far: number): void;
}

/** Snowmen lose their heads, never their good mood: the head jumps on the gift and hops away. */
export function createSnowmen(play: Play, spots: readonly BumpSpot[], watchers: readonly Thing[]): Snowmen {
  const { car, bits, audio, decals } = play;
  const men: Snowman[] = [...spots.map(({ x, d }) => ({ x, d, y: 0 })), ...watchers].map((thing, index) => ({
    turn: clamp(-thing.x * 0.12, -0.7, 0.7),
    ...thing,
    wall: SCARVES[index % 4]!,
    roof: HATS[(index * 3 + 1) % 4]!,
    hit: -1, way: 1, spin: 0, bounced: false, fallX: 0, fallD: 0,
  }));
  men.sort((a, b) => a.d - b.d);
  const material = toyMaterial(play.world);
  const bodies = new Herd(play.shapes.snowman, material, men, 150);
  const heads = new Herd(play.shapes.snowman_head, material, men, 150);
  const root = new Group();
  root.add(bodies.mesh, heads.mesh);

  const bump = (man: Snowman): void => {
    man.hit = 0;
    man.way = man.x > car.x + 0.1 ? 1 : man.x < car.x - 0.1 ? -1 : play.random.chance(0.5) ? 1 : -1;
    audio.play('snowPuff');
    audio.play('boing', { volume: 0.8 });
    bits.puff(man.x, 0.9, man.d, 20, 4.6, car.speed * 0.5);
    car.shake(1.1, man.way);
    car.slow(0.5);
    play.shake(0.3);
  };

  /** Up, down on the gift, one more hop, then a few bounces in the snow. */
  const fly = (man: Snowman, index: number): void => {
    const t = man.hit;
    man.spin = t * 13;
    let x = man.x;
    let y = NECK;
    let d = man.d;
    if (t < UP) {
      const k = t / UP;
      x = man.x + (car.x - man.x) * k;
      y = NECK + (GIFT_TOP + car.y - NECK) * k + 4 * 2.9 * k * (1 - k);
      d = car.d + 1.6 - 1.9 * k;
    } else {
      if (!man.bounced) {
        man.bounced = true;
        audio.play('boing', { pitch: 1.5, volume: 0.6 });
        car.shake(0.55, -man.way);
        bits.puff(car.x, GIFT_TOP, car.d - 0.3, 5, 2);
        man.fallX = car.x + man.way * 4.4;
        man.fallD = car.d + car.speed * OFF * 0.85;
      }
      const k = (t - UP) / OFF;
      if (k < 1) {
        x = man.fallX - man.way * 4.4 * (1 - k);
        y = (GIFT_TOP + car.y) * (1 - k) + 0.4 * k + 4 * 1.5 * k * (1 - k);
        d = man.fallD - car.speed * OFF * 0.85 * (1 - k);
      } else {
        const hop = k - 1;
        const height = Math.abs(Math.sin(hop * 4.4)) * Math.exp(-hop * 1.5) * 1.5;
        x = man.fallX + man.way * Math.min(1.8, hop * 1.4);
        y = 0.42 + height + play.land.height(x, man.fallD);
        d = man.fallD + Math.min(3, hop * 2.4);
        man.spin = UP * 13 + Math.min(2.4, hop) * 5;
      }
    }
    heads.setMatrix(index, pose(x, y, d, man.turn ?? 0, -man.spin, man.way * man.spin * 0.2));
  };

  return {
    root,
    update(dt, time, near, far) {
      bodies.update(near, far);
      // A flying head travels with the car, so heads stay in the list a little longer.
      heads.update(near - 24, far);
      const [from, to] = heads.window;
      for (let index = from; index < to; index += 1) {
        const man = men[index]!;
        if (man.hit < 0) {
          const close = clamp(1 - Math.abs(man.d - car.d - 6) / 16);
          const wave = Math.sin(time * 6 + man.d) * 0.12 * close;
          bodies.setMatrix(index, pose(man.x, man.y, man.d, man.turn ?? 0, 0, wave * 0.5, man.scale));
          heads.setMatrix(index, pose(man.x + wave * -0.9, man.y + NECK * (man.scale ?? 1), man.d, (man.turn ?? 0) + wave * 2, 0, wave * 1.6, man.scale));
          if (Math.abs(man.d - car.d) < 1.9 && Math.abs(man.x - car.x) < 1.6 && car.y < 1.4) bump(man);
        } else {
          man.hit += dt;
          const flat = 0.26 + Math.exp(-man.hit * 7) * 0.74 + Math.sin(man.hit * 22) * Math.exp(-man.hit * 6) * 0.16;
          bodies.setMatrix(index, pose(man.x, man.y, man.d, man.turn ?? 0, 0, 0, 1, flat));
          fly(man, index);
        }
        if (man.d - car.d < 60) decals.shadow(man.x, man.y, man.d, 1.15 * (man.scale ?? 1), 0.6);
      }
    },
  };
}
