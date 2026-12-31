import { createTimeline } from '@shared/animations/timeline';
import type { GameContext } from '@shared/game-engine/contract';
import { Vector3 } from 'three';
import { createDiorama, type Diorama } from '../box/diorama';
import { createEnding } from './ending';
import { createGarden, quarterTurn, type Garden } from '../garden/garden';
import { ROUNDS } from '../puzzle/generator';
import { createHelper } from './helper';
import type { Parts } from '../drawing/models';
import { moveOn, openBox, type Theatre } from './passages';
import { createPlayer, type Player } from './player';
import { wayLit } from '../puzzle/puzzle';
import { foxReactions, gardenReactions } from './reactions';
import { IN_KEY, createSounds } from './sounds';
import { createTrail } from '../fox/trail';

export type Phase = 'waiting' | 'opening' | 'play' | 'walking' | 'changing' | 'finale' | 'done';

/** Progress lights of every round. */
const LIGHTS = [3, 5] as const;
export const ALL_LIGHTS = LIGHTS[0] + LIGHTS[1];
/** Seconds per tile of the golden wave. */
const PACE = 0.075;
/** The fox stops this far from the middle of the gift. */
const POLITE = 0.52;

export interface Story {
  readonly set: Diorama;
  readonly player: Player;
  readonly phase: Phase;
  readonly round: number;
  /** Lit progress lights. */
  readonly lights: number;
  readonly garden: Garden;
  open(): void;
  /** The phone was turned: lay the garden down the other way, keep everything that was done. */
  resize(sideways: boolean): void;
  update(dt: number, time: number): void;
  destroy(): void;
}

export function createStory(context: GameContext, parts: Parts): Story {
  const { hud, audio, random, reducedMotion, complete } = context;
  const timeline = createTimeline();
  const sounds = createSounds(audio, timeline);
  let phase: Phase = 'waiting';
  let round = 0;
  let lights = 0;
  let lit = 0;
  let sideways = false;
  let yipIn = 0;

  const set: Diorama = createDiorama(context, parts, foxReactions(() => set, sounds));
  const { fox, gift, eye } = set;
  const theatre: Theatre = { set, timeline, sounds, audio, calm: reducedMotion };

  const makeGarden = (): Garden => {
    const own: Garden = createGarden(random, ROUNDS[round]!, sideways, gardenReactions(set, sounds, () => own, () => solve()));
    return own;
  };
  let garden = makeGarden();
  /** The next garden while the old one still folds away. */
  let upcoming: Garden | null = null;

  const yip = (pitch: number): void => {
    if (yipIn > 0) return;
    yipIn = 2.2;
    audio.play('yip', { volume: 0.4, pitch, pan: fox.place.x / 3 });
  };

  const helper = createHelper(set, () => audio.play('squeak', { volume: 0.12, pitch: 0.7 }), () => {
    audio.play('sparkle', { volume: 0.35, pitch: IN_KEY.fromC });
    hud.hint('Turn the tile the firefly shows you', 5);
  });

  const player = createPlayer(set, sounds, {
    onTurn(useful) {
      hud.hint(null); // the player knows what to do
      helper.turned(useful);
      const now = wayLit(garden.puzzle, garden.light.current);
      if (now > lit) {
        fox.cheer(0.4);
        yip(1 + now * 0.25);
      } else if (now < lit) fox.mood.wonder();
      lit = now;
      const reached = (round === 0 ? 0 : LIGHTS[0]) + Math.floor(now * LIGHTS[round]! + 0.001);
      if (reached <= lights) return;
      lights = reached;
      hud.setProgress(lights, ALL_LIGHTS);
    },
    onFox() {
      fox.cheer(0.8);
      yip(1.1);
    },
    onGift() {
      gift.wiggle(0.6);
      audio.play('giggle', { volume: 0.3, pitch: 1.25 });
    },
  });

  const ending = createEnding(set, timeline, sounds, audio, () => {
    phase = 'done';
    complete();
  });

  const begin = (): void => {
    phase = 'play';
    lit = 0;
    player.play(garden);
    helper.begin(garden, round === 0);
    fox.mood.wonder();
    yip(1);
    hud.hint(round === 0 ? 'Tap a tile to turn it' : 'Build a longer road to the gift', round === 0 ? 7 : 4);
  };

  /** The light arrived: a golden wave, and then the fox runs. */
  const solve = (): void => {
    phase = 'walking';
    player.play(null);
    helper.rest();
    hud.hint(null);
    const way = garden.way();
    fox.cheer(1.2);
    timeline.after(0.2, () => {
      garden.light.wave(way, PACE);
      sounds.solved(way.length, PACE);
    });
    timeline.after(0.55 + way.length * PACE, () => {
      yipIn = 0;
      yip(1.15);
      fox.run(createTrail(way.map((index) => new Vector3(garden.x(index), 0, garden.z(index)))), POLITE, arrive);
    });
  };

  const arrive = (): void => {
    if (round + 1 === ROUNDS.length) {
      phase = 'finale';
      ending.begin(garden);
      return;
    }
    phase = 'changing';
    fox.cheer(0.6);
    gift.wiggle(0.75);
    audio.play('giggle', { volume: 0.4, pitch: 1.2 });
    timeline.after(0.7, () => {
      round += 1;
      const next = makeGarden();
      upcoming = next;
      moveOn(theatre, garden, next, () => {
        garden = next;
        upcoming = null;
      }, begin);
    });
  };

  return {
    set, player,
    get phase() {
      return phase;
    },
    get round() {
      return round;
    },
    get lights() {
      return lights;
    },
    get garden() {
      return garden;
    },
    open() {
      phase = 'opening';
      openBox(theatre, garden, begin);
    },
    resize(value) {
      if (value !== sideways) {
        sideways = value;
        for (const place of [garden, upcoming]) place?.turnSideways(value);
        for (const actor of [fox, gift, set.firefly]) actor.move(quarterTurn(value));
      }
      const { layout } = garden;
      set.case.fit(layout, true);
      eye.look(layout.wide, layout.deep, true);
    },
    update(dt, time) {
      timeline.update(dt);
      yipIn -= dt;
      // Something inside the closed box cannot wait.
      if (phase === 'waiting') set.case.open = 0.016 * Math.max(0, Math.sin(time * 1.3)) ** 10 * Math.abs(Math.sin(time * 24));
      if (phase === 'play') helper.update(dt);
      garden.update(dt);
      ending.update(dt);
      set.draw(dt, time, garden, player);
    },
    destroy() {
      timeline.clear();
      hud.hint(null);
      set.destroy();
    },
  };
}
