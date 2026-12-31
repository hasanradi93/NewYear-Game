import { effectBuffer, type EffectName } from '@shared/audio/effects';
import type { GameAudio } from '@shared/audio/game-audio';
import { whenIdle } from '@shared/utilities/timing';
import { STOPS } from '../landscape/route';

/** Every sound of the drive, in the order the road needs them. */
const SOUNDS: readonly EffectName[] = [
  'honk', 'hoot', 'lantern', 'sparkle', 'snowPuff', 'crunch', 'yip', 'boing', 'whoosh', 'squeak', 'gift', 'discover', 'giggle', 'chime', 'meow',
];

/**
 * Record all sounds in quiet moments before the drive.
 * A sound that is recorded when it is first heard would stop the picture for a moment.
 */
export async function warmSounds(): Promise<void> {
  for (const name of SOUNDS) {
    await new Promise<void>((resolve) => whenIdle(resolve, 300));
    await effectBuffer(name);
  }
}

interface Voice {
  d: number;
  name: EffectName;
  volume: number;
  pan: number;
  pitch?: number;
}

/** What the evening has to say along the road. Each voice is heard once. */
const VOICES: readonly Voice[] = [
  { d: 18, name: 'hoot', volume: 0.4, pan: -0.6 },
  { d: 214, name: 'hoot', volume: 0.35, pan: 0.6, pitch: 1.12 },
  { d: STOPS.village - 6, name: 'discover', volume: 0.45, pan: 0 },
  { d: 428, name: 'chime', volume: 0.5, pan: -0.5 },
  { d: 560, name: 'meow', volume: 0.35, pan: 0.6 },
  { d: STOPS.hill + 12, name: 'chime', volume: 0.22, pan: -0.2, pitch: 0.94 },
];

export function createVoices(audio: GameAudio): { update(d: number): void } {
  let next = 0;
  return {
    update(d) {
      const voice = VOICES[next];
      if (!voice || d < voice.d) return;
      next += 1;
      audio.play(voice.name, { volume: voice.volume, pan: voice.pan, pitch: voice.pitch ?? 1 });
    },
  };
}
