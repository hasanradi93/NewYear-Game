import { easeInOut, easeOut, easeOutBack } from '@shared/animations/easing';
import type { Timeline } from '@shared/animations/timeline';
import type { GameAudio } from '@shared/audio/game-audio';
import type { Diorama } from '../box/diorama';
import type { Garden } from '../garden/garden';
import type { Sounds } from './sounds';

/** What every passage needs: the scene, its clock and its sounds. */
export interface Theatre {
  readonly set: Diorama;
  readonly timeline: Timeline;
  readonly sounds: Sounds;
  readonly audio: GameAudio;
  /** No camera moves for people who feel unwell with them. */
  readonly calm: boolean;
}

/** Seconds the closed box trembles before it opens. */
const TREMBLE = 0.5;

/** The box cannot wait any longer: it rattles, light presses through the gap, and the lock springs open. */
export function openBox(theatre: Theatre, garden: Garden, onReady: () => void): void {
  const { set, timeline, audio } = theatre;
  audio.play('giggle', { volume: 0.2, pitch: 1.4 });
  void timeline.play(TREMBLE, (t) => {
    set.case.open = 0.022 * t * Math.abs(Math.sin(t * 19));
    set.case.leak = 1 + t * 1.6;
  }).then(() => {
    set.case.leak = 1;
    liftLid(theatre, garden, onReady);
  });
}

/** The lid opens, warm light pours out, the garden rises, the fox and the gift jump out of the depth. */
function liftLid({ set, timeline, sounds, calm }: Theatre, garden: Garden, onReady: () => void): void {
  const { fox, gift, eye, dust, world } = set;
  const { uBurst } = world.uniforms;
  const { start, goal } = garden.puzzle;
  sounds.opening();
  void timeline.play(1.25, (t) => (set.case.open = t), easeOutBack);
  void timeline.play(calm ? 0.01 : 1.5, (t) => (eye.open = t), easeInOut, 0.08);
  void timeline.play(0.4, (t) => (uBurst.value = t), easeOut).then(() => timeline.play(1.5, (t) => (uBurst.value = 1 - t)));
  void timeline.play(1.6, (t) => (set.snowing = t), easeInOut, 0.8);
  timeline.after(0.3, () => dust.rise(0, 0, 0, 2.4, 46));
  garden.fold(true, start, 0.55, 0.13);
  timeline.after(0.95, () => {
    fox.visible = true;
    fox.stand(0, -0.9, 0);
    fox.leap(garden.x(start), garden.z(start), 0.95);
  });
  timeline.after(1.2, () => {
    gift.visible = true;
    gift.stand(0, -0.9, 0);
    gift.leap(garden.x(goal), garden.z(goal), 1, () => dust.puff(gift.place.x, 0.05, gift.place.z, 12, 0.9));
  });
  timeline.after(2.35, onReady);
}

/** The gift hops away, the garden folds into the next one, and the fox leaps after it. */
export function moveOn({ set, timeline, audio }: Theatre, old: Garden, next: Garden, onSwap: () => void, onReady: () => void): void {
  const { fox, gift, eye, dust } = set;
  const { start, goal } = next.puzzle;
  audio.play('boing', { volume: 0.5 });
  gift.leap(next.x(goal), next.z(goal), 1.75, () => {
    audio.play('stamp', { volume: 0.3, pitch: 1.2 });
    dust.puff(gift.place.x, 0.05, gift.place.z, 14, 1);
  });
  old.fold(false, old.puzzle.goal, 0.2, 0.05);
  timeline.after(0.3, () => {
    audio.play('whoosh', { volume: 0.3, pitch: 0.8 });
    fox.leap(next.x(start), next.z(start), 1.3);
  });
  timeline.after(0.62, () => {
    onSwap();
    set.case.fit(next.layout, false);
    eye.look(next.layout.wide, next.layout.deep);
    next.fold(true, start, 0.05, 0.075);
  });
  timeline.after(2.05, onReady);
}
