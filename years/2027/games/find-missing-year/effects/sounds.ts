import type { GameAudio, PlayOptions } from '@shared/audio/game-audio';
import type { LoopHandle } from '@shared/audio/loops';
import { clamp } from '@shared/utilities/math';
import type { LookCamera } from '../player/camera';

type Effect = Parameters<GameAudio['play']>[0];

/** Sounds come from the side where the thing stands. */
export interface Sounds {
  /** `x` is the place in the village, null is everywhere. */
  play(effect: Effect, x?: number | null, options?: PlayOptions): void;
  note(name: string, strength?: number, delay?: number): void;
  /** Wind while the player looks around. */
  start(): void;
  update(): void;
  silence(): void;
  destroy(): void;
}

export function createSounds(audio: GameAudio, camera: LookCamera): Sounds {
  let wind: LoopHandle | null = null;
  const last = new Map<Effect, number>();

  return {
    play(effect, x = null, options = {}) {
      // The same sound twice at the same moment only gets loud, not better.
      const now = performance.now();
      if (!options.delay && now - (last.get(effect) ?? -1000) < 45) return;
      last.set(effect, now);
      const pan = x === null ? 0 : clamp((x - camera.x) / camera.width, -1, 1) * 1.3;
      const far = x === null ? 0 : Math.max(0, Math.abs(x - camera.x) - camera.width / 2) / camera.width;
      audio.play(effect, { ...options, pan, volume: (options.volume ?? 1) * clamp(1 - far * 0.6, 0.25, 1) });
    },
    note: (name, strength = 0.7, delay = 0) => audio.note(name, { instrument: 'celesta', strength, delay }),
    start() {
      wind ??= audio.loop('wind');
    },
    update() {
      wind?.level(clamp(camera.speed / 1500, 0, 0.8));
    },
    silence: () => wind?.level(0),
    destroy() {
      wind?.stop();
      wind = null;
    },
  };
}
