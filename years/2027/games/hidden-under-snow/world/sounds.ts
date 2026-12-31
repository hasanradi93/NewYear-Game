import type { GameAudio } from '@shared/audio/game-audio';
import type { LoopHandle, LoopName } from '@shared/audio/loops';
import { clamp } from '@shared/utilities/math';

/** Every sound of this game by its meaning. Longer ones are built from the shared effects and notes. */
export interface Sounds {
  /** Speed of the hand and the amount of snow under it, both 0 to 1. */
  brush(speed: number, snow: number): void;
  /** Follows his breath while he sleeps: 0 is out, 1 is in, `loud` 0 turns it off. */
  snore(lungs: number, rising: boolean, loud: number): void;
  poke(pan: number): void;
  found(index: number, pan: number): void;
  land(): void;
  achoo(): void;
  ah(step: number): void;
  giggle(): void;
  hello(): void;
  pop(index: number): void;
  play: GameAudio['play'];
  note: GameAudio['note'];
  /** Loops stop with the game and start again when needed. */
  silence(): void;
}

const LADDER = ['C5', 'E5', 'G5', 'B5', 'C6'];

/** A loop that starts on first use and only talks to the audio card when something really changed. */
function lazyLoop(audio: GameAudio, name: LoopName): { set(level: number, rate: number): void; stop(): void } {
  let handle: LoopHandle | null = null;
  let level = 0;
  let rate = 0;
  return {
    set(nextLevel, nextRate) {
      if (!handle && nextLevel <= 0.01) return;
      handle ??= audio.loop(name);
      if (Math.abs(nextLevel - level) > 0.02 || (nextLevel === 0 && level !== 0)) {
        level = nextLevel;
        handle.level(level);
      }
      if (Math.abs(nextRate - rate) > 0.03) {
        rate = nextRate;
        handle.rate(rate);
      }
    },
    stop() {
      handle?.stop();
      handle = null;
      level = 0;
      rate = 0;
    },
  };
}

export function createSounds(audio: GameAudio): Sounds {
  const brush = lazyLoop(audio, 'brush');
  const rumble = lazyLoop(audio, 'engine');
  let whistled = false;

  return {
    play: audio.play,
    note: audio.note,
    brush(speed, snow) {
      brush.set(clamp(speed * 1.2) * (0.22 + snow * 0.78), 0.62 + clamp(speed) * 0.75 - snow * 0.14);
    },
    snore(lungs, rising, loud) {
      rumble.set(rising ? Math.sin(lungs * Math.PI) * 0.34 * loud : 0, 0.5 + lungs * 0.35);
      if (rising) whistled = false;
      else if (!whistled && loud > 0.05 && lungs < 0.8) {
        whistled = true;
        audio.note('E5', { instrument: 'whistle', strength: 0.16 * loud, seconds: 0.5 });
        audio.note('B4', { instrument: 'whistle', strength: 0.12 * loud, seconds: 0.6, delay: 0.42 });
      }
    },
    poke(pan) {
      audio.play('snowPuff', { volume: 0.4, pitch: 1.15 + Math.random() * 0.4, pan });
    },
    found(index, pan) {
      audio.play('pop', { volume: 0.9, pan });
      audio.play('snowPuff', { volume: 0.7, pitch: 1.2, pan });
      audio.play('sparkle', { volume: 0.55, pitch: 0.9 + index * 0.06, pan, delay: 0.12 });
      audio.note(LADDER[index % LADDER.length]!, { strength: 0.8, delay: 0.2 });
    },
    land() {
      audio.play('boing', { volume: 0.4, pitch: 1.35 });
      audio.play('collect', { volume: 0.6 });
    },
    ah(step) {
      audio.note(['A4', 'C5', 'F5'][step] ?? 'A4', { instrument: 'clarinet', strength: 0.5 + step * 0.16, seconds: 0.26 + step * 0.12 });
      audio.play('whoosh', { volume: 0.16 + step * 0.06, pitch: 1.5 + step * 0.2 });
    },
    achoo() {
      audio.play('whoosh', { volume: 1, pitch: 1.5 });
      audio.play('snowPuff', { volume: 1.25, pitch: 1.7 });
      audio.play('snowPuff', { volume: 1, pitch: 0.75, delay: 0.05 });
      audio.play('honk', { volume: 0.5, pitch: 0.72, delay: 0.02 });
      audio.play('whoosh', { volume: 0.7, pitch: 0.8, delay: 0.18 });
    },
    giggle() {
      audio.play('giggle', { volume: 0.85, pitch: 0.74 });
      audio.play('giggle', { volume: 0.75, pitch: 0.84, delay: 0.66 });
      audio.play('giggle', { volume: 0.6, pitch: 0.78, delay: 1.3 });
    },
    hello() {
      audio.note('G4', { instrument: 'clarinet', strength: 0.55, seconds: 0.22 });
      audio.note('E5', { instrument: 'clarinet', strength: 0.6, seconds: 0.4, delay: 0.2 });
      audio.play('squeak', { volume: 0.35, pitch: 0.8, delay: 0.75 });
      audio.play('squeak', { volume: 0.35, pitch: 0.92, delay: 1.05 });
    },
    pop(index) {
      audio.play('pop', { volume: 0.8, pitch: 0.9 + index * 0.22 });
      audio.note(['E5', 'G5', 'C6'][index] ?? 'C6', { strength: 0.7 });
    },
    silence() {
      brush.stop();
      rumble.stop();
    },
  };
}
