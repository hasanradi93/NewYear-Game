import type { Gesture } from '@shared/experience/edition';
import type { HiddenNumber } from '../hiding/hidden-number';
import { hideouts } from '../mice/hideouts';
import type { Thieves } from '../mice/thieves';
import type { Trail } from './trail';
import type { World } from '../village/world';

/** Seconds without a find until the first and the second kind of help, and between later ones. */
const FIRST = 6;
const SECOND = 14;
const AGAIN = 7;
/** Seconds until the sliding hand comes again for someone who has not turned the view yet. */
const HAND = 9;

export interface Help {
  /** A number was found or the game has just begun. */
  restart(): void;
  update(dt: number): void;
}

export interface HelpOptions {
  world: World;
  thieves: Thieves;
  trail: Trail;
  /** The nearest number that is still hidden. */
  nearest(x: number): HiddenNumber | null;
  hint(text: string, seconds?: number, gesture?: Gesture): void;
}

/** Friendly help that never gives the answer away at once: first a mouse, then a shine and footprints. */
export function createHelp({ world, thieves, trail, nearest, hint }: HelpOptions): Help {
  const { camera, sounds } = world;
  let quiet = 0;
  let next = FIRST;
  let turn = 0;
  let reminded = false;

  const visible = (goal: HiddenNumber): boolean => camera.sees(goal.x, -20, goal.y);

  /** A mouse looks out of the snow right beside the number, or runs towards it. */
  const sendMouse = (goal: HiddenNumber): void => {
    if (!visible(goal)) {
      thieves.runTowards(goal.x);
      return;
    }
    const place = [...hideouts].sort((a, b) => Math.hypot(a.x - goal.x, a.y - goal.y) - Math.hypot(b.x - goal.x, b.y - goal.y))[0];
    if (place) thieves.peekAt(place, 3.4);
  };

  const show = (goal: HiddenNumber): void => {
    goal.glint();
    if (visible(goal)) {
      sounds.play('sparkle', goal.x, { volume: 0.7 });
      return;
    }
    trail.point(goal.x);
    if (turn < 3) hint('Follow the little footprints');
  };

  return {
    restart() {
      quiet = 0;
      next = FIRST;
      turn = 0;
    },
    update(dt) {
      quiet += dt;
      if (!reminded && quiet > HAND && camera.turned < 8) {
        reminded = true;
        hint('Slide to look around', 4.5, 'look');
      }
      if (quiet < next) return;
      const goal = nearest(camera.x);
      if (!goal) return;
      turn += 1;
      next = turn === 1 ? SECOND : quiet + AGAIN;
      if (turn % 3 === 1) sendMouse(goal);
      else show(goal);
    },
  };
}
