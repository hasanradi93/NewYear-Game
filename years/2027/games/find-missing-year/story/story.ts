import { linear } from '@shared/animations/easing';
import type { GameHud } from '@shared/game-engine/contract';
import type { Controls } from '../player/controls';
import type { Help } from './help';
import type { HiddenNumber } from '../hiding/hidden-number';
import type { Hooks } from '../hiding/hooks';
import type { Lights } from '../effects/lights';
import type { LittleSign } from '../hiding/little-sign';
import type { Rockets } from '../effects/rockets';
import type { Thieves } from '../mice/thieves';
import type { Moon } from '../toys/moon';
import type { Tower } from '../village/tower';
import type { Trail } from './trail';
import type { Windows } from '../village/windows';
import type { Weather } from '../effects/weather';
import type { World } from '../village/world';

export type Phase = 'idle' | 'play' | 'finale' | 'done';

export interface StoryOptions {
  world: World;
  hud: GameHud;
  hooks: Hooks;
  tower: Tower;
  sign: LittleSign;
  thieves: Thieves;
  trail: Trail;
  help: Help;
  lights: Lights;
  windows: Windows;
  rockets: Rockets;
  moon: Moon;
  weather: Weather;
  controls: Controls;
  complete(): void;
}

export interface Story {
  readonly phase: Phase;
  /** Numbers that hang on the tower again. */
  readonly home: number;
  begin(): void;
  find(number: HiddenNumber): void;
}

/** One more note of the little tune for every number that comes home. */
const TUNE: readonly (readonly string[])[] = [['C5', 'E5'], ['E5', 'G5'], ['G5', 'B5'], ['C6', 'E6']];
/** At midnight low screens look up to this height, to see the moon and the fireworks. The sky ends at the roofs. */
const PARTY_EYES = 385;
const ROOFS = 330;
/** Where the rockets open: beside the tower and below the upper edge of a high screen. */
const ROCKETS = [[125, 150], [-60, 105], [165, 235], [-150, 150], [60, 95], [-110, 240], [150, 120], [-40, 130]] as const;

/** The theft, the search and midnight. */
export function createStory(options: StoryOptions): Story {
  const { world, hud, hooks, tower, sign, thieves, trail, help, lights, windows, rockets, moon, weather, controls, complete } = options;
  const { camera, glitter, sounds, timeline, calm } = world;
  const total = hooks.all.length;
  let phase: Phase = 'idle';
  let home = 0;

  // Behind the ticket the last number still hangs on the tower. Its hook already counts as free, for very fast players.
  Object.assign(hooks.all[total - 1]!, { filled: true });

  const wait = (seconds: number): Promise<void> => timeline.play(seconds, () => undefined, linear);

  const lookAtTower = (seconds: number, eyes?: number): void => {
    if (calm) camera.jump(tower.x, eyes);
    else camera.glide(tower.x, seconds, eyes);
  };

  /** The view follows a number to the tower, unless the player already sees it. */
  const followHome = (): void => {
    if (!camera.sees(tower.x, -110)) lookAtTower(1.3);
  };

  /** The view follows the last thief around the corner and comes back: there is more village than the screen shows. */
  const peekAside = (): void => {
    const free = (): boolean => phase === 'play' && home === 0 && camera.turned < 8;
    if (calm) return;
    timeline.after(1.15, () => free() && camera.glide(tower.x + camera.width * 0.55, 0.95));
    timeline.after(2.35, () => free() && lookAtTower(0.95));
  };

  const midnight = async (): Promise<void> => {
    phase = 'finale';
    controls.enabled = false;
    trail.clear();
    sign.hide();
    camera.release(false);
    lookAtTower(0.7, PARTY_EYES);
    await wait(0.35);
    await tower.midnight(0.75);
    tower.shine = 1;
    lights.shine = 1;
    windows.wakeAll();
    thieves.party();
    moon.wake(60);
    glitter.burst(tower.x, 457, 34, 230);
    sounds.play('fanfare');
    const edge = Math.max(0, PARTY_EYES - camera.height / 2);
    ROCKETS.slice(0, calm ? 3 : ROCKETS.length).forEach(([x, top], index) => {
      timeline.after(index * 0.34, () => rockets.launch(tower.x + x * Math.max(1, camera.width / 420), edge + top * (1 - edge / ROOFS)));
    });
    for (let i = 0; i < 4; i += 1) timeline.after(i * 0.75, () => tower.ring());
    await wait(2.7);
    phase = 'done';
    complete();
  };

  return {
    get phase() { return phase; },
    get home() { return home; },
    begin() {
      if (phase !== 'idle') return;
      phase = 'play';
      controls.enabled = true;
      lookAtTower(0.7);
      sounds.start();
      weather.begin();
      hud.setProgress(0, total);
      hud.hint('Slide to look around. Find 2, 0, 2 and 7.', 6, 'look');
      thieves.stealLast(() => hooks.empty(total - 1));
      peekAside();
      timeline.after(1.1, () => sign.show());
      help.restart();
    },
    find(number) {
      if (phase !== 'play' || number.found) return;
      hud.hint(null);
      help.restart();
      trail.clear();
      const hook = hooks.take(number.disguise.digit);
      const arrive = async (): Promise<void> => {
        await number.goHome(hook, () => thieves.startle(number.x, number.y + number.radius, 72), followHome);
        hooks.fill(hook);
        for (const [index, note] of TUNE[home]!.entries()) sounds.note(note, 0.8, index * 0.12);
        sounds.play('collect', tower.x, { volume: 0.8 });
        home += 1;
        tower.tick();
        lights.flash(1.4);
        hud.setProgress(home, total);
        if (home === total) void midnight();
      };
      void arrive();
    },
  };
}
