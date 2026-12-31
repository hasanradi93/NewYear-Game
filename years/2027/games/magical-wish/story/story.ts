import { easeInOut, linear } from '@shared/animations/easing';
import type { Particles } from '@shared/animations/particles';
import type { Timeline } from '@shared/animations/timeline';
import type { GameContext } from '@shared/game-engine/contract';
import { clamp, damp, distance } from '@shared/utilities/math';
import type { Point } from '../drawing/lines';
import { mirrorPicture, pictures } from '../drawing/pictures';
import { createWanderers } from '../sky/wanderers';
import { Constellation } from '../stars/constellation';
import { createBreathing } from '../stars/living';
import { starBurst } from '../stars/star-burst';
import { createHelper } from '../touch/helper';
import type { TracerTarget } from '../touch/tracer';
import { createFinale } from './finale';
import { onScreen, placePicture, type Layout } from './layout';
import type { Conductor } from './melody';
import { AURORA, createMood } from './mood';

export type Phase = 'waiting' | 'tracing' | 'living' | 'turning' | 'finale' | 'done';

/** Seconds between two shooting stars. */
const METEORS: Record<Phase, number> = { waiting: 5, tracing: 8, living: 6, turning: 6, finale: 5, done: 2.2 };

/** The whole evening: four pictures to draw, each one comes alive, and in the end they write 2027. */
export function createStory(context: GameContext, timeline: Timeline, conductor: Conductor, sparkles: Particles) {
  const { audio, hud, random, reducedMotion } = context;
  const sky = pictures.map((picture) => new Constellation(random.chance(0.5) ? mirrorPicture(picture) : picture));
  const mood = createMood();
  const breathe = createBreathing(sparkles);
  const wanderers = createWanderers(sparkles);
  const finale = createFinale(context, timeline, conductor, sparkles, wanderers, sky[3]!, mood);
  let layout: Layout;
  let phase: Phase = 'waiting';
  let index = 0;
  let reached: () => void = () => undefined;
  let anchor: Point | null = null;
  let greeted = -1;

  const current = (): Constellation => sky[index]!;
  const angleOf = (picture: number): number => (picture - mood.turn) * layout.step;
  /** From picture units to the screen. */
  const spotAt = ({ x, y }: Point): Point => onScreen(layout, angleOf(index), x * current().unit, y * current().unit);
  const starAt = (star: number): Point => spotAt(current().stars[star] ?? { x: 0, y: 0 });

  const helper = createHelper(hud, sparkles, wanderers, () => {
    const picture = current();
    if (phase !== 'tracing' || picture.complete) return null;
    return { key: index * 10 + picture.found, star: starAt(picture.found), way: (t) => { const spot = picture.way(t); return spot && spotAt(spot); } };
  });

  const trace = (): Promise<void> => {
    phase = 'tracing';
    return new Promise((resolve) => { reached = resolve; });
  };

  const live = async (): Promise<void> => {
    phase = 'living';
    const picture = current();
    picture.finish();
    mood.point = 1;
    mood.joy = 1;
    mood.love = picture.picture.name === 'heart' ? 1 : 0;
    const [from = 0, to = 1] = [AURORA[index], AURORA[index + 1]];
    void timeline.play(3, (v) => { mood.aurora = from + (to - from) * v; });
    timeline.after(1.2, () => sky[index + 1]?.prepare());
    timeline.after(2.3, () => finale.prepare(index));
    const last = conductor.sing(index, 0.75, false, (star) => {
      picture.pulse(star, 0.9);
      mood.pulse = 1;
      if (picture.stars.length === star + 1 && !reducedMotion) wanderers.shoot(layout);
    });
    await timeline.play(last + (index === 3 ? 0.4 : 0.9), () => undefined);
  };

  const turnTo = async (next: number): Promise<void> => {
    phase = 'turning';
    anchor = null;
    mood.point = 0;
    mood.joy = 0.2;
    mood.love = 0;
    const before = current();
    index = next;
    const after = current();
    const start = mood.turn;
    if (reducedMotion) {
      await timeline.play(0.4, (v) => { before.shown = 1 - v; });
      mood.turn = next;
      await timeline.play(0.5, (v) => { after.shown = v; });
    } else {
      void timeline.play(1.2, (v) => { after.shown = v; }, linear, 0.7);
      await timeline.play(1.9, (v) => { mood.turn = start + (next - start) * v; }, easeInOut);
    }
    before.shown = 0;
    before.release();
  };

  const run = async (): Promise<void> => {
    hud.setProgress(0, pictures.length);
    hud.hint('Touch the bright star, then draw to the next one', 5);
    void timeline.play(1.5, (v) => { sky[0]!.shown = v; }, linear);
    for (let next = 0; next < pictures.length; next += 1) {
      if (next > 0) await turnTo(next);
      await trace();
      hud.setProgress(next + 1, pictures.length);
      await live();
    }
    phase = 'finale';
    await finale.play();
    phase = 'done';
    context.complete();
  };

  /** Other stars only say a friendly hello. */
  const greet = (point: Point): void => {
    const { found, stars } = current();
    const near = phase === 'turning' ? -1 : stars.findIndex((_, star) => star !== found && star !== found - 1 && distanceTo(starAt(star), point) < 30);
    if (near >= 0 && near !== greeted) {
      current().pulse(near, 0.45);
      audio.note('C7', { instrument: 'musicBox', strength: 0.1 });
    }
    greeted = near;
  };

  const target: TracerTarget = {
    next() {
      const picture = current();
      if (phase !== 'tracing' || picture.complete) return null;
      const star = starAt(picture.found);
      const reach = picture.found > 0 ? clamp(distanceTo(star, starAt(picture.found - 1)) * 0.5, 26, 50) : 56;
      return { ...star, reach };
    },
    onReach() {
      const picture = current();
      anchor = starAt(picture.found);
      conductor.star(index, picture.found);
      picture.reach();
      starBurst(sparkles, anchor, 12);
      mood.pulse = 1;
      if (picture.complete) reached();
    },
    onTouch(point) {
      Object.assign(mood.touch, point, { power: 1 });
      greet(point);
    },
  };

  return {
    mood,
    target,
    get anchor() {
      return anchor;
    },
    start: () => void run(),
    resize(next: Layout, scale: number): void {
      layout = next;
      for (const picture of sky) picture.resize(layout.size, scale);
      finale.resize(layout, scale);
      current().prepare();
      if (anchor) anchor = starAt(current().found - 1);
    },
    update(dt: number, near: number): void {
      mood.pulse = damp(mood.pulse, 0, 3.4, dt);
      mood.touch.power = damp(mood.touch.power, 0, 2.2, dt);
      current().near = damp(current().near, near, 14, dt);
      Object.assign(mood.focus, target.next() ?? { x: layout.x, y: phase === 'done' ? layout.yearY : layout.y });
      for (const picture of sky) if (picture.shown > 0) picture.update(dt);
      if (phase === 'living' && current().life > 0.4) breathe(reducedMotion ? dt * 0.3 : dt, current().picture, current().unit, spotAt);
      helper.update(dt, layout);
      wanderers.update(dt, layout, reducedMotion ? 0 : METEORS[phase]);
      finale.update(dt);
    },
    draw(ctx: CanvasRenderingContext2D): void {
      wanderers.draw(ctx);
      sky.forEach((picture, number) => {
        if (picture.shown <= 0 || (number === 3 && finale.holdsBird)) return;
        ctx.save();
        placePicture(ctx, layout, angleOf(number));
        picture.draw(ctx);
        ctx.restore();
      });
      finale.draw(ctx);
    },
    /** Give the memory of the drawings back. */
    destroy(): void {
      for (const picture of sky) picture.release();
      finale.release();
    },
    inspect: () => ({ phase, picture: index, star: current().found, stars: current().stars.length, target: target.next() }),
  };
}

const distanceTo = (a: Point, b: Point): number => distance(a.x, a.y, b.x, b.y);

export type Story = ReturnType<typeof createStory>;
