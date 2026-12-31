import type { InstrumentName } from './instruments';

/**
 * Music is written as text, so a new year can bring new songs without audio files.
 *
 *   E5:1        a note and its length in beats
 *   C4+E4+G4:4  a chord
 *   -:2         a rest
 *   E5:1! E5:1? louder, softer
 *   |           a bar line, only for reading
 */
export interface Track {
  readonly instrument: InstrumentName;
  readonly notes: string;
  readonly gain?: number;
  /** -1 is left, 1 is right. */
  readonly pan?: number;
  /** How much of this track is heard in the room, 0..1. */
  readonly room?: number;
}

/** A song as it is written down. */
export interface Score {
  readonly title: string;
  readonly credit: string;
  readonly bpm: number;
  /** Length of the loop in beats. */
  readonly beats: number;
  readonly tracks: readonly Track[];
}

/** A song of the website: the notes and the finished recording of them. */
export interface Song extends Score {
  /** Address of the sound file. `npm run songs` makes it from the notes. */
  readonly recording: string;
}

export const loopSeconds = (song: Pick<Score, 'beats' | 'bpm'>): number => (song.beats * 60) / song.bpm;

export interface ScoreEvent {
  beat: number;
  length: number;
  frequencies: number[];
  strength: number;
}

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function noteToFrequency(name: string): number {
  const match = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!match) throw new Error(`Unknown note: ${name}`);
  const [, letter = 'A', accidental, octave] = match;
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  const midi = (Number(octave) + 1) * 12 + (STEPS[letter] ?? 0) + shift;
  return 440 * 2 ** ((midi - 69) / 12);
}

export function parseNotes(text: string): ScoreEvent[] {
  const events: ScoreEvent[] = [];
  let beat = 0;
  for (const token of text.split(/\s+/)) {
    if (token === '' || token === '|') continue;
    const match = /^([^:]+):([\d.]+)([!?]?)$/.exec(token);
    if (!match) throw new Error(`Unreadable note: ${token}`);
    const [, pitch = '-', lengthText, accent] = match;
    const length = Number(lengthText);
    if (pitch !== '-') {
      events.push({
        beat,
        length,
        frequencies: pitch.split('+').map(noteToFrequency),
        strength: accent === '!' ? 1 : accent === '?' ? 0.55 : 0.78,
      });
    }
    beat += length;
  }
  return events;
}

export const totalBeats = (text: string): number =>
  text.split(/\s+/).reduce((sum, token) => sum + (Number(/:([\d.]+)/.exec(token)?.[1]) || 0), 0);
