import type { Digit } from './disguises';
import { YEAR } from './disguises';
import type { Sprite } from '../village/pictures';

export const digitSprite = (digit: Digit): Sprite => `n${digit}`;

/** One of the four hooks. The tower and the little sign at the top show the same hooks. */
export interface Hook {
  readonly digit: Digit;
  /** Somebody is on the way with this number. */
  taken: boolean;
  /** The number hangs here again. */
  filled: boolean;
  /** Seconds since the number arrived, or since the hook was touched. */
  age: number;
}

export interface Hooks {
  readonly all: readonly Hook[];
  /** Reserve the first free hook for this number. */
  take(digit: Digit): number;
  fill(index: number): void;
  empty(index: number): void;
  update(dt: number): void;
}

/** How far a number on a hook swings to the side after something bumped into it, in radians. */
export const swing = (hook: Hook): number => (hook.age > 4 ? 0 : Math.sin(hook.age * 8.5) * Math.exp(-hook.age * 1.5) * 0.42);
/** A number that has just arrived is a little larger. */
export const arrival = (hook: Hook): number => 1 + 0.35 * Math.exp(-hook.age * 7);

export function createHooks(): Hooks {
  const all: Hook[] = YEAR.map((digit) => ({ digit, taken: false, filled: false, age: 99 }));
  return {
    all,
    take(digit) {
      const index = Math.max(0, all.findIndex((hook) => hook.digit === digit && !hook.taken));
      all[index]!.taken = true;
      return index;
    },
    fill(index) {
      Object.assign(all[index]!, { filled: true, taken: true, age: 0 });
    },
    empty(index) {
      Object.assign(all[index]!, { filled: false, taken: false, age: 0 });
    },
    update(dt) {
      for (const hook of all) hook.age += dt;
    },
  };
}
