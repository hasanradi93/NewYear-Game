import { easeIn, linear } from '@shared/animations/easing';
import type { Particles } from '@shared/animations/particles';
import { sparkSprite } from '@shared/animations/sprites';
import type { Timeline } from '@shared/animations/timeline';
import type { GameContext } from '@shared/game-engine/contract';
import { lerp, TAU } from '@shared/utilities/math';
import type { Wanderers } from '../sky/wanderers';
import type { Constellation } from '../stars/constellation';
import { GOLD, WHITE } from '../stars/star-sprites';
import { YearWriting } from '../stars/year-writing';
import type { Layout } from './layout';
import type { Conductor } from './melody';
import { AURORA, type Mood } from './mood';

/** The last picture, which is the bird, and the last phrase of the song. */
const LAST = 3;
/** Seconds: the bird leaves, comes back and crosses the sky. */
const LEAVE = 1.1;
const CROSS = 3.3;
/** The song goes on in rhythm, and its last note sounds when the last number is written. */
const SONG = 2;
const REST = 1.5;

export interface Finale {
  resize(layout: Layout, scale: number): void;
  /** Do some of the slow work early. Call with 0, 1, 2, 3 in calm moments. */
  prepare(step: number): void;
  play(): Promise<void>;
  update(dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
  release(): void;
  /** True while the bird flies freely and no longer turns with the sky. */
  readonly holdsBird: boolean;
}

/** The bird flies away, comes back and writes 2027 into the sky with all the stars of the song. */
export function createFinale(
  { audio, reducedMotion }: GameContext, timeline: Timeline, conductor: Conductor, sparkles: Particles, wanderers: Wanderers, bird: Constellation, mood: Mood,
): Finale {
  const year = new YearWriting();
  /** Place, size and tilt of the bird. `away` is true when the finale holds it instead of the sky wheel. */
  const flight = { x: 0, y: 0, size: 1, tilt: 0, away: false };
  const facing = bird.picture.side;
  let layout: Layout;
  let dust = 0;
  let begun = false;

  const leave = (t: number): void => {
    const far = easeIn(t);
    flight.x = layout.x + facing * (layout.width * 0.5 + layout.size * 1.3) * far;
    flight.y = layout.y + Math.sin(t * Math.PI) * layout.size * 0.12 - layout.size * 0.8 * far;
    flight.size = facing * lerp(1, 0.75, t);
    flight.tilt = -0.2 * t * facing;
  };

  /** From low on the left, in a wave over the numbers, up and away to the right. */
  const cross = (t: number): void => {
    const height = (at: number): number => layout.yearY + layout.yearSize * (0.35 - 1.5 * at + 0.25 * Math.sin(at * TAU));
    const small = Math.min(0.5, (layout.yearSize * 0.62) / layout.size);
    const edge = layout.size * small * 1.3;
    const way = layout.width + edge * 2;
    flight.x = t * way - edge;
    flight.y = height(t);
    flight.size = small;
    flight.tilt = Math.atan2(height(t + 0.02) - height(t), way * 0.02) * 0.7;
    for (let index = 0; index < 4; index += 1) {
      if (flight.x > layout.x + year.place(index) * year.unit) year.letGo(index, { x: (flight.x - layout.x) / year.unit, y: (flight.y - layout.yearY) / year.unit });
    }
  };

  /** Without big movements the bird fades and the numbers light up where they stand. */
  const writeCalmly = (): void => {
    void timeline.play(0.8, (t) => { bird.shown = 1 - t; }, linear);
    for (let index = 0; index < 4; index += 1) timeline.after(1.4 + index * 0.6, () => year.letGo(index, { x: year.place(index), y: 0 }));
  };

  const celebrate = (): void => {
    year.shine(1);
    mood.pulse = 1;
    if (!reducedMotion) for (let i = 0; i < 3; i += 1) timeline.after(i * 0.28, () => wanderers.shoot(layout));
  };

  return {
    get holdsBird() {
      return flight.away;
    },
    resize(next, scale) {
      layout = next;
      year.resize(next.yearSize / 100, scale);
    },
    prepare: (step) => year.prepare(step),
    release: () => year.release(),
    async play() {
      begun = true;
      const from = mood.aurora;
      void timeline.play(5, (v) => {
        mood.aurora = lerp(from, AURORA[5], v);
        mood.snow = v;
      }, linear);
      audio.play('whoosh', { volume: 0.35, pitch: 0.8 });
      const last = conductor.sing(LAST, SONG, true, (index) => {
        mood.pulse = 1;
        if (index === 5) celebrate();
      });
      mood.love = 1;
      if (reducedMotion) writeCalmly();
      else {
        flight.away = true;
        leave(0);
        void timeline.play(LEAVE, leave, linear).then(() => timeline.play(CROSS, cross, linear)).then(() => { bird.shown = 0; });
      }
      await timeline.play(last + REST, () => undefined);
    },
    update(dt) {
      year.update(dt);
      if (!flight.away || bird.shown <= 0) return;
      Object.assign(mood.focus, { x: flight.x, y: flight.y });
      dust += dt * 70;
      for (; dust >= 1; dust -= 1) {
        const spread = layout.size * Math.abs(flight.size) * 0.4;
        sparkles.add({
          x: flight.x + (Math.random() - 0.5) * spread, y: flight.y + (Math.random() - 0.3) * spread, vx: (Math.random() - 0.5) * 30, vy: 12 + Math.random() * 34,
          life: 0.8 + Math.random() * 1.1, size: 6 + Math.random() * 12, spin: 1.5, drag: 0.8, glow: true, sprite: sparkSprite(Math.random() < 0.7 ? GOLD : WHITE),
        });
      }
    },
    draw(ctx) {
      if (!begun) return;
      ctx.save();
      ctx.translate(layout.x, layout.yearY);
      year.draw(ctx);
      ctx.restore();
      if (!flight.away || bird.shown <= 0) return;
      ctx.save();
      ctx.translate(flight.x, flight.y);
      ctx.rotate(flight.tilt);
      ctx.scale(facing * flight.size, Math.abs(flight.size));
      bird.draw(ctx);
      ctx.restore();
    },
  };
}
