import type { RandomSource } from '@shared/utilities/random';
import { clamp, damp, lerp } from '@shared/utilities/math';
import { Group, Mesh, Vector2, type Vector3Tuple } from 'three';
import type { Layout } from '../puzzle/layout';
import type { Parts } from '../drawing/models';
import { GOLD, PALE, WHITE, type Sprites, type Tint } from '../drawing/sprites';
import { createTable } from './table';
import { toyMaterial } from '../drawing/toy-material';
import type { World } from '../drawing/world';

/** Half of the inside of the model, made for four by four tiles, plus the wall. */
const HALF = 2.4;
const RIM = 0.182;
const WIDE_OPEN = -0.3;
/** Windows of the village painted in the lid: right, up, size. */
const WINDOWS = [[-0.32, 0.95, 0.42], [0.09, 0.96, 0.36], [0.42, 1.02, 0.32]] as const;
/** The painted moon (see toy-material.ts), as parts of the width and height of the picture: right, up, half width, half height. */
const MOON = [0.53, 0.69, 0.32, 0.14] as const;
const FAIRY: readonly Tint[] = [GOLD, [1, 0.35, 0.28], PALE, [0.35, 0.85, 0.6], GOLD, [0.42, 0.6, 1]];

/** The wooden box, its lid and the velvet table around it. */
export interface Case {
  readonly root: Group;
  /** 0 closed, 1 wide open. The story moves it. */
  open: number;
  /** How strongly the light presses through the gap of the closed lid. */
  leak: number;
  /** Change the size of the box for this garden. */
  fit(layout: Layout, now: boolean): void;
  /** Half of the inside, right now. */
  readonly inside: Vector2;
  update(dt: number, time: number, sprites: Sprites): void;
}

interface Light {
  readonly at: Vector3Tuple;
  readonly size: number;
  readonly tint: Tint;
  readonly phase: number;
}

/** Fairy lights far out of focus: some lie on the velvet around the box, some hang in the room behind it. */
function scatterLights(random: RandomSource): Light[] {
  return Array.from({ length: 44 }, (_, i) => {
    const near = i < 24;
    const a = (i / 24) * Math.PI * 2 + random.range(-0.12, 0.12);
    const size = near ? random.range(0.4, 1.05) : random.range(0.7, 1.7);
    const at: Vector3Tuple = near
      ? [Math.cos(a) * random.range(1.3, 2.4), -1.1, Math.sin(a) * random.range(1.3, 2)]
      : [random.range(-2.6, 2.6), random.range(-0.6, 3.6), random.range(-3.4, -2)];
    return { at, size, tint: near ? FAIRY[i % FAIRY.length]! : FAIRY[(i * 2) % FAIRY.length]!, phase: random.range(0, 40) };
  });
}

/** Stars for the painted sky. One that would stand in front of the moon moves to the other side. */
function scatterStars(random: RandomSource): Light[] {
  return Array.from({ length: 22 }, () => {
    const [x, up] = [random.range(-0.86, 0.86), random.range(0.42, 0.93)];
    const onMoon = Math.hypot((x - MOON[0]) / MOON[2], (up - MOON[1]) / MOON[3]) < 1;
    return { at: [onMoon ? -x : x, up, 0], size: random.range(0.05, 0.15), tint: random.chance(0.6) ? PALE : WHITE, phase: random.range(0, 40) };
  });
}

export function createCase(world: World, parts: Parts, random: RandomSource): Case {
  const root = new Group();
  const box = new Mesh(parts.box, toyMaterial(world, { stretch: 'box' }));
  const lid = new Mesh(parts.lid, toyMaterial(world, { stretch: 'lid', dusk: [0.72, 0.74, 0.84] }));
  const emblem = new Mesh(parts.emblem, toyMaterial(world));
  emblem.rotation.x = -Math.PI / 2;
  const { mesh: table, glow } = createTable(world);
  for (const mesh of [box, lid, emblem]) mesh.frustumCulled = false;
  lid.add(emblem);
  root.add(box, lid, table);
  const { uGrow, uBurst, uJoy } = world.uniforms;
  const grow = uGrow.value;
  const goal = new Vector2(grow.x, grow.y);
  const inside = new Vector2();
  const stars = scatterStars(random);
  const lights = scatterLights(random);

  /** Shine on the picture inside the lid, wherever the lid is right now. */
  const inLid = (sprites: Sprites, picture: 'spark' | 'glow', x: number, up: number, size: number, tint: Tint, strength: number): void => {
    const [c, s] = [Math.cos(lid.rotation.x), Math.sin(lid.rotation.x)];
    sprites.add(picture, x, RIM + up * c + 0.2 * s, lid.position.z + up * s - 0.2 * c, size, tint, strength);
  };

  /** Light and golden dust escape through the gap of the closed lid, in front and on both sides. */
  const leakLight = (sprites: Sprites, power: number, time: number): void => {
    const [x, z] = [HALF + grow.x, HALF + grow.y];
    for (let i = 0; i < 22; i += 1) {
      const front = i < 12;
      const along = front ? (i - 5.5) / 5.5 : ((i - 12) % 5) / 2.5 - 0.8;
      const side = i < 17 ? 1 : -1;
      const beat = 0.75 + 0.25 * Math.sin(time * 2.3 + i * 1.9);
      const [px, pz] = front ? [along * x * 0.95, z] : [side * x, along * z];
      sprites.add('glow', px, RIM - 0.02, pz, 0.9 + 0.4 * beat, GOLD, Math.min(1, power * 0.55 * beat));
      sprites.add('glow', px, RIM - 0.02, pz, 0.36, PALE, Math.min(1, power * 0.6));
      // Golden dust floats up and fades.
      const t = (time * 0.22 + i * 0.377) % 1;
      sprites.add('spark', px * (1 + t * 0.1) + Math.sin(time + i * 2) * 0.12, RIM + t * 1.5, pz + 0.1 + t * 0.15, 0.17 * (1 - t * 0.5), PALE, Math.min(1, power * Math.sin(t * Math.PI) * 0.8));
    }
  };

  const self: Case = {
    root,
    open: 0,
    leak: 1,
    inside,
    fit(layout, now) {
      goal.set((layout.wide - 4) / 2, (layout.deep - 4) / 2);
      if (now) grow.copy(goal);
    },
    update(dt, time, sprites) {
      grow.set(damp(grow.x, goal.x, 5.5, dt), damp(grow.y, goal.y, 5.5, dt));
      const [halfWide, halfDeep, burst] = [HALF + grow.x, HALF + grow.y, uBurst.value * (1 - uJoy.value)];
      inside.set(halfWide - 0.3, halfDeep - 0.3);
      lid.position.set(0, RIM, -halfDeep);
      lid.rotation.x = lerp(Math.PI / 2, WIDE_OPEN, self.open);
      emblem.position.set(0, halfDeep, -0.352);
      emblem.visible = self.open < 0.6;
      const seen = clamp(self.open * 1.6 - 0.6);
      for (const { at, size, tint, phase } of stars) {
        const shine = 0.45 + 0.55 * Math.sin(time * (0.7 + size * 5) + phase);
        inLid(sprites, 'spark', at[0] * (inside.x - 0.1), at[1] * halfDeep * 2, size * (0.8 + shine * 0.5), tint, seen * (0.35 + shine * 0.65));
      }
      for (const [x, up, size] of WINDOWS) inLid(sprites, 'glow', x, up, size * 1.5, GOLD, seen * 0.5);
      for (const { at, size, tint, phase } of lights) {
        const shine = 0.62 + 0.38 * Math.sin(time * 0.6 + phase);
        const behind = at[2] < -1.9 && Math.abs(at[0]) < 1.45 ? self.open * 3 : 0; // the open lid stands there
        sprites.add('bokeh', at[0] * halfWide, at[1], at[2] * halfDeep, size, tint, 0.2 * shine * clamp(1 - behind));
      }
      if (burst > 0.01) {
        sprites.add('glow', 0, 0, 0, 5.4, GOLD, burst ** 2 * 0.6);
        sprites.add('glow', 0, 0, 0, 2.6, PALE, burst ** 2 * 0.6);
      }
      glow.value = 0.16 + self.open * 0.22 + uBurst.value * 1.2 + uJoy.value * 0.5;
      const leak = clamp(1 - self.open * 6) * self.leak * (0.8 + 0.2 * Math.sin(time * 1.7) + clamp(self.open * 50) * 0.7);
      if (leak > 0) leakLight(sprites, leak, time);
    },
  };
  return self;
}
