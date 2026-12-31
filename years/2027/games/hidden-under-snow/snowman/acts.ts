import { easeOut } from '@shared/animations/easing';
import type { Timeline } from '@shared/animations/timeline';
import type { Belonging, Snowman } from './snowman';
import type { Sounds } from '../world/sounds';

/** What happens around the snowman while he acts. */
export interface Stagehand {
  /** The big sneeze: a storm runs over the snow. */
  storm(): void;
  /** Powder and crumbs at a place, `size` in CSS pixels at size 1. */
  puff(place: Parameters<Snowman['spot']>[0], size: number): void;
  /** A short shake of the whole picture. */
  shake(power: number): void;
  /** Little stars at a place. */
  sparkle(place: Parameters<Snowman['spot']>[0]): void;
}

/** The reactions, one for each thing he gets back. Each promise ends when he is calm again. */
export interface Acts {
  react(thing: Belonging): Promise<void>;
  /** The happy dance at the end. Runs until the game closes. */
  dance(): void;
}

export function createActs(snowman: Snowman, timeline: Timeline, stage: Stagehand, sounds: Sounds): Acts {
  const { pose, breath } = snowman;
  const wait = (seconds: number): Promise<void> => timeline.play(seconds, () => undefined);

  /** The night snow slides off his head. */
  const dropHeap = (): void => {
    if (!snowman.heap) return;
    snowman.heap = false;
    stage.puff('hat', 46);
    sounds.play('snowPuff', { volume: 0.7, pitch: 0.9 });
  };

  /** "Ah ... ah ... ah ... TCHOO!" */
  const sneeze = async (): Promise<void> => {
    breath.depth = 0.2;
    pose.to({ eyes: 0.75, lids: 0, lookX: 0.05, lookY: 0.5, brows: 0.4, wide: 0.1, smile: -0.1, mouth: 0.1, turn: 0, left: -0.6, right: -0.6 });
    await wait(0.45);
    pose.to({ sniff: 1 });
    await wait(0.14);
    pose.to({ sniff: 0.2 });
    await wait(0.12);
    pose.to({ sniff: 1.2 });
    await wait(0.22);
    for (let step = 0; step < 3; step += 1) {
      pose.to({ eyes: 0.24 - step * 0.12, lids: -0.5, brows: 0.7 + step * 0.3, mouth: 0.34 + step * 0.26, wide: 0.24, smile: 0, headY: -4 - step * 5, turn: -0.05 - step * 0.05, squash: -0.05 - step * 0.05, sniff: 0.8, lookY: -0.4 - step * 0.2, left: -0.3 + step * 0.35, right: -0.3 + step * 0.35 });
      sounds.ah(step);
      await wait(0.3 + step * 0.09);
    }
    await wait(0.16);
    pose.to({ eyes: 0, lids: 1, brows: -1.1, mouth: 1.05, wide: 0.5, headY: 19, turn: 0.1, squash: 0.34, sniff: -0.8, lookY: 0.9, left: -1.25, right: -1.25 });
    pose.kick('headY', 420);
    sounds.achoo();
    stage.storm();
    stage.shake(1);
    dropHeap();
    await wait(0.85);
    // Surprised by himself, then a little shy.
    pose.to({ eyes: 1.08, lids: 0, brows: 0.9, mouth: 0.12, wide: 0.05, smile: 0, headY: 0, turn: 0, squash: 0, sniff: 0, lookY: 0, left: -0.8, right: -0.8 });
    await wait(0.6);
    pose.to({ eyes: 1, lookX: -0.9 });
    await wait(0.36);
    pose.to({ lookX: 0.9 });
    await wait(0.36);
    pose.to({ lookX: 0, eyes: 0.6, lids: 1, wide: 0.6, smile: 1, mouth: 0, cheeks: 1, brows: 0.2, turn: 0.07 });
    sounds.play('giggle', { volume: 0.4, pitch: 0.8 });
    await wait(0.65);
  };

  /** The hat falls over his eyes. He pushes it up and blinks at the morning. */
  const blink = async (): Promise<void> => {
    dropHeap();
    pose.now.hat = 26;
    pose.to({ hat: -23, squash: 0.12, headY: 3, mouth: 0.14, wide: 0.1, smile: -0.2, brows: 0.6, turn: 0 });
    await wait(0.3);
    pose.to({ squash: 0, lookX: -0.8, turn: -0.09, left: -0.5, right: -0.5 });
    await wait(0.42);
    pose.to({ lookX: 0.8, turn: 0.09 });
    await wait(0.42);
    pose.to({ lookX: 0, turn: 0, hat: 14, eyes: 1.1, lids: 0, brows: 1.1, left: 0.9, right: 0.9 });
    sounds.play('boing', { volume: 0.45, pitch: 1.5 });
    await wait(0.24);
    pose.to({ hat: 0, left: -0.6, right: -0.6 });
    for (let i = 0; i < 3; i += 1) {
      pose.to({ eyes: 0 });
      sounds.play('tap', { volume: 0.35, pitch: 1.5 + i * 0.15 });
      await wait(0.1);
      pose.to({ eyes: 1.08 });
      await wait(0.15);
    }
    pose.to({ smile: 1, wide: 0.7, cheeks: 0.8, brows: 0.6, mouth: 0.25, lids: 1 });
    stage.sparkle('hat');
    await wait(0.6);
  };

  /** The scarf tickles. */
  const giggle = async (): Promise<void> => {
    dropHeap();
    pose.to({ eyes: 1.05, lids: 1, brows: 0.8, mouth: 0.15, wide: 0.2, smile: 0.3, squash: -0.05 });
    await wait(0.3);
    pose.to({ eyes: 0, lids: 1, cheeks: 1, mouth: 0.62, wide: 0.86, smile: 1, brows: 0.3 });
    sounds.giggle();
    for (let i = 0; i < 9; i += 1) {
      const side = i % 2 ? 1 : -1;
      const strength = 1 - i * 0.07;
      pose.to({ squash: i % 2 ? 0.1 * strength : -0.05, lean: side * 0.05 * strength, turn: -side * 0.09 * strength, headY: i % 2 ? 5 : -2, left: -0.75 + (i % 2) * 0.35, right: -0.4 - (i % 2) * 0.35 });
      await wait(0.2);
    }
    pose.to({ squash: 0, lean: 0, turn: 0, headY: 0, eyes: 0.55, mouth: 0.2 });
    await wait(0.45);
  };

  /** Warm hands at last. Hello, everybody! */
  const hello = async (): Promise<void> => {
    pose.to({ left: 0.15, right: 0.15, twist: 0, eyes: 1.08, lids: 0, brows: 0.9, mouth: 0.15, wide: 0.15, smile: 0.3, lookY: 0.35, lookX: -0.7 });
    await wait(0.35);
    pose.to({ lookX: 0.7 });
    await wait(0.35);
    pose.to({ lookX: 0, lookY: 0, left: -0.7, right: 1.0, eyes: 1, lids: 1, mouth: 0.55, wide: 0.86, smile: 1, cheeks: 0.9, turn: 0.08, lean: -0.04 });
    sounds.hello();
    for (let i = 0; i < 6; i += 1) {
      pose.to({ right: i % 2 ? 1.28 : 0.82, twist: i % 2 ? 0.2 : -0.24, squash: i % 2 ? 0.03 : -0.03, wink: i > 2 && i < 5 ? 1 : 0 });
      await wait(0.19);
    }
    pose.to({ left: 1.1, right: 1.1, twist: 0, wink: 0, squash: -0.07, headY: -3 });
    stage.sparkle('top');
    sounds.play('yip', { volume: 0.3, pitch: 0.7 });
    await wait(0.42);
  };

  /** Three buttons, one after the other, and he grows with every one. */
  const proud = async (): Promise<void> => {
    pose.to({ lookY: 0.9, eyes: 0.9, mouth: 0.1, wide: 0.2, brows: 0.4 });
    for (let i = 0; i < 3; i += 1) {
      sounds.pop(i);
      stage.puff('buttons', 12);
      pose.kick('squash', -1.6);
      pose.to({ squash: -0.05 * (i + 1), headY: -2 * (i + 1) });
      await wait(0.25);
    }
    pose.to({ squash: -0.17, headY: -8, lookY: -0.55, eyes: 0, lids: 0.7, smile: 1, wide: 0.55, mouth: 0, brows: 1, cheeks: 0.9, left: -0.25, right: -0.25, turn: -0.05 });
    sounds.note('C5', { instrument: 'clarinet', strength: 0.5, seconds: 0.24 });
    sounds.note('G5', { instrument: 'clarinet', strength: 0.55, seconds: 0.5, delay: 0.22 });
    await wait(0.95);
    // Too much pride: a small burp of snow.
    pose.to({ squash: 0.12, headY: 3, eyes: 1.1, lids: 0, mouth: 0.3, wide: 0.02, smile: 0, lookY: 0, turn: 0 });
    stage.puff('mouth', 20);
    sounds.play('honk', { volume: 0.32, pitch: 0.45 });
    await wait(0.4);
    pose.to({ squash: 0, headY: 0, eyes: 0.5, lids: 1, smile: 1, wide: 0.8, mouth: 0.4, cheeks: 1 });
    await wait(0.5);
  };

  const parts: Record<Belonging, () => Promise<void>> = { nose: sneeze, hat: blink, scarf: giggle, mittens: hello, buttons: proud };

  return {
    react: (thing) => parts[thing](),
    dance() {
      pose.to({ eyes: 0, lids: 1, mouth: 0.75, wide: 0.95, smile: 1, cheeks: 1, brows: 0.8, lookX: 0, lookY: 0 });
      let step = 0;
      const beat = 60 / 116;
      const next = (): void => {
        const side = step % 2 ? 1 : -1;
        pose.to({ lean: side * 0.10, turn: -side * 0.12, left: side < 0 ? 1.25 : 0.1, right: side > 0 ? 1.25 : 0.1, headX: side * 3, eyes: step % 8 > 5 ? 1 : 0 });
        sounds.play('crunch', { volume: 0.4, pitch: 0.8 });
        void timeline.play(beat, (t) => {
          pose.goal.lift = Math.sin(t * Math.PI) * 30;
          pose.goal.squash = t > 0.82 || t < 0.1 ? 0.2 : -0.1;
        }, (t) => t).then(() => {
          if (step % 2 === 0) stage.puff('buttons', 8);
          step += 1;
          next();
        });
      };
      void timeline.play(0.3, (t) => { pose.goal.squash = 0.3 * easeOut(t); }).then(next);
    },
  };
}
