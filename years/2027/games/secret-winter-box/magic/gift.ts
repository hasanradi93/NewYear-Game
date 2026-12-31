import { easeOutBack, easeOutElastic } from '@shared/animations/easing';
import { clamp, lerp, smoothstep } from '@shared/utilities/math';
import { Group, Mesh, Vector3 } from 'three';
import type { Parts } from '../drawing/models';
import { GOLD, PALE, type Sprites } from '../drawing/sprites';
import { toyMaterial } from '../drawing/toy-material';
import type { World } from '../drawing/world';

const FLOOR = 0.03;
const HIGH = 0.262;
/** Seconds from the first shake to the year in the light. */
const SHAKE = 0.75;

/** The gift is a little alive: it shivers, hops away once, and finally opens. */
export interface Gift {
  readonly root: Group;
  readonly place: Vector3;
  visible: boolean;
  stand(x: number, y: number, z: number): void;
  /** Wobble like something is moving inside. */
  wiggle(seconds: number): void;
  /** Jump high and come down somewhere else. */
  leap(x: number, z: number, seconds: number, onDone: () => void): void;
  /** Let the ribbon fly, throw the lid and show the golden year at this place. */
  open(year: Vector3, wide: number, onPop: () => void): void;
  /** The garden was turned: go along with it. */
  move(turn: (place: Vector3) => void): void;
  update(dt: number, time: number, sprites: Sprites): void;
}

export function createGift(world: World, parts: Parts): Gift {
  const paint = toyMaterial(world, { dusk: [0.74, 0.76, 0.82] });
  const [root, top, year] = [new Group(), new Group(), new Group()];
  const box = new Mesh(parts.gift, paint);
  const cover = new Mesh(parts.cover, paint);
  const bows = [1, -1].map((side) => {
    const bow = new Mesh(parts.bow, paint);
    bow.scale.x = side;
    bow.position.y = 0.09;
    return bow;
  });
  top.add(cover, ...bows);
  root.add(box, top);
  const numbers = new Mesh(parts.year, paint);
  year.add(numbers);
  year.visible = false;
  for (const mesh of [box, cover, numbers, ...bows]) mesh.frustumCulled = false;
  const holder = new Group();
  holder.add(root, year);

  const place = new Vector3();
  const goal = new Vector3();
  let wiggling = 0;
  /** Seconds since the gift touched the ground. */
  let landed = 9;
  let jump: { from: Vector3; to: Vector3; time: number; seconds: number; onDone: () => void } | null = null;
  let opening = -1;
  let scale = 1;
  let popped = false;
  let onPop: () => void = () => undefined;

  /** Everything that flies when the gift opens, as a function of the seconds since the first shake. */
  const burst = (time: number, sprites: Sprites): void => {
    const t = opening - SHAKE;
    if (t < 0) return;
    if (!popped) {
      popped = true;
      onPop();
    }
    const fly = clamp(t / 0.85);
    top.position.set(fly * 0.75, HIGH + Math.sin(fly * Math.PI * 0.94) * 1.15 - fly * 0.27, fly * 0.42);
    top.rotation.set(fly * 5.1, fly * 1.2, -fly * 1.45);
    top.scale.setScalar(Math.max(0.001, 1 - fly ** 5));
    bows.forEach((bow, index) => {
      const side = index ? -1 : 1;
      const away = clamp((t + 0.12) / 0.75);
      bow.position.set(side * away * 0.95, 0.09 + Math.sin(away * Math.PI) * 0.65, away * 0.2);
      bow.rotation.set(away * 6, 0, -side * away * 5);
      bow.visible = away < 1;
    });
    const grow = clamp((t - 0.1) / 1.15);
    year.visible = grow > 0;
    const size = easeOutBack(grow) * scale;
    year.scale.setScalar(Math.max(0.001, size));
    const up = 1 - (1 - grow) ** 2.4;
    year.position.set(lerp(place.x, goal.x, up), lerp(place.y + 0.25, goal.y, up) + Math.sin(time * 1.9) * 0.035, lerp(place.z, goal.z, up));
    year.rotation.set(-0.42 * up, (1 - easeOutBack(clamp(t / 1.9))) * -Math.PI * 2 + Math.sin(time * 1.2) * 0.13, 0);
    const shine = smoothstep(0, 0.35, t);
    const beat = 0.92 + 0.08 * Math.sin(time * 5);
    sprites.add('glow', place.x, place.y + 0.3, place.z, 2.4 * shine, GOLD, 0.42 * beat * shine);
    sprites.add('glow', place.x, place.y + 0.22, place.z, 0.8 * shine, PALE, 0.8 * shine);
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2 + time * 0.35;
      sprites.add('spark', year.position.x + Math.cos(a) * scale * 1.22, year.position.y + Math.sin(a * 2 + i) * 0.4 * scale, year.position.z + Math.sin(a) * 0.35, (0.14 + 0.08 * Math.sin(time * 6 + i * 2)) * up * 1.5, i % 2 ? GOLD : PALE, up);
    }
    sprites.add('glow', year.position.x, year.position.y, year.position.z - 0.3, 3.6 * scale * up, GOLD, 0.17 * up * beat);
  };

  return {
    root: holder,
    place,
    get visible() {
      return root.visible;
    },
    set visible(value) {
      root.visible = value;
    },
    stand(x, y, z) {
      place.set(x, FLOOR + y, z);
    },
    wiggle(seconds) {
      wiggling = seconds;
    },
    leap(x, z, seconds, onDone) {
      jump = { from: place.clone(), to: new Vector3(x, FLOOR, z), time: 0, seconds, onDone };
    },
    open(target, wide, done) {
      opening = 0;
      onPop = done;
      scale = wide / 2.25;
      goal.copy(target);
    },
    move(turn) {
      turn(place);
      if (jump) for (const end of [jump.from, jump.to]) turn(end);
    },
    update(dt, time, sprites) {
      wiggling = Math.max(0, wiggling - dt);
      let turn = 0;
      let squash = 0;
      if (jump) {
        jump.time += dt;
        const t = clamp(jump.time / jump.seconds);
        place.lerpVectors(jump.from, jump.to, smoothstep(0.1, 0.95, t));
        place.y += Math.sin(t * Math.PI) * 2.1;
        turn = t * Math.PI * 4;
        squash = Math.sin(t * Math.PI * 2) * 0.12;
        if (t >= 1) {
          const { onDone } = jump;
          jump = null;
          landed = 0;
          onDone();
        }
      }
      landed += dt;
      if (landed < 0.7) squash = (1 - easeOutElastic(clamp(landed / 0.7))) * -0.35;
      if (opening >= 0) {
        opening += dt;
        if (opening < SHAKE) wiggling = Math.max(wiggling, 0.1);
      }
      const shake = clamp(wiggling * 5);
      const eager = Math.max(0, Math.sin(time * 1.9)) ** 12 * 0.5;
      root.position.copy(place);
      root.position.y += Math.abs(Math.sin(time * 19)) * 0.05 * shake;
      root.rotation.set(0, 0.35 + turn + Math.sin(time * 27) * 0.1 * (shake + eager * 0.6), Math.sin(time * 23) * 0.13 * (shake + eager * 0.35));
      root.scale.set(1 - squash * 0.5, 1 + squash, 1 - squash * 0.5);
      if (opening < SHAKE) top.position.set(0, HIGH + Math.abs(Math.sin(time * 23)) * 0.02 * shake, 0);
      burst(time, sprites);
    },
  };
}

