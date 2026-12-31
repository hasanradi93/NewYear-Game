import type { Gesture } from '../experience/edition';
import type { GameAudio } from '../audio/game-audio';
import type { QualityTier } from '../utilities/device';
import type { RandomSource } from '../utilities/random';

/** Progress and help shown above the game. The game never draws its own interface text. */
export interface GameHud {
  /** Light `done` of `total` progress lights. */
  setProgress(done: number, total: number): void;
  /** Show one short line of help, and above it the moving hand from the ticket when a gesture is given. Pass null to hide it. */
  hint(text: string | null, seconds?: number, gesture?: Gesture): void;
}

/** Everything a game may use from the platform. Games do not reach outside this object. */
export interface GameContext {
  readonly host: HTMLElement;
  readonly hud: GameHud;
  readonly audio: GameAudio;
  readonly random: RandomSource;
  readonly reducedMotion: boolean;
  readonly quality: QualityTier;
  /** Call once, when the player reaches the ending. The platform then shows the wish. */
  complete(): void;
}

export interface GameInstance {
  /** The player pressed Play. Until then the game may idle behind the ticket. */
  start(): void;
  pause(): void;
  resume(): void;
  /** Release every listener, timer, texture and node. */
  destroy(): void;
  /** Read-only state for automated tests. */
  inspect(): Record<string, unknown>;
}

/** Resolves when the first frame is ready to be seen. */
export type CreateGame = (context: GameContext) => Promise<GameInstance>;
