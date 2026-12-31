import { easeInOut } from '@shared/animations/easing';
import { clamp } from '@shared/utilities/math';
import { Color, Group } from 'three';
import { Herd } from '../rendering/herd';
import type { BumpKind, BumpSpot } from '../story/plan';
import type { Play } from '../story/play';
import { pose } from '../rendering/pose';
import { toyMaterial } from '../rendering/toy-material';

const PAPERS = ['#e2495c', '#2f9f9a', '#f2b53f', '#8a6bd0'].map((colour) => new Color(colour));
const RIBBONS = ['#fff1d6', '#f2b53f', '#c8283f', '#fff1d6'].map((colour) => new Color(colour));
const FROST = [0.8, 0.93, 1] as const;
/** The plank begins and ends this far from the middle of the ramp, and is this high. */
const RAMP = { from: -1.9, to: 1.55, high: 1.05 } as const;

type Solid = Extract<BumpKind, 'heap' | 'surprise' | 'ramp'>;

interface Bump extends BumpSpot {
  hit: number;
}

export interface Bumps {
  readonly root: Group;
  update(dt: number, time: number, near: number, far: number): void;
}

/** Heaps of snow, gifts, ramps and frozen puddles. All of them are more fun than harm. */
export function createBumps(play: Play, spots: readonly BumpSpot[], onGift: () => void): Bumps {
  const { car, bits, audio, decals, sprites, random } = play;
  const root = new Group();
  const material = toyMaterial(play.world, { shine: 0.12 });
  const list = (kind: BumpKind): Bump[] => spots.filter((spot) => spot.kind === kind).map((spot) => ({ ...spot, hit: -1 }));
  const herd = (kind: Solid, bumps: Bump[]): Herd => {
    const made = new Herd(play.shapes[kind], material, bumps.map(({ x, d }, i) => ({ x, d, y: 0, awake: 1, turn: kind === 'surprise' ? 0.4 : 0, wall: PAPERS[i % 4]!, roof: RIBBONS[i % 4]! })), 150);
    root.add(made.mesh);
    return made;
  };
  const heaps = list('heap');
  const gifts = list('surprise');
  const ramps = list('ramp');
  const puddles = list('ice');
  const heapHerd = herd('heap', heaps);
  const giftHerd = herd('surprise', gifts);
  const rampHerd = herd('ramp', ramps);
  const herds = [heapHerd, giftHerd, rampHerd];
  let whirl = -1;
  let whirlWay = 1;

  const touches = (bump: Bump, wide: number, long: number): boolean => Math.abs(bump.x - car.x) < wide && Math.abs(bump.d - car.d) < long;

  const splash = (heap: Bump): void => {
    heap.hit = 0;
    audio.play('snowPuff');
    audio.play('crunch', { volume: 0.8, delay: 0.04 });
    audio.play('yip', { volume: 0.4, delay: 0.35 });
    bits.puff(heap.x, 0.5, heap.d + 0.6, 34, 5.2, car.speed * 0.62);
    car.wearSnow(6.5);
    car.shake(1.5, car.x > heap.x ? 1 : -1);
    car.slow(0.52);
    play.shake(0.32);
  };

  const unwrap = (gift: Bump): void => {
    gift.hit = 0;
    audio.play('gift');
    bits.confetti(gift.x, 1.1, gift.d + 0.5, 46, car.speed * 0.85);
    bits.sparkle(gift.x, 1.2, gift.d + 0.5, 12, 5);
    car.shake(0.7, 0);
    onGift();
  };

  const climb = (ramp: Bump): void => {
    const along = car.d - ramp.d;
    if (ramp.hit >= 0 || along < RAMP.from || Math.abs(car.x - ramp.x) > 1.75) return;
    if (along < RAMP.to) {
      car.ride((clamp((along - RAMP.from) / (RAMP.to - RAMP.from))) * RAMP.high);
      return;
    }
    if (along > RAMP.to + 2) return;
    ramp.hit = 0;
    car.jump(7.7);
    audio.play('whoosh', { volume: 0.9 });
    audio.play('yip', { delay: 0.25, volume: 0.5 });
    bits.puff(car.x, 0.8, car.d - 1, 10, 2.6, 3);
  };

  const slide = (dt: number): void => {
    if (whirl < 0) return;
    whirl += dt;
    const t = clamp(whirl / 1.15);
    car.twist = easeInOut(t) * Math.PI * 2 * whirlWay;
    if (random.next() < dt * 30) bits.trail(car.x, 0.3, car.d - 1.4, FROST);
    if (t < 1) return;
    whirl = -1;
    car.twist = 0;
  };

  return {
    root,
    update(dt, time, near, far) {
      for (const item of herds) item.update(near, far);
      heaps.forEach((heap, index) => {
        if (heap.hit < 0 && touches(heap, 1.9, 1.7) && car.y < 0.7) splash(heap);
        if (heap.hit < 0 || heap.hit > 1) return;
        heap.hit += dt;
        heapHerd.setMatrix(index, pose(heap.x, 0, heap.d, 0, 0, 0, 1.08, 0.22 + 0.78 * Math.exp(-heap.hit * 16)));
      });
      gifts.forEach((gift, index) => {
        const ahead = gift.d - car.d;
        if (gift.hit >= 0 || ahead < -4 || ahead > 70) {
          if (gift.hit >= 0) giftHerd.setMatrix(index, pose(gift.x, -5, gift.d, 0, 0, 0, 0.01));
          return;
        }
        if (touches(gift, 1.65, 1.8) && car.y < 1) return unwrap(gift);
        // Gifts cannot wait to be opened.
        const beat = Math.max(0, Math.sin(time * 5.5 + gift.d));
        giftHerd.setMatrix(index, pose(gift.x, beat * 0.32, gift.d, 0.4 + Math.sin(time * 2.7) * 0.2, 0, Math.sin(time * 11) * 0.05 * beat, 1.05, 0.9 + beat * 0.18));
        sprites.add('glow', gift.x, 0.8, gift.d, 3.6, 1, 0.7, 0.45, 0.3);
        decals.shadow(gift.x, 0, gift.d, 0.85, 0.6 - beat * 0.2);
      });
      car.ride(0);
      for (const ramp of ramps) climb(ramp);
      for (const puddle of puddles) {
        if (Math.abs(puddle.d - car.d) < 70) decals.add('ice', puddle.x, 0, puddle.d, 4.4, 5.4, 0.2, 0.55, 0.74, 0.97, 0.95);
        if (puddle.hit >= 0 || !touches(puddle, 1.9, 1.5) || car.y > 0.3) continue;
        puddle.hit = 0;
        whirl = 0;
        whirlWay = car.x > puddle.x ? 1 : -1;
        audio.play('whoosh', { pitch: 1.35, volume: 0.8 });
        audio.play('giggle', { delay: 0.45, volume: 0.6 });
        car.shake(0.4, whirlWay);
      }
      slide(dt);
    },
  };
}
