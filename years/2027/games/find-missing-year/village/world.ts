import type { Timeline } from '@shared/animations/timeline';
import type { RandomSource } from '@shared/utilities/random';
import type { LookCamera } from '../player/camera';
import type { Glitter } from '../effects/glitter';
import type { Sprites } from './pictures';
import type { Sounds } from '../effects/sounds';

/** What every part of the village shares. */
export interface World {
  readonly camera: LookCamera;
  readonly sprites: Sprites;
  readonly sounds: Sounds;
  readonly timeline: Timeline;
  readonly random: RandomSource;
  readonly glitter: Glitter;
  /** The player asked the phone for less movement. */
  readonly calm: boolean;
  /** An old phone: draw less. */
  readonly simple: boolean;
}

/** Something in the village that moves or answers a finger. All places are in village units. */
export interface Thing {
  /** Larger is closer to us and is drawn later. */
  readonly near: number;
  /** How well a finger hits it: 0 is the middle, 1 the edge, more is a miss. */
  touch?(x: number, y: number): number;
  tap?(): void;
  update?(dt: number, time: number): void;
  draw?(ctx: CanvasRenderingContext2D, time: number): void;
}

/** The finger test for a round or oval place. `reach` is the smallest radius a finger can hit. */
export function hit(x: number, y: number, at: { x: number; y: number }, wide: number, tall: number, reach: number): number {
  return Math.hypot((x - at.x) / Math.max(wide, reach), (y - at.y) / Math.max(tall, reach));
}
