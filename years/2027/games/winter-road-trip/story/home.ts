import { clamp } from '@shared/utilities/math';
import { Color, Group, Mesh } from 'three';
import { Herd, type Thing } from '../rendering/herd';
import type { LightMap, Pool } from '../rendering/light-map';
import type { Play } from './play';
import { pose } from '../rendering/pose';
import { STOPS } from '../landscape/route';
import { toyMaterial } from '../rendering/toy-material';

/** The house stands behind the yard, a little to the right of the road. */
export const HOUSE = { x: 3.1, d: STOPS.home + 20, turn: -0.08 } as const;
const HINGE = [-0.675, 0.55, 2.6] as const;
const DOOR_D = HOUSE.d - 3;
const CHIMNEY = { x: 1.9, y: 9.6, back: 0.6 } as const;

/** A pool of light in the yard that follows the windows, the tree or the door. */
interface YardPool extends Pool {
  by: 'windows' | 'tree' | 'door';
  share: number;
}

interface Friend extends Thing {
  /** Where the hug is waiting. */
  toX: number;
  toD: number;
  late: number;
}

export interface Home {
  readonly root: Group;
  /** Everything the ending controls, from 0 to 1. */
  windows: number;
  tree: number;
  door: number;
  /** Seconds since the family ran out, -1 while they are inside. */
  outside: number;
  update(dt: number, time: number): void;
}

export function createHome(play: Play, lightMap: LightMap): Home {
  const { shapes, world, land, bits, decals, sprites, car } = play;
  const level = land.height(HOUSE.x, HOUSE.d) - 0.08;
  const root = new Group();
  const yard = new Group();
  yard.position.set(HOUSE.x, level, -HOUSE.d);
  yard.rotation.y = HOUSE.turn;
  const house = toyMaterial(world, { awake: 0 });
  const plain = toyMaterial(world);
  const door = new Mesh(shapes.door, plain);
  door.position.set(...HINGE);
  yard.add(new Mesh(shapes.home, house), door);

  const lamps = toyMaterial(world, { awake: 0 });
  const treeSpots = [{ x: -4.6, d: HOUSE.d - 6, scale: 1.5 }, { x: 13.5, d: HOUSE.d - 6, scale: 1.05 }];
  for (const { x, d, scale } of treeSpots) {
    const tree = new Mesh(shapes.party_tree, lamps);
    tree.position.set(x, land.height(x, d) - 0.1, -d);
    tree.scale.setScalar(scale);
    root.add(tree);
  }
  const box = new Mesh(shapes.letter_box, plain);
  box.position.set(7.4, land.height(7.4, STOPS.home + 7), -(STOPS.home + 7));
  box.rotation.y = -0.4;
  root.add(yard, box);

  const coats = ['#c8283f', '#2f8f8a', '#e2a33a', '#6a4a9c'].map((colour) => new Color(colour));
  const hats = ['#f2b53f', '#f6ead2', '#c8283f', '#7fb8a4'].map((colour) => new Color(colour));
  const family: Friend[] = [[1.7, 14.4, 1.25], [4.5, 13.6, 1.18], [3.1, 15.2, 0.82], [5.6, 15, 0.72]].map(([x, near, scale], i) => ({
    x: HOUSE.x, y: -9, d: DOOR_D + i * 0.001, scale, wall: coats[i]!, roof: hats[i]!, toX: x!, toD: HOUSE.d - near!, late: [0, 0.35, 0.15, 0.5][i]!,
  }));
  const people = new Herd(shapes.person, plain, family, 60);
  root.add(people.mesh);
  root.traverse((node) => { node.frustumCulled = false; });

  const warm = new Color('#ffa24e');
  const pools: YardPool[] = [
    { x: HOUSE.x - 0.5, d: HOUSE.d - 6.5, radius: 13, colour: warm, power: 0, by: 'windows', share: 0.5 },
    { x: HOUSE.x + 6, d: HOUSE.d - 4, radius: 8, colour: warm, power: 0, by: 'windows', share: 0.4 },
    { x: treeSpots[0]!.x, d: treeSpots[0]!.d - 1, radius: 9, colour: new Color('#ff9a62'), power: 0, by: 'tree', share: 0.6 },
    { x: HOUSE.x, d: HOUSE.d - 7, radius: 11, colour: new Color('#ffc36a'), power: 0, by: 'door', share: 0.95 },
    { x: 1.4, d: STOPS.home + 2, radius: 10, colour: new Color('#ffc36a'), power: 0, by: 'door', share: 0.62 },
  ];
  pools.forEach((pool) => lightMap.add(pool));
  let smoke = 0;

  /** Small hops from the door to the yard, then jumping for joy. */
  const run = (friend: Friend, index: number, time: number): void => {
    const t = home.outside - friend.late;
    if (home.outside < 0 || t < 0) return;
    const walk = clamp(t / 1.7);
    const ease = walk * (2 - walk);
    const x = HOUSE.x + (friend.toX - HOUSE.x) * ease;
    const d = DOOR_D - 0.6 + (friend.toD - DOOR_D + 0.6) * ease;
    const porch = level + 0.55 * clamp((d - (HOUSE.d - 5.2)) / 1.2);
    const floor = Math.max(porch, land.height(x, d));
    const hop = Math.abs(Math.sin(t * 7.4 + index)) * (walk < 1 ? 0.45 : 0.62);
    const toCar = Math.atan2(car.x - x, d - car.d);
    people.setMatrix(index, pose(x, floor + hop, d, toCar, 0, Math.sin(time * 7 + index * 2) * 0.09, friend.scale, 1 + (hop - 0.3) * 0.16));
    decals.shadow(x, floor, d, 0.5 * (friend.scale ?? 1), 0.55 - hop * 0.4);
  };

  const home: Home = {
    root,
    windows: 0,
    tree: 0,
    door: 0,
    outside: -1,
    update(dt, time) {
      const near = HOUSE.d - car.d;
      root.visible = near < 150;
      if (!root.visible) return;
      house.uniforms.uLook!.value[0] = home.windows;
      lamps.uniforms.uLook!.value[0] = home.tree;
      door.rotation.y = -home.door * 1.95;
      for (const pool of pools) {
        const power = home[pool.by] * pool.share;
        if (Math.abs(pool.power - power) < 0.003) continue;
        pool.power = power;
        lightMap.refresh();
      }
      smoke += dt;
      if (smoke > 0.24 && near < 90) {
        smoke = 0;
        bits.smoke(HOUSE.x + CHIMNEY.x, level + CHIMNEY.y, HOUSE.d + CHIMNEY.back);
      }
      decals.shadow(HOUSE.x + 1.5, level, HOUSE.d, 6.8, 0.5);
      treeSpots.forEach(({ x, d, scale }) => {
        decals.shadow(x, land.height(x, d), d, 2.1 * scale, 0.55);
        sprites.add('glow', x, 3 * scale, d, 8 * scale, 1, 0.66, 0.36, home.tree * 0.34);
      });
      if (home.windows > 0) {
        sprites.add('glow', HOUSE.x - 2.4, level + 2.2, HOUSE.d - 3.2, 5.5, 1, 0.62, 0.28, home.windows * 0.34);
        sprites.add('glow', HOUSE.x + 5, level + 2, HOUSE.d - 2.4, 6.5, 1, 0.62, 0.28, home.windows * 0.36);
        sprites.add('glow', HOUSE.x, level + 5, HOUSE.d - 3, 7, 1, 0.62, 0.28, home.windows * 0.26);
      }
      if (home.door > 0) {
        sprites.add('glow', HOUSE.x, level + 1.7, DOOR_D - 0.4, 7.5, 1, 0.8, 0.42, home.door * 0.6);
        decals.add('beam', HOUSE.x - 0.2, 0.02, HOUSE.d - 9.6, 8, 10, Math.PI + HOUSE.turn, 1, 0.74, 0.34, home.door * 0.5);
      }
      if (home.outside >= 0) {
        home.outside += dt;
        family.forEach((friend, index) => run(friend, index, time));
      }
      people.update(car.d - 40, car.d + 80);
    },
  };
  return home;
}
