import type { GameAudio } from '@shared/audio/game-audio';
import { clamp } from '@shared/utilities/math';
import { Color, Group } from 'three';
import type { Decals } from '../rendering/decals';
import { Herd, type Thing } from '../rendering/herd';
import type { Layout, Lightable, LightKind } from './layout';
import type { LightMap, Pool } from '../rendering/light-map';
import type { ShapeName, Shapes } from '../rendering/models';
import type { Sprites } from '../rendering/sprites';
import { toyMaterial } from '../rendering/toy-material';
import type { World } from '../rendering/world';

/** How far the player can see, in metres before and behind the car. */
export const VIEW = { behind: 14, ahead: 128 } as const;

/** Glow of each kind: height, size and strength of the halo; radius and power of the pool on the snow. */
const SHINE: Record<LightKind, { y: number; halo: number; strength: number; radius: number; power: number; toRoad: number; colour: string }> = {
  lantern: { y: 1.95, halo: 3.4, strength: 0.62, radius: 6.5, power: 0.62, toRoad: 0.7, colour: '#ffc978' },
  lamp: { y: 4.6, halo: 4.4, strength: 0.66, radius: 8, power: 0.62, toRoad: 0.3, colour: '#ffcf85' },
  party_tree: { y: 2.6, halo: 6.5, strength: 0.3, radius: 6.5, power: 0.5, toRoad: 0.6, colour: '#ffc07c' },
  garland: { y: 4.4, halo: 7, strength: 0.18, radius: 7.5, power: 0.42, toRoad: 0, colour: '#ffcb8c' },
  cottage: { y: 2.3, halo: 6.5, strength: 0.3, radius: 8.5, power: 0.6, toRoad: 3.4, colour: '#ffc470' },
  tall_house: { y: 3, halo: 7, strength: 0.3, radius: 8.5, power: 0.6, toRoad: 3.2, colour: '#ffc470' },
  wide_house: { y: 2.2, halo: 7, strength: 0.32, radius: 9, power: 0.62, toRoad: 3.4, colour: '#ffc470' },
  gate: { y: 6.6, halo: 11, strength: 0.4, radius: 9, power: 0.7, toRoad: 0, colour: '#ffcf78' },
  clock_tower: { y: 6.5, halo: 6, strength: 0.42, radius: 9, power: 0.5, toRoad: 3, colour: '#ffcc80' },
};

const SHADOWS: Partial<Record<ShapeName, number>> = {
  pine_a: 2.5, pine_b: 2.4, pine_c: 2, party_tree: 2.1, cottage: 3.7, tall_house: 3.4, wide_house: 4.2, clock_tower: 2.7, lamp: 0.5, lantern: 0.7,
};

export interface Lamp extends Lightable {
  readonly pool: Pool;
  /** The middle of its halo. */
  readonly heart: Spot;
  /** 0 asleep, 1 awake. */
  awake: number;
  /** Seconds since it began to wake up, -1 while it sleeps or after it settled. */
  since: number;
  readonly herd: Herd;
  readonly index: number;
}

interface Spot {
  x: number;
  y: number;
  d: number;
}

export interface Scenery {
  readonly root: Group;
  /** The lamp that belongs to each star. */
  readonly byStar: readonly Lamp[];
  readonly gate: Lamp;
  wake(lamp: Lamp): void;
  update(dt: number, d: number, behind: number, time: number): void;
}

export function createScenery(world: World, shapes: Shapes, layout: Layout, lightMap: LightMap, sprites: Sprites, decals: Decals, audio: GameAudio): Scenery {
  const root = new Group();
  const all = [...layout.byStar, ...layout.others];
  const lampPools = all.map(({ kind, thing }) => {
    const { radius, power, toRoad, colour } = SHINE[kind];
    const pool: Pool = { x: thing.x - Math.sign(thing.x) * toRoad, d: thing.d - (toRoad > 2 ? 2 : 0), radius, colour: new Color(colour), power: power * (thing.awake ?? 0) };
    lightMap.add(pool);
    return pool;
  });
  const material = toyMaterial(world);
  const airy = toyMaterial(world, { melt: true });
  const herds = new Map<ShapeName, Herd>();
  for (const [name, things] of layout.things) {
    const herd = new Herd(shapes[name], name === 'garland' || name === 'gate' ? airy : material, things, VIEW.ahead + 100);
    herds.set(name, herd);
    root.add(herd.mesh);
  }
  const lamps: Lamp[] = all.map(({ kind, thing }, i) => {
    const herd = herds.get(kind)!;
    return { kind, thing, pool: lampPools[i]!, heart: heartOf(kind, thing), awake: thing.awake ?? 0, since: -1, herd, index: herd.things.indexOf(thing) };
  });
  const near = [...lamps].sort((a, b) => a.thing.d - b.thing.d);

  const settle = (lamp: Lamp, dt: number): void => {
    lamp.since += dt;
    const { since } = lamp;
    lamp.awake = clamp(since / 0.6);
    const pop = Math.exp(-since * 4.5) * Math.sin(since * 17);
    lamp.herd.setLook(lamp.index, lamp.awake, pop);
    lamp.pool.power = SHINE[lamp.kind].power * (lamp.awake + Math.max(0, pop) * 0.5);
    lightMap.refresh();
    if (since > 1.3) lamp.since = -1;
  };

  return {
    root,
    byStar: lamps.slice(0, layout.byStar.length),
    gate: lamps[layout.byStar.length]!,
    wake(lamp) {
      if (lamp.awake > 0) return;
      lamp.awake = 0.01;
      lamp.since = 0;
      audio.play('lantern', { volume: 0.34, pitch: 0.9 + Math.random() * 0.25, pan: clamp(lamp.thing.x / 9, -0.7, 0.7) });
    },
    update(dt, d, behind, time) {
      for (const [name, herd] of herds) {
        herd.update(d - behind, d + VIEW.ahead);
        const radius = SHADOWS[name];
        if (!radius) continue;
        const [from, to] = herd.window;
        for (let i = from; i < to; i += 1) {
          const thing = herd.things[i]!;
          const ahead = thing.d - d;
          if (ahead > 66 || Math.abs(thing.x) > 24) continue;
          decals.shadow(thing.x, thing.y + 0.05, thing.d, radius * (thing.scale ?? 1), 0.5);
        }
      }
      for (const lamp of near) {
        const ahead = lamp.thing.d - d;
        if (ahead > VIEW.ahead) break;
        if (lamp.since >= 0) settle(lamp, dt);
        if (ahead < -behind || lamp.awake <= 0) continue;
        const { x, y, d: at } = lamp.heart;
        const { halo, strength } = SHINE[lamp.kind];
        const breathe = 0.94 + 0.06 * Math.sin(time * 2.2 + lamp.thing.d);
        const burst = lamp.since >= 0 ? 1 + Math.max(0, 1 - lamp.since * 2.2) * 1.2 : 1;
        sprites.add('glow', x, y, at, halo * breathe * burst, 1, 0.66, 0.32, strength * lamp.awake * Math.min(1.5, burst));
      }
      lightMap.update(d, dt);
    },
  };
}

/** The lamp itself, not the foot of the thing that carries it. */
function heartOf(kind: LightKind, { x, y, d, scale = 1, turn = 0 }: Thing): Spot {
  const house = kind.endsWith('house') || kind === 'cottage' || kind === 'clock_tower';
  const arm = kind === 'lantern' ? -Math.sign(x) * 0.72 : 0;
  return { x: x + arm + (house ? Math.sin(turn) * 2.4 : 0), y: y + SHINE[kind].y * scale, d: d - (house ? 2.2 : 0) };
}
