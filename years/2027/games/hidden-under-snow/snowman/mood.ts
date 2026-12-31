import type { Timeline } from '@shared/animations/timeline';
import { clamp } from '@shared/utilities/math';
import type { Acts } from './acts';
import type { Belonging, Snowman } from './snowman';
import type { Sounds } from '../world/sounds';

/** Decides what the snowman feels: how awake he is, where he looks and which reaction comes next. */
export interface Mood {
  /** 0 sleeps deeply, 5 is wide awake. */
  readonly level: number;
  readonly busy: boolean;
  /** Something came back to him. Reactions wait politely for each other. */
  receive(thing: Belonging): void;
  /** Somebody touched him. */
  poke(): void;
  /** The hand of the player, for his eyes. Null when nobody touches the snow. */
  watch(point: { x: number; y: number } | null): void;
  update(dt: number): void;
  /** The sleepy bubble at his mouth. */
  drawBreath(ctx: CanvasRenderingContext2D): void;
}

/** Faces between the reactions, from fast asleep to wide awake. */
const FACES = [
  { eyes: 0, lids: -1, mouth: 0, wide: 0.12, smile: 0.2, brows: 0, cheeks: 0.25, turn: 0.09, headY: 3, left: -0.98, right: -0.98 },
  { eyes: 0, lids: -1, mouth: 0, wide: 0.34, smile: 0.85, brows: 0.15, cheeks: 0.4, turn: 0.05, headY: 2, left: -0.95, right: -0.95 },
  { eyes: 0.5, lids: 0, mouth: 0, wide: 0.4, smile: 0.8, brows: -0.1, cheeks: 0.5, turn: 0.03, headY: 1, left: -0.85, right: -0.85 },
  { eyes: 1, lids: 1, mouth: 0, wide: 0.62, smile: 1, brows: 0.35, cheeks: 0.65, turn: 0, headY: 0, left: -0.62, right: -0.62 },
  { eyes: 1, lids: 1, mouth: 0.34, wide: 0.72, smile: 1, brows: 0.55, cheeks: 0.8, turn: 0, headY: 0, left: -0.4, right: -0.4 },
  { eyes: 1.04, lids: 1, mouth: 0.55, wide: 0.85, smile: 1, brows: 0.75, cheeks: 0.95, turn: 0, headY: 0, left: -0.2, right: -0.2 },
] as const;

export function createMood(snowman: Snowman, timeline: Timeline, acts: Acts, sounds: Sounds): Mood {
  const { pose, breath } = snowman;
  const waiting: Belonging[] = [];
  let level = 0;
  let playing = false;
  let time = 0;
  let nextBlink = 2;
  let blinking = 0;
  let lungsBefore = 0;
  let look: { x: number; y: number } | null = null;
  let attention = 0;
  let bubble = 0;
  let poked = 0;

  const rest = (): void => {
    pose.to(FACES[level] ?? FACES[5]);
    pose.to({ squash: 0, lean: 0, lift: 0, headX: 0, sniff: 0, wink: 0, twist: 0, hat: 0 });
    breath.depth = [1, 0.9, 0.7, 0.45, 0.4, 0.4][level] ?? 0.4;
    breath.pace = [1.7, 1.9, 2.1, 2.5, 2.8, 3][level] ?? 3;
  };
  rest();

  const nextAct = async (): Promise<void> => {
    if (playing) return;
    playing = true;
    for (let thing = waiting.shift(); thing; thing = waiting.shift()) {
      bubble = 0;
      await acts.react(thing);
      level += 1;
      rest();
      await timeline.play(0.25, () => undefined);
    }
    playing = false;
  };

  return {
    get level() {
      return level;
    },
    get busy() {
      return playing || waiting.length > 0;
    },
    receive(thing) {
      waiting.push(thing);
      void nextAct();
    },
    poke() {
      poked += 1;
      pose.kick('squash', 3.4);
      pose.kick('headY', 60);
      if (playing) return;
      if (level < 2) {
        // Half asleep he only mumbles and turns his head away.
        bubble = 0;
        pose.to({ turn: poked % 2 ? -0.1 : 0.14, brows: -0.7, wide: 0.2 });
        sounds.play('hoot', { volume: 0.4, pitch: 0.72 });
      } else {
        pose.to({ eyes: 0.1, lids: 1, mouth: 0.7, wide: 0.8, cheeks: 1 });
        sounds.play('giggle', { volume: 0.6, pitch: 0.76 + Math.random() * 0.1 });
      }
      timeline.after(0.9, () => playing || rest());
    },
    watch(point) {
      look = point;
      if (point) attention = 1.6;
    },
    update(dt) {
      time += dt;
      attention = Math.max(0, attention - dt);
      const awake = level >= 2;
      if (!playing) {
        const face = snowman.spot('nose');
        const near = awake && look && attention > 0;
        pose.goal.lookX = near ? clamp((look!.x - face.x) / 190, -1, 1) : awake ? Math.sin(time * 0.6) * 0.5 : 0;
        pose.goal.lookY = near ? clamp((look!.y - face.y) / 260, -0.4, 1) : 0;
        // Sway with the music when he is awake enough to hear it.
        if (level >= 3) {
          const beat = Math.sin(time * Math.PI * (116 / 60));
          pose.goal.lean = beat * 0.016 * (level - 1);
          pose.goal.turn = -beat * 0.03;
        }
      }
      nextBlink -= dt;
      if (awake && !playing && nextBlink <= 0) {
        nextBlink = level === 2 ? 1.6 : 1.4 + Math.random() * 2.8;
        blinking = 0.11;
        pose.goal.eyes = 0;
        pose.goal.lids = -0.4;
      }
      if (blinking > 0) {
        blinking -= dt;
        if (blinking <= 0 && !playing) pose.to({ eyes: FACES[level]!.eyes, lids: FACES[level]!.lids });
      }
      const lungs = snowman.lungs;
      const rising = lungs > lungsBefore;
      lungsBefore = lungs;
      const asleep = !playing && level < 2;
      if (asleep) pose.goal.mouth = rising ? 0 : 0.16 * (1 - lungs);
      bubble = asleep ? Math.max(0, bubble + (rising ? -0.35 : 0.85) * dt * (bubble < 1 || rising ? 1 : 0)) : 0;
      sounds.snore(lungs, rising, asleep ? 1 - level * 0.45 : 0);
    },
    drawBreath(ctx) {
      if (bubble < 0.04) return;
      const { size } = snowman;
      const mouth = snowman.spot('mouth');
      const r = 13 * size * Math.min(1, bubble) * (1 + Math.sin(time * 7) * 0.02);
      const x = mouth.x + 12 * size + r * 0.75;
      const y = mouth.y + r * 0.35;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 7);
      ctx.fillStyle = 'rgba(196, 224, 255, 0.42)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x - r * 0.36, y - r * 0.4, r * 0.24, r * 0.15, -0.7, 0, 7);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.fill();
      ctx.restore();
    },
  };
}
