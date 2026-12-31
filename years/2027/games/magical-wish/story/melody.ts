import type { GameAudio } from '@shared/audio/game-audio';
import type { InstrumentName } from '@shared/audio/instruments';

/**
 * Auld Lang Syne (traditional, public domain) in F, cut into four phrases, one for each picture.
 * Notes are written "name:beats". A plus sign makes a chord and "-" is a rest.
 */
interface Phrase {
  /** One note for every star. */
  readonly tune: string;
  /** A second voice below the tune, note against note. */
  readonly duet: string;
  readonly chords: string;
  readonly bass: string;
  readonly plucks: string;
}

const PHRASES: readonly Phrase[] = [
  {
    tune: 'C5:1 F5:1.5 F5:0.5 F5:1 A5:1 G5:1.5 F5:0.5 G5:2',
    duet: 'A4:1 A4:1.5 A4:0.5 A4:1 F5:1 E5:1.5 C5:0.5 E5:2',
    chords: '-:1 F3+C4+A4:4 E3+C4+G4:3',
    bass: '-:1 F3:2 C3:2 C3:2 E3:1',
    plucks: '-:2 A4:1 C5:1 A4:1 -:1 G4:1 C5:1',
  },
  {
    tune: 'A5:1 F5:1.5 F5:0.5 A5:1 C6:1 D6:3',
    duet: 'E5:1 C5:1.5 C5:0.5 F5:1 A5:1 Bb5:3',
    chords: 'E3+C4:1 F3+C4+A4:4 Bb3+D4+F4:3',
    bass: '-:1 F3:2 A3:2 Bb2:3',
    plucks: '-:2 A4:1 C5:1 F5:1 -:1 F4:1 Bb4:1',
  },
  {
    tune: 'D6:1 C6:1.5 A5:0.5 A5:1 F5:1 G5:1.5 F5:0.5 G5:2',
    duet: 'Bb5:1 A5:1.5 F5:0.5 F5:1 C5:1 E5:1.5 C5:0.5 E5:2',
    chords: 'Bb3+F4:1 F3+C4+A4:4 E3+C4+Bb4:3',
    bass: '-:1 F3:2 C3:2 C3:2 E3:1',
    plucks: '-:2 A4:1 C5:1 A4:1 -:1 G4:1 Bb4:1',
  },
  {
    tune: 'A5:1 F5:1.5 D5:0.5 D5:1 C5:1 F5:4',
    duet: 'E5:1 D5:1.5 Bb4:0.5 Bb4:1 G4:1 A4:4',
    chords: 'E3+C4:1 D3+F3+Bb3:2 C3+E3+Bb3:2 F3+C4+A4:4',
    bass: '-:1 Bb2:2 C3:2 F3:4',
    plucks: '-:2 F4:1 -:1 E4:1 -:1 A4:1 C5:1 F5:1',
  },
];

interface Tone {
  readonly beat: number;
  readonly length: number;
  readonly names: readonly string[];
}

function read(text: string): Tone[] {
  let beat = 0;
  const tones: Tone[] = [];
  for (const token of text.split(' ')) {
    const [names = '-', length = '1'] = token.split(':');
    if (names !== '-') tones.push({ beat, length: Number(length), names: names.split('+') });
    beat += Number(length);
  }
  return tones;
}

const SCORE = PHRASES.map((phrase) => ({
  tune: read(phrase.tune),
  duet: read(phrase.duet),
  chords: read(phrase.chords),
  bass: read(phrase.bass),
  plucks: read(phrase.plucks),
}));

/** Seconds per beat when a finished picture sings its phrase again. */
const BEAT = 0.6;
/** Notes are handed to the sound system this early, so the rhythm stays exact when a frame is late. */
const AHEAD = 0.1;
/** Two stars touched in the same instant still sound one after the other. */
const APART = 75;
/** Bells that run up to the sky with the very last note. */
const LAST_BELLS = ['F4', 'C5', 'F5', 'A5', 'C6', 'F6', 'A6', 'C7'];

interface Cue {
  at: number;
  run: (delay: number) => void;
  ahead: number;
}

export interface Conductor {
  /** Sound one star the moment it is touched. Every picture adds a little more harmony. */
  star(phrase: number, index: number): void;
  /** Sing a phrase in its real rhythm. `glow` runs with every note of the tune. Returns the time of the last note. */
  sing(phrase: number, wait: number, grand: boolean, glow: (index: number) => void): number;
  update(dt: number): void;
  clear(): void;
}

export function createConductor(audio: GameAudio): Conductor {
  let cues: Cue[] = [];
  let clock = 0;
  let free = 0;

  const play = (names: readonly string[], instrument: InstrumentName, strength: number, seconds: number, delay = 0): void => {
    for (const name of names) audio.note(name, { instrument, strength, seconds, delay });
  };

  const bell = (names: readonly string[], strength: number, delay: number): void => {
    play(names, 'celesta', strength, 1.5, delay);
    play(names, 'musicBox', strength * 0.55, 1.5, delay);
  };

  return {
    star(phrase, index) {
      const score = SCORE[phrase];
      const tone = score?.tune[index];
      if (!score || !tone) return;
      const now = performance.now();
      const delay = Math.max(0, free - now) / 1000;
      free = Math.max(free, now) + APART;
      bell(tone.names, 0.62, delay);
      if (phrase > 0) play(score.duet[index]?.names ?? [], 'kalimba', 0.18, 1, delay);
      const low = score.bass.find((entry) => entry.beat === tone.beat);
      if (low) play(low.names, 'kalimba', 0.16 + phrase * 0.05, 1.4, delay);
      const chord = score.chords.find((entry) => entry.beat === tone.beat);
      if (chord && phrase > 1) play(chord.names, 'pad', 0.14 + phrase * 0.04, 1.2, delay);
    },
    sing(phrase, wait, grand, glow) {
      const score = SCORE[phrase];
      if (!score) return 0;
      const plan = (tones: readonly Tone[], instrument: InstrumentName, strength: number): void => {
        for (const { beat, length, names } of tones) {
          cues.push({ at: clock + wait + beat * BEAT, ahead: AHEAD, run: (delay) => play(names, instrument, strength, length * BEAT, delay) });
        }
      };
      score.tune.forEach(({ beat, names }, index) => {
        const at = clock + wait + beat * BEAT;
        cues.push({ at, ahead: AHEAD, run: (delay) => bell(names, 0.56, delay) }, { at, ahead: 0, run: () => glow(index) });
      });
      plan(score.duet, grand ? 'celesta' : 'kalimba', 0.27);
      plan(score.chords, 'pad', grand ? 0.52 : 0.4);
      plan(score.bass, 'bass', grand ? 0.38 : 0.28);
      plan(score.plucks, 'kalimba', 0.18);
      const end = wait + (score.tune[score.tune.length - 1]?.beat ?? 0) * BEAT;
      if (grand) {
        plan(score.tune.map((tone) => ({ ...tone, names: tone.names.map(octaveUp) })), 'musicBox', 0.2);
        LAST_BELLS.forEach((name, index) => {
          cues.push({ at: clock + end + index * 0.085, ahead: AHEAD, run: (delay) => play([name], 'celesta', 0.32 - index * 0.02, 1.5, delay) });
        });
      }
      return end;
    },
    update(dt) {
      clock += dt;
      if (cues.length === 0) return;
      const due = cues.filter((cue) => cue.at <= clock + cue.ahead);
      if (due.length === 0) return;
      cues = cues.filter((cue) => !due.includes(cue));
      for (const cue of due) cue.run(Math.max(0, cue.at - clock));
    },
    clear() {
      cues = [];
    },
  };
}

const octaveUp = (name: string): string => name.replace(/\d/, (octave) => String(Number(octave) + 1));
