import type { Timeline } from '@shared/animations/timeline';
import type { Crumbs } from './crumbs';
import type { Layout } from './layout';
import type { Sprites } from './pictures';
import type { Snowfield } from '../snow/snowfield';
import type { Snowman } from '../snowman/snowman';
import type { Sounds } from './sounds';

/** What all parts of the game share. */
export interface World {
  readonly sprites: Sprites;
  readonly timeline: Timeline;
  readonly sounds: Sounds;
  readonly crumbs: Crumbs;
  readonly snowman: Snowman;
  /** Less movement, for people who asked their phone for it. */
  readonly calm: boolean;
  /** These two are replaced when the phone is turned, so read them fresh every time. */
  layout: Layout;
  field: Snowfield;
}

export interface Place {
  x: number;
  y: number;
}
