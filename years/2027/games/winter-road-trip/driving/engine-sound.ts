import type { GameAudio } from '@shared/audio/game-audio';
import { silentLoop, type LoopHandle } from '@shared/audio/loops';
import { clamp } from '@shared/utilities/math';
import type { Car } from './car';

/** The purr of the little engine and the wind around the gift. */
export interface EngineSound {
  start(): void;
  /** Silence while the game is paused. */
  hold(quiet: boolean): void;
  update(dt: number): void;
  stop(): void;
}

export function createEngineSound(audio: GameAudio, car: Car): EngineSound {
  let engine: LoopHandle = silentLoop;
  let wind: LoopHandle = silentLoop;
  let quiet = true;
  let rest = 0;

  return {
    start() {
      engine = audio.loop('engine');
      wind = audio.loop('wind');
      quiet = false;
    },
    hold(value) {
      quiet = value;
      if (!quiet) return;
      engine.level(0);
      wind.level(0);
    },
    update(dt) {
      rest -= dt;
      if (quiet || rest > 0) return;
      rest = 0.06;
      const pace = clamp(car.speed / 16);
      const flying = car.y > 1.1 || car.flying;
      engine.level(0.34 + pace * 0.3);
      engine.rate(0.72 + pace * 0.75 + (flying ? 0.45 : 0));
      wind.level(pace * 0.4 + (flying ? 0.4 : 0));
      wind.rate(0.8 + pace * 0.7);
    },
    stop() {
      quiet = true;
      engine.stop();
      wind.stop();
    },
  };
}
