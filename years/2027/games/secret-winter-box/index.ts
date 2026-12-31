import type { CreateGame } from '@shared/game-engine/contract';
import { trackKeyboard } from '@shared/game-engine/keyboard';
import { createLoop } from '@shared/game-engine/loop';
import { trackPointer } from '@shared/game-engine/pointer';
import { Vector3 } from 'three';
import { loadParts } from './drawing/models';
import { allTurnsLeft, nextUseful } from './puzzle/puzzle';
import { ALL_LIGHTS, createStory } from './story/story';

/** Fetch the models while the player still opens the letter. */
export const preload = loadParts;

/** Let the page answer the player between two heavy steps. */
const breathe = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

const createGame: CreateGame = async (context) => {
  const { host, hud } = context;
  const story = createStory(context, await loadParts());
  const { set, player } = story;
  const { stage, eye } = set;
  let time = 0;
  stage.onResize(({ width, height }) => story.resize(width > height));
  await breathe();
  await set.warmUp();
  await breathe();

  const step = (passed: number): void => {
    // The very first frame can carry a time from before the start.
    const dt = Math.max(0, passed);
    time += dt;
    story.update(dt, time);
  };
  step(1 / 60);
  const loop = createLoop(step);
  loop.start();

  const stopPointer = trackPointer(host, {
    down: ({ x, y }) => player.press(x, y),
    move({ x, y }, pressed) {
      eye.lean((x / stage.view.width) * 2 - 1, (y / stage.view.height) * 2 - 1);
      if (!pressed) player.hover(x, y);
    },
    up: () => eye.lean(0, 0),
  });
  const keyboard = trackKeyboard((key) => player.key(key));

  /** Where a helpful finger would tap now. Only for the automatic test players. */
  const target = (): { x: number; y: number } | null => {
    const { garden, phase } = story;
    const cell = phase === 'play' ? nextUseful(garden.puzzle) : null;
    return cell && eye.toScreen(new Vector3(garden.x(cell.index), 0.03, garden.z(cell.index)));
  };

  return {
    start() {
      hud.setProgress(0, ALL_LIGHTS);
      story.open();
    },
    pause: () => loop.stop(),
    resume: () => loop.start(),
    destroy() {
      loop.stop();
      stopPointer();
      keyboard.destroy();
      story.destroy();
    },
    inspect() {
      const { calls, triangles } = stage.renderer.info.render;
      const { phase, round, lights, garden } = story;
      return {
        phase, round, lights, progress: lights / ALL_LIGHTS, turnsLeft: allTurnsLeft(garden.puzzle), target: target(),
        turns: garden.puzzle.cells.map((cell) => cell.turn), sideways: garden.layout.quarter === 1, calls, triangles,
      };
    },
  };
};

export default createGame;
