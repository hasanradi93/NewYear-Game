import { TAU } from '@shared/utilities/math';
import type { LittleSign } from '../hiding/little-sign';
import type { Scenery } from '../village/scenery';
import type { Moon } from '../toys/moon';
import { VILLAGE } from '../village/places';
import type { Thing, World } from '../village/world';

/** The sky answers like a harp: the higher the star, the higher the note. */
const HARP = ['G6', 'E6', 'D6', 'C6', 'A5', 'G5', 'E5', 'D5', 'C5'];

export interface Touch {
  /** Something happens for every tap, wherever it lands. Places are in CSS pixels. */
  tap(x: number, y: number, generous: boolean): void;
  isSpecial(x: number, y: number): boolean;
}

export interface TouchOptions {
  world: World;
  things: readonly Thing[];
  moon: Moon;
  sign: LittleSign;
  scenery: Scenery;
}

/** Finds out what a finger means. */
export function createTouch({ world, things, moon, sign, scenery }: TouchOptions): Touch {
  const { camera, glitter, sounds } = world;

  /** The thing that fits best, or nothing. */
  const pick = (screenX: number, screenY: number): Thing | null => {
    const x = camera.worldX(screenX);
    const y = camera.worldY(screenY);
    let best: Thing | null = null;
    let distance = 1;
    for (const thing of things) {
      const value = thing.touch?.(x, y) ?? 9;
      if (value >= distance) continue;
      best = thing;
      distance = value;
    }
    return best;
  };

  /** Search in growing circles, for the ring of the keyboard. */
  const pickNear = (screenX: number, screenY: number): Thing | null => {
    for (const radius of [0, 26, 52, 78]) {
      for (let i = 0; i < (radius ? 8 : 1); i += 1) {
        const found = pick(screenX + Math.cos((i / 8) * TAU) * radius, screenY + Math.sin((i / 8) * TAU) * radius);
        if (found) return found;
      }
    }
    return null;
  };

  return {
    isSpecial: (x, y) => pick(x, y) !== null || sign.touches(x, y) || moon.touch(x, y) < 1,
    tap(screenX, screenY, generous) {
      if (sign.touches(screenX, screenY)) {
        sign.bump();
        sounds.play('click', null, { pitch: 1.4, volume: 0.7 });
        return;
      }
      const thing = generous ? pickNear(screenX, screenY) : pick(screenX, screenY);
      if (thing) {
        thing.tap?.();
        return;
      }
      if (moon.touch(screenX, screenY) < 1) {
        moon.tap();
        return;
      }
      const x = camera.worldX(screenX);
      const y = camera.worldY(screenY);
      if (scenery.solid(x, y)) {
        glitter.puff(x, y, 22, 6);
        sounds.play(y > 600 ? 'crunch' : 'snowPuff', x, { volume: 0.6 });
        return;
      }
      glitter.burst(x, y, 7, 60);
      sounds.note(HARP[Math.min(HARP.length - 1, Math.max(0, Math.floor((y / VILLAGE.height) * 1.9 * HARP.length)))]!, 0.6);
    },
  };
}
