import { clamp, smoothstep } from '@shared/utilities/math';
import { Color } from 'three';
import { STOPS } from './route';
import type { Sky } from './sky';
import type { World } from '../rendering/world';

/** The evening gets later on the way home: dusk in the forest, blue hour in the village, night on the hill. */
interface Mood {
  low: Color;
  middle: Color;
  high: Color;
  top: Color;
  fog: Color;
  dome: Color;
  bounce: Color;
  key: Color;
  stars: number;
  aurora: number;
}

const mood = (colours: [string, string, string, string, string, string, string, string], stars: number, aurora: number): Mood => {
  const [low, middle, high, top, fog, dome, bounce, key] = colours.map((colour) => new Color(colour)) as [Color, Color, Color, Color, Color, Color, Color, Color];
  return { low, middle, high, top, fog, dome, bounce, key, stars, aurora };
};

const DUSK = mood(['#ffb27c', '#e08a98', '#7a68b6', '#33479c', '#8c82c6', '#8e98e0', '#6f68b4', '#ffb088'], 0.5, 0);
const BLUE = mood(['#e39a94', '#8a6cb4', '#3d4ea6', '#17275f', '#6168b8', '#6f82d6', '#4f55a4', '#d8a4b4'], 0.85, 0);
const NIGHT = mood(['#7f8fd8', '#4259b0', '#1d3180', '#0b163c', '#3d53a4', '#5c74d0', '#3b4a98', '#a9b4ee'], 1, 0.9);

export interface Evening {
  update(d: number): void;
}

export function createEvening(world: World, sky: Sky): Evening {
  const { uFog, uDome, uBounce, uKey } = world.uniforms;
  const { uLow, uMiddle, uHigh, uTop, uAurora, uStars } = sky.uniforms;
  return {
    update(d) {
      const first = smoothstep(STOPS.village - 170, STOPS.village + 60, d);
      const second = smoothstep(STOPS.hill - 90, STOPS.hill + 90, d);
      const from = second > 0 ? BLUE : DUSK;
      const to = second > 0 ? NIGHT : BLUE;
      const t = clamp(second > 0 ? second : first);
      uLow.value.lerpColors(from.low, to.low, t);
      uMiddle.value.lerpColors(from.middle, to.middle, t);
      uHigh.value.lerpColors(from.high, to.high, t);
      uTop.value.lerpColors(from.top, to.top, t);
      uFog.value.lerpColors(from.fog, to.fog, t);
      uDome.value.lerpColors(from.dome, to.dome, t);
      uBounce.value.lerpColors(from.bounce, to.bounce, t);
      uKey.value.lerpColors(from.key, to.key, t).multiplyScalar(0.46 - 0.12 * first - 0.04 * second);
      uAurora.value = from.aurora + (to.aurora - from.aurora) * t;
      uStars.value = from.stars + (to.stars - from.stars) * t;
    },
  };
}
