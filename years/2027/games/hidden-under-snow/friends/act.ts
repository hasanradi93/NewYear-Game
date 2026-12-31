import { createSprings, type Springs } from '../world/springs';

/** One friend after waking up. */
export interface FriendAct {
  wake(): void;
  poke(): void;
  /** The happy jump at the end, when it is not the same as an answer to a tap. */
  cheer?(): void;
  update(dt: number): void;
  /** (0, 0) is the hiding place, one unit is a CSS pixel on a normal phone. */
  draw(ctx: CanvasRenderingContext2D): void;
  /** Distance from the hiding place, for friends who walk away. */
  readonly offsetX: number;
  readonly gone: boolean;
}

type Body = 'x' | 'rise' | 'squash' | 'turn';

/** A soft little body that can hop, squash and lean. */
export const body = (stiffness = 190, damping = 0.4): Springs<Body> =>
  createSprings<Body>({ x: 0, rise: 0, squash: 0, turn: 0 }, stiffness, damping);
