import type { Timeline } from '@shared/animations/timeline';
import type { GameAudio } from '@shared/audio/game-audio';
import { noteToFrequency } from '@shared/audio/score';
import type { DecorKind } from '../puzzle/puzzle';

/** The notes of the lanterns. They climb with every tile, in the key of the song. */
const CLIMB = ['A4', 'B4', 'C#5', 'E5', 'F#5', 'A5', 'B5', 'C#6', 'E6', 'F#6', 'A6', 'B6'] as const;
const noteAt = (step: number): string => CLIMB[Math.min(CLIMB.length - 1, Math.max(0, step))]!;
/** The song is in A major. These pitches lift the shared bells, written in C, F and G, into the same key. */
export const IN_KEY = { fromC: 2 ** (-3 / 12), fromF: 2 ** (4 / 12), fromG: 2 ** (2 / 12) } as const;
/** The tone of the lantern effect as it was recorded. */
const LANTERN_TONE = 988;
/** Seconds between building a note and hearing it. */
const AHEAD = 0.15;

/** Everything one can hear in the box. */
export interface Sounds {
  turn(pan: number): void;
  /** The wooden clunk of a tile that falls back into its place. */
  clunk(speed: number, pan: number): void;
  lantern(depth: number, pan: number): void;
  step(pan: number): void;
  friend(kind: DecorKind, pan: number): void;
  opening(): void;
  solved(steps: number, pace: number): void;
  finale(): void;
}

export function createSounds(audio: GameAudio, timeline: Timeline): Sounds {
  const vary = (amount: number): number => 1 + (Math.random() - 0.5) * amount;
  /** Building a note costs time, so a melody is built note by note. The clock keeps the rhythm when a picture is late. */
  const later = (delay: number, play: (delay: number) => void): void => {
    const due = performance.now() + delay * 1000;
    timeline.after(Math.max(0, delay - AHEAD), () => play(Math.max(0, (due - performance.now()) / 1000)));
  };
  const melody = (notes: readonly string[], pace: number, delay: number, strength: number): void => {
    notes.forEach((name, i) => later(delay + i * pace, (rest) => audio.note(name, { instrument: 'musicBox', strength, seconds: 1.4, delay: rest })));
  };

  return {
    turn(pan) {
      audio.play('click', { volume: 0.5, pitch: 0.95 * vary(0.12), pan });
    },
    clunk(speed, pan) {
      const power = Math.min(1, speed / 3);
      audio.play('tap', { volume: 0.75 * power, pitch: 0.5 * vary(0.12), pan });
      audio.play('snowPuff', { volume: 0.26 * power, pitch: 1.35 * vary(0.2), pan });
    },
    lantern(depth, pan) {
      const name = noteAt(depth - 1);
      audio.note(name, { instrument: 'musicBox', strength: 0.75, seconds: 1.5 });
      audio.play('lantern', { volume: 0.16, pitch: noteToFrequency(name) / LANTERN_TONE, pan });
    },
    step(pan) {
      audio.play('crunch', { volume: 0.28, pitch: 1.35 * vary(0.3), pan });
    },
    friend(kind, pan) {
      if (kind === 'snowman') audio.play('giggle', { volume: 0.42, pitch: 0.86, pan });
      else if (kind === 'cabin') audio.play('chime', { volume: 0.4, pitch: IN_KEY.fromG, pan });
      else if (kind === 'pond') audio.play('sparkle', { volume: 0.42, pitch: IN_KEY.fromC, pan });
      else {
        audio.play('snowPuff', { volume: 0.4, pitch: kind === 'bush' ? 1.5 : 1.1, pan });
        if (kind === 'pine') audio.play('sparkle', { volume: 0.32, pitch: IN_KEY.fromC, pan, delay: 0.08 });
      }
    },
    opening() {
      audio.play('click', { volume: 0.9, pitch: 0.62 });
      later(0.17, (delay) => audio.play('whoosh', { volume: 0.32, pitch: 0.7, delay }));
      melody(['A4', 'C#5', 'E5', 'A5', 'C#6', 'E6', 'A6'], 0.13, 0.3, 0.8);
      later(0.22, (delay) => audio.note('A3', { instrument: 'pad', strength: 0.4, seconds: 2.4, delay }));
    },
    solved(steps, pace) {
      for (let i = 0; i < steps; i += 1) later(i * pace, (delay) => audio.note(noteAt(i), { instrument: 'celesta', strength: 0.7, seconds: 1, delay }));
      later(steps * pace, (delay) => {
        for (const name of ['A4', 'C#5', 'E5', 'A5']) audio.note(name, { instrument: 'musicBox', strength: 0.75, seconds: 2, delay });
        audio.play('discover', { volume: 0.4, pitch: IN_KEY.fromC, delay });
      });
    },
    finale() {
      audio.play('gift', { volume: 0.85, pitch: IN_KEY.fromF });
      audio.play('sparkle', { volume: 0.6, pitch: IN_KEY.fromC, delay: 0.1 });
      melody(['E5', 'A5', 'C#6', 'E6', 'A6', 'C#6', 'E6', 'A6'], 0.1, 0.06, 0.85);
    },
  };
}
