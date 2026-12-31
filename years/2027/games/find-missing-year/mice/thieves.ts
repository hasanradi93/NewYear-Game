import type { Digit } from '../hiding/disguises';
import { GROUND, hideouts, partyPlaces, type Hideout } from './hideouts';
import { createMouse, type Mouse } from './mouse';
import { mark } from '../village/places';
import type { World } from '../village/world';

/** The nearest number that is still hidden. */
export type Compass = (x: number) => { x: number; y: number } | null;

export interface Thieves {
  readonly all: readonly Mouse[];
  /** Mice run past the tower with golden numbers on their backs. */
  parade(on: boolean): void;
  /** The last number disappears from the tower before our eyes. */
  stealLast(take: () => void): void;
  /** A mouse digs itself out at this place, giggles and hides again. */
  peekAt(place: Hideout, seconds?: number): void;
  /** The mouse behind a disguise jumps out and runs. */
  startle(x: number, y: number, size: number): void;
  /** Run across the picture towards a place, to show the way. */
  runTowards(x: number): void;
  party(): void;
  update(dt: number): void;
}

/** Decides which mouse does what, so that there is always a scarf somewhere in the picture. */
export function createThieves(world: World, compass: Compass): Thieves {
  const { camera, glitter, sounds, timeline } = world;
  let wait = 2.5;
  let marching = true;
  let next = 0;
  let partying = false;
  let last: Hideout | null = null;
  // The seven still hangs on the tower while the first three are carried away.
  const loot: readonly Digit[] = [2, 0, 2];

  const poke = (mouse: Mouse): void => {
    const goal = compass(mouse.x);
    const from = { x: mouse.x, y: mouse.y, size: 72 };
    if (partying || !goal) {
      sounds.play('giggle', mouse.x);
      glitter.burst(mouse.x, mouse.y - 40, 14);
      return;
    }
    // A frightened mouse drops its glitter, and the glitter wants to go back to its number.
    glitter.burst(from.x, from.y - 34, 8, 90);
    glitter.stream(from.x, from.y - 40, goal.x, goal.y);
    sounds.note('B5', 0.5, 0.1);
    sounds.note('E6', 0.5, 0.2);
    mouse.caught(goal.x);
  };

  const all = Array.from({ length: 6 }, () => createMouse(world, poke));
  const free = (): Mouse | undefined => all.find((mouse) => mouse.free);

  const march = (): void => {
    const mouse = free();
    if (!mouse) return;
    const tower = mark('tower_door');
    const way = next % 2 === 0 ? 1 : -1;
    const y = GROUND - 6 + (next % 3) * 14;
    void mouse.run({ x: tower.x - way * (camera.width / 2 + 60), y }, { x: tower.x + way * (camera.width / 2 + 60), y: y + 8 }, 78, loot[next % loot.length]);
    next += 1;
  };

  const look = (): void => {
    const near = hideouts.filter((place) => place !== last && camera.sees(place.x, -30, place.y - 20) && !all.some((mouse) => !mouse.free && Math.abs(mouse.x - place.x) < 70));
    const mouse = free();
    const place = near[Math.floor(Math.random() * near.length)];
    if (!mouse || !place) return;
    last = place;
    mouse.peek(place.x, place.y, place.size, 1.7 + Math.random() * 1.4, place.heap);
  };

  return {
    all,
    parade(on) {
      marching = on;
      wait = on ? 0.4 : 2.2;
    },
    stealLast(take) {
      marching = false;
      wait = 5;
      const hook = mark('tower_hook3');
      const ground = { x: hook.x + 34, y: GROUND - 8 };
      const away = { x: camera.x + camera.width / 2 + 90, y: GROUND + 12 };
      // One thief is already on the way with an old friend of the seven.
      const first = free();
      void first?.run({ x: camera.x - camera.width * 0.16, y: GROUND + 14 }, { x: camera.x - camera.width / 2 - 90, y: GROUND + 20 }, 80, 2);
      sounds.play('giggle', camera.x, { delay: 0.2 });
      timeline.after(0.55, () => {
        take();
        sounds.play('squeak', hook.x);
        sounds.play('whoosh', hook.x, { volume: 0.6 });
        glitter.burst(hook.x, hook.y, 20, 140);
        const thief = free();
        // It slides down the wall of the tower and runs.
        void thief?.run({ x: hook.x, y: hook.y + 40 }, ground, 70, 7).then(() => thief.run(ground, away, 78, 7));
      });
    },
    peekAt(place, seconds = 3) {
      const mouse = free();
      mouse?.peek(place.x, place.y, place.size, seconds, place.heap);
    },
    startle(x, y, size) {
      const mouse = free() ?? all[0]!;
      const away = x < 900 ? x - 1 : x + 1;
      timeline.after(0.18, () => mouse.caught(away, { x, y, size }));
    },
    runTowards(x) {
      const mouse = free();
      if (!mouse) return;
      const way = x > camera.x ? 1 : -1;
      const y = Math.min(GROUND + 26, camera.y + camera.height / 2 - 105);
      sounds.play('giggle', camera.x + way * camera.width * 0.3, { volume: 0.6 });
      void mouse.run({ x: camera.x - way * camera.width * 0.2, y }, { x: camera.x + way * (camera.width / 2 + 90), y }, 78);
    },
    party() {
      partying = true;
      partyPlaces.forEach((place, index) => {
        const mouse = all[index]!;
        mouse.party(place.x, place.y, place.size, place.flag ? 'mouse_flag' : 'mouse_cheer', 0.25 + index * 0.22);
      });
    },
    update(dt) {
      if (partying) return;
      wait -= dt;
      if (wait > 0) return;
      if (marching) {
        march();
        wait = 2.6;
      } else {
        look();
        wait = 2.4 + Math.random() * 2.6;
      }
    },
  };
}
