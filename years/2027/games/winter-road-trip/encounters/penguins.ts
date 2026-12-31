import { clamp } from '@shared/utilities/math';
import { Color, Group } from 'three';
import { Herd, type Thing } from '../rendering/herd';
import type { BumpSpot } from '../story/plan';
import type { Play } from '../story/play';
import { pose } from '../rendering/pose';
import { toyMaterial } from '../rendering/toy-material';

const SCARVES = ['#e0344b', '#f2b53f', '#3bb2a4', '#e77a5f', '#8a6bd0'].map((colour) => new Color(colour));
const HATS = ['#f2b53f', '#c8283f', '#2f9f9a', '#f6ead2', '#6a4a9c'].map((colour) => new Color(colour));
const SHOULDER = 0.72;
/** The driver honks this far away, late enough to see their faces. */
const HONK_AT = 18;

interface Penguin extends Thing {
  mode: 'watch' | 'cross' | 'panic' | 'safe';
  /** Walking direction, 1 is to the right. */
  way: number;
  phase: number;
  hop: number;
  hurry: number;
  group: number;
}

export interface Penguins {
  readonly root: Group;
  update(dt: number, time: number, near: number, far: number): void;
}

/** Families of penguins that cross the road, and others who came to watch. They always get away in time. */
export function createPenguins(play: Play, crossings: readonly BumpSpot[], watchers: readonly Thing[]): Penguins {
  const { car, audio, bits, random, decals, land } = play;
  const birds: Penguin[] = watchers.map((thing) => ({ ...thing, mode: 'watch', way: 1, phase: random.range(0, 6), hop: 0, hurry: 0, group: -1 }));
  crossings.forEach(({ d }, group) => {
    const way = random.chance(0.5) ? 1 : -1;
    for (let i = 0; i < 5; i += 1) {
      const small = i > 0;
      birds.push({ x: way * (2 - i * 1.35), y: 0, d: d + Math.sin(i * 1.4) * 0.35, scale: small ? random.range(0.95, 1.12) : 1.5, mode: 'cross', way, phase: i * 1.3, hop: 0, hurry: 0, group });
    }
  });
  birds.sort((a, b) => a.d - b.d);
  birds.forEach((bird, index) => {
    bird.wall = SCARVES[index % 5]!;
    bird.roof = HATS[(index * 2 + 1) % 5]!;
  });
  const material = toyMaterial(play.world);
  const bodies = new Herd(play.shapes.penguin, material, birds, 150);
  const wings = new Herd(play.shapes.wing, material, birds.flatMap((bird) => [bird, bird]), 150);
  const root = new Group();
  root.add(bodies.mesh, wings.mesh);
  const honked = new Set<number>();

  const alarm = (group: number): void => {
    honked.add(group);
    audio.play('honk');
    car.shake(0.7, 0);
    birds.forEach((bird) => {
      if (bird.group !== group) return;
      bird.mode = 'panic';
      bird.hop = 1;
      // Everybody runs to the nearer side.
      if (Math.abs(bird.x) > 0.5) bird.way = Math.sign(bird.x);
      bird.hurry = random.range(3.4, 4.6);
      audio.play('squeak', { delay: 0.1 + random.next() * 0.5, pitch: random.range(0.85, 1.35), volume: 0.6, pan: clamp(bird.x / 5, -0.6, 0.6) });
    });
  };

  const walk = (bird: Penguin, dt: number): void => {
    const ahead = bird.d - car.d;
    if (bird.mode === 'cross') {
      if (ahead < 46 && ahead > 0) bird.x += bird.way * 0.55 * dt;
      if (ahead < HONK_AT && !honked.has(bird.group)) alarm(bird.group);
    } else if (bird.mode === 'panic') {
      bird.x += bird.way * bird.hurry * dt;
      if (random.next() < dt * 5) bits.puff(bird.x, 0.1, bird.d, 1, 1.2);
      // The car waits until everybody is off the road.
      if (Math.abs(bird.x) < 3.4 && ahead > 0) car.slow(0.36);
      if (Math.abs(bird.x) > 5.3) bird.mode = 'safe';
    }
    bird.y = land.height(bird.x, bird.d) - 0.03;
  };

  return {
    root,
    update(dt, time, near, far) {
      bodies.update(near, far);
      wings.update(near, far);
      const [from, to] = bodies.window;
      for (let index = from; index < to; index += 1) {
        const bird = birds[index]!;
        const ahead = bird.d - car.d;
        if (ahead > 90) continue;
        walk(bird, dt);
        const scale = bird.scale ?? 1;
        const panic = bird.mode === 'panic';
        const cheer = bird.mode === 'watch' || bird.mode === 'safe' ? clamp(1 - Math.abs(ahead - 5) / 14) : 0;
        const pace = panic ? 21 : bird.mode === 'cross' ? 8 : 9;
        const step = Math.sin(time * pace + bird.phase);
        bird.hop = Math.max(0, bird.hop - dt * 2.4);
        const jump = Math.sin(bird.hop * Math.PI) * 0.9 + Math.abs(step) * (panic ? 0.16 : 0.05) + cheer * Math.abs(Math.sin(time * 7 + bird.phase)) * 0.45;
        const toCar = clamp(-bird.x * 0.16, -1, 1);
        const facing = bird.mode === 'cross' || panic ? bird.way * 1.45 : toCar;
        const lean = step * (panic ? 0.3 : bird.mode === 'cross' ? 0.15 : 0.05);
        bodies.setMatrix(index, pose(bird.x, bird.y + jump, bird.d, facing, panic ? 0.16 : 0, lean, scale));
        const open = Math.max(panic ? 1.15 + Math.sin(time * 34 + bird.phase) * 0.7 : 0.22, cheer * (1.7 + Math.sin(time * 15 + bird.phase) * 0.6));
        for (const side of [-1, 1]) {
          const out = side * 0.38 * scale;
          // The left wing is the right one, turned around.
          const turn = side > 0 ? facing : facing + Math.PI;
          const at = pose(bird.x + Math.cos(facing) * out, bird.y + jump + SHOULDER * scale, bird.d + Math.sin(facing) * out, turn, 0, side * lean + 0.1 + open * 0.9, scale);
          wings.setMatrix(index * 2 + (side > 0 ? 1 : 0), at);
        }
        if (ahead < 50) decals.shadow(bird.x, bird.y, bird.d, 0.55 * scale, 0.6 - Math.min(0.4, jump * 0.4));
      }
    },
  };
}
