import type { RandomSource } from '@shared/utilities/random';
import { Color } from 'three';
import type { Thing } from '../rendering/herd';
import type { FlatSpot, Land } from './land';
import type { ShapeName } from '../rendering/models';
import type { Plan, StarSpot } from '../story/plan';
import { STOPS } from './route';
import type { Breathe } from '../rendering/warm-up';

export type LightKind = 'lantern' | 'party_tree' | 'lamp' | 'garland' | 'cottage' | 'tall_house' | 'wide_house' | 'gate' | 'clock_tower';

/** Something with lamps. A star can wake it up. */
export interface Lightable {
  kind: LightKind;
  thing: Thing;
}

export interface Layout {
  readonly things: Map<ShapeName, Thing[]>;
  /** One for every star, in the same order. */
  readonly byStar: Lightable[];
  /** Lamps that do not belong to a star. */
  readonly others: Lightable[];
  /** Friends who stand beside the road and wave. */
  readonly snowmen: Thing[];
  readonly penguins: Thing[];
}

const WALLS = ['#f6ead2', '#7fb8a4', '#e77a5f', '#e2a33a', '#7ea6d8', '#d9798a', '#f3d9a4', '#a9c8b4'].map((colour) => new Color(colour));
const ROOFS = ['#c8283f', '#6a4a7c', '#2f7f8c', '#8f1a30', '#1f6b55', '#3a5a9c'].map((colour) => new Color(colour));
const HOUSES = ['cottage', 'tall_house', 'wide_house'] as const;
/** A star wakes something this far ahead of itself, so the player sees it happen. */
const LEAD = 12;

/** Even ground under the houses, before the land is made. */
export function flatSpots(): FlatSpot[] {
  return [{ x: 3.2, d: STOPS.home + 21, radius: 17, level: 1.1 }];
}

/** Decides where every house, lamp, fence and tree stands. */
export async function createLayout(random: RandomSource, plan: Plan, land: Land, dense: number, breathe: Breathe): Promise<Layout> {
  const things = new Map<ShapeName, Thing[]>();
  // Nothing may stand where the camera waits and flies in the first seconds.
  const taken: { x: number; d: number; r: number }[] = [{ x: -7, d: 9, r: 8 }];
  const free = (x: number, d: number, r: number): boolean => taken.every((spot) => (spot.x - x) ** 2 + (spot.d - d) ** 2 > (spot.r + r) ** 2);
  const add = (name: ShapeName, thing: Thing, radius: number): Thing => {
    const list = things.get(name) ?? [];
    list.push(thing);
    things.set(name, list);
    if (radius > 0) taken.push({ x: thing.x, d: thing.d, r: radius });
    return thing;
  };
  const colours = random.shuffle(WALLS);
  let painted = 0;

  const light = (kind: LightKind, d: number, side: number, awake: number): Lightable => {
    const reach = { lantern: 4.75, lamp: 4.9, garland: 0, gate: 0, clock_tower: 11.4, party_tree: random.range(6.6, 7.8), cottage: random.range(9.7, 10.8), tall_house: random.range(9.4, 10.4), wide_house: random.range(10.2, 11.2) }[kind];
    const x = side * reach;
    const house = kind.endsWith('house') || kind === 'cottage';
    const turn = house || kind === 'clock_tower' ? side * -random.range(0.38, 0.62) : kind === 'lantern' && side > 0 ? Math.PI : 0;
    const thing: Thing = { x, d, y: reach === 0 ? 0 : land.height(x, d) - 0.06, turn, awake };
    if (house) {
      painted += 1;
      thing.wall = colours[painted % colours.length]!;
      thing.roof = ROOFS[(painted * 5 + 1) % ROOFS.length]!;
      thing.scale = random.range(0.94, 1.06);
    }
    if (kind === 'party_tree') thing.scale = random.range(0.85, 1.15);
    add(kind, thing, house || kind === 'clock_tower' ? 4.6 : reach === 0 ? 0 : 1.7);
    return { kind, thing };
  };

  const byStar = plan.stars.map((star, index) => light(kindFor(star, index, random), star.d + LEAD, index % 2 ? 1 : -1, 0));
  await breathe();
  const others = [light('gate', STOPS.village, 1, 0), light('clock_tower', 442, -1, 1)];
  // Neighbours between the lines of stars. Some are still awake.
  for (const side of [-1, 1]) {
    for (let d = STOPS.village + 16; d < STOPS.hill - 24; d += 7) {
      if (free(side * 10.2, d, 4.4)) others.push(light(random.pick(HOUSES), d, side, random.chance(0.45) ? 1 : 0));
      else if (free(side * 21, d, 4.4)) others.push(behind(side, d));
    }
    for (let d = STOPS.village + 30; d < STOPS.hill; d += 26) if (free(side * 4.9, d, 1.5)) others.push(light('lamp', d, side, 1));
    for (let d = -26; d < STOPS.village; d += 34) if (free(side * 4.8, d, 1.5)) others.push(light('lantern', d, side, 1));
  }

  /** A second row of houses, so the village feels deep. */
  function behind(side: number, d: number): Lightable {
    const house = light(random.pick(HOUSES), d, side, random.chance(0.6) ? 1 : 0);
    house.thing.x = side * random.range(20, 24);
    house.thing.y = land.height(house.thing.x, d) - 0.1;
    taken[taken.length - 1]!.x = house.thing.x;
    return house;
  }

  await breathe();
  // Somebody is always there to wave.
  const snowmen: Thing[] = [];
  const penguins: Thing[] = [];
  for (let d = 38; d < STOPS.yard; d += random.range(26, 40)) {
    const side = random.chance(0.5) ? 1 : -1;
    const x = side * random.range(5.9, 6.9);
    if (!free(x, d, 1)) continue;
    taken.push({ x, d, r: 1.2 });
    if (random.chance(0.4)) snowmen.push({ x, d, y: land.height(x, d) - 0.1, scale: random.range(0.8, 1.05) });
    else for (let i = 0; i < random.int(1, 3); i += 1) penguins.push({ x: x + i * 0.95 * side, d: d + i * 0.5, y: 0, scale: random.range(0.95, 1.4) });
  }

  // Fences in short rows.
  for (const side of [-1, 1]) {
    for (let d = -40; d < STOPS.yard - 10; d += 4) {
      const inRow = Math.sin(d * 0.045 + side * 2) > 0.1;
      if (inRow && d !== 0 && free(side * 5.6, d, 1.2)) add('fence', { x: side * 5.6, d, y: land.height(side * 5.6, d) - 0.12, turn: Math.PI / 2 + random.range(-0.05, 0.05) }, 0);
    }
  }

  // Trees fill what is left: a deep forest, a few between the houses, a dark wall behind the home.
  for (let d = -118; d < STOPS.home + 118; d += 2.6 / dense) {
    await breathe();
    for (const side of [-1, 1]) {
      const village = d > STOPS.village - 6 && d < STOPS.hill - 8;
      const yard = d > STOPS.yard;
      if (village && random.chance(0.55)) continue;
      const x = side * ((village ? 15 : yard ? 12 : 7.2) + random.next() ** 1.4 * 30);
      const size = random.range(0.72, 1.2);
      if (!free(x, d, 1.6 * size) || (yard && Math.abs(x) < 13 && d < STOPS.home + 32)) continue;
      const name = random.pick(['pine_a', 'pine_a', 'pine_b', 'pine_c'] as const);
      add(name, { x, d, y: land.height(x, d) - 0.12, turn: random.range(0, 6.28), scale: size, tall: random.range(0.92, 1.12) }, 1.1 * size);
      if (random.chance(0.12) && d < STOPS.yard - 12 && free(side * 6.4, d, 1)) add('heap', { x: side * 6.4, d, y: land.height(side * 6.4, d) - 0.1, turn: random.range(0, 6), scale: random.range(0.7, 1.2) }, 0.8);
    }
  }
  return { things, byStar, others, snowmen, penguins };
}

function kindFor(star: StarSpot, index: number, random: RandomSource): LightKind {
  const d = star.d + LEAD;
  if (d < STOPS.village - 8) return index % 5 === 1 || index % 5 === 4 ? 'party_tree' : 'lantern';
  if (d > STOPS.hill - 16) return index % 4 === 3 ? 'party_tree' : 'lantern';
  const kinds = [random.pick(HOUSES), random.pick(HOUSES), 'lamp', 'garland'] as const;
  return kinds[Math.floor(index % 4)]!;
}
