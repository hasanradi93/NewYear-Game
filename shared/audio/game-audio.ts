import type { EffectName } from './effects';
import type { InstrumentName } from './instruments';
import type { LoopHandle, LoopName } from './loops';
import type { Song } from './score';

export interface PlayOptions {
  /** Loudness, where 1 is normal. */
  volume?: number;
  /** Playback speed and pitch, where 1 is normal. */
  pitch?: number;
  /** -1 is left, 1 is right. */
  pan?: number;
  /** Seconds to wait. */
  delay?: number;
}

export interface NoteOptions {
  instrument?: InstrumentName;
  strength?: number;
  seconds?: number;
  delay?: number;
}

/** What a game can do with sound. Every call is safe when sound is off or not available. */
export interface GameAudio {
  play(effect: EffectName, options?: PlayOptions): void;
  /** Play one musical note right now, such as "C5". */
  note(name: string, options?: NoteOptions): void;
  loop(name: LoopName): LoopHandle;
  /** Fade to another song, or to silence with null. */
  music(song: Song | null, volume?: number): void;
}
