import { easeInOut, easeOut } from '@shared/animations/easing';
import type { Timeline } from '@shared/animations/timeline';
import type { GameAudio } from '@shared/audio/game-audio';
import { Vector3 } from 'three';
import type { Diorama } from '../box/diorama';
import type { Garden } from '../garden/garden';
import type { Sounds } from './sounds';

/** The big moment: the ribbon flies, the lid jumps, and a small golden 2027 turns in the light. */
export interface Ending {
  begin(garden: Garden): void;
  update(dt: number): void;
}

/** The middle of the year stays this far below the top, in CSS pixels: under the lights of the platform. */
const HEADROOM = 130;
/** The same on a phone on its side, where only the lower part of the lid is on the screen. */
const LOW_HEADROOM = 80;

export function createEnding(set: Diorama, timeline: Timeline, sounds: Sounds, audio: GameAudio, onEnd: () => void): Ending {
  const { fox, gift, dust, eye, world } = set;
  const { uJoy, uBurst } = world.uniforms;
  let shining = false;
  let nextDust = 0;
  let wide = 3;

  const pop = (garden: Garden): void => {
    shining = true;
    sounds.finale();
    fox.mood.smiling = true;
    fox.cheer(1.4);
    garden.light.wakeAll();
    garden.light.wave([...garden.way()].reverse(), 0.06);
    dust.stars(gift.place.x, 0.4, gift.place.z, 44);
    dust.rise(0, 0.1, 0, wide, 40);
    void timeline.play(1.1, (t) => (uJoy.value = t), easeOut);
    void timeline.play(0.25, (t) => (uBurst.value = t)).then(() => timeline.play(1.8, (t) => (uBurst.value = 1 - t * 0.55)));
    void timeline.play(2, (t) => (eye.near = t), easeInOut);
    timeline.after(2.3, onEnd);
  };

  /** In front of the picture in the lid, or above the garden where the lid does not fit on the screen. */
  const yearPlace = (deep: number): { place: Vector3; size: number } => {
    const place = new Vector3(0, 1.6, -deep / 2);
    const { width, height } = set.stage.view;
    if (width > height && height <= 560) {
      while (place.y > 0.8 && eye.toScreen(place).y < LOW_HEADROOM) place.y -= 0.05;
      return { place, size: 2.7 };
    }
    if (eye.toScreen(place).y >= HEADROOM) return { place, size: 3.5 };
    place.set(0, 1.7, 0.2);
    while (place.y > 0.5 && eye.toScreen(place).y < HEADROOM + 25) place.y -= 0.05;
    return { place, size: 2.9 };
  };

  return {
    begin(garden) {
      const { layout } = garden;
      wide = Math.max(layout.wide, layout.deep) * 0.8;
      fox.sit();
      gift.wiggle(0.4);
      audio.play('giggle', { volume: 0.35, pitch: 1.3 });
      timeline.after(0.4, () => {
        const { place, size } = yearPlace(layout.deep);
        gift.open(place, size, () => pop(garden));
      });
    },
    update(dt) {
      if (!shining) return;
      nextDust -= dt;
      if (nextDust > 0) return;
      nextDust = 0.16;
      dust.rise(0, 0.1, 0, wide, 2);
    },
  };
}
