import type { GameAudio } from '@shared/audio/game-audio';
import type { RandomSource } from '@shared/utilities/random';
import type { Bits } from '../rendering/bits';
import type { Car } from '../driving/car';
import type { Decals } from '../rendering/decals';
import type { Land } from '../landscape/land';
import type { Shapes } from '../rendering/models';
import type { Sprites } from '../rendering/sprites';
import type { World } from '../rendering/world';

/** The things every actor on the road needs. */
export interface Play {
  readonly world: World;
  readonly shapes: Shapes;
  readonly land: Land;
  readonly car: Car;
  readonly audio: GameAudio;
  readonly random: RandomSource;
  readonly bits: Bits;
  readonly sprites: Sprites;
  readonly decals: Decals;
  /** Shake the camera a little. */
  shake(power: number): void;
}
