import { createTimeline } from '@shared/animations/timeline';
import { createCanvasStage } from '@shared/game-engine/canvas-stage';
import type { CreateGame } from '@shared/game-engine/contract';
import { createLoop } from '@shared/game-engine/loop';
import { createCamera } from './player/camera';
import { createControls } from './player/controls';
import { hideNumbers, ordinaryThings } from './hiding/disguises';
import { createGlitter } from './effects/glitter';
import { createHelp } from './story/help';
import { createHiddenNumber, type HiddenNumber } from './hiding/hidden-number';
import { createHooks } from './hiding/hooks';
import { createLights } from './effects/lights';
import { createLittleSign } from './hiding/little-sign';
import { loadPictures } from './village/pictures';
import { createRockets } from './effects/rockets';
import { createScenery } from './village/scenery';
import { createSounds } from './effects/sounds';
import { createStory } from './story/story';
import { createThieves } from './mice/thieves';
import { createTouch } from './player/touch';
import { createTower } from './village/tower';
import { createToys } from './toys';
import { createMoon } from './toys/moon';
import { createTrail } from './story/trail';
import { createWeather } from './effects/weather';
import { createWindows } from './village/windows';
import type { Thing, World } from './village/world';

/** Mice stole the year from the clock tower. Look around the village and find 2, 0, 2 and 7. */
const createGame: CreateGame = async ({ host, hud, audio, random, reducedMotion: calm, quality, complete }) => {
  const pictures = await loadPictures();
  const simple = quality === 'low';
  const stage = createCanvasStage(host, quality, true);
  const { ctx, view } = stage;
  const camera = createCamera();
  const timeline = createTimeline();
  const glitter = createGlitter(simple);
  const sounds = createSounds(audio, camera);
  const world: World = { camera, sprites: pictures.sprites, sounds, timeline, random, glitter, calm, simple };

  const chosen = hideNumbers(random);
  const hidden: HiddenNumber[] = chosen.map((disguise) => createHiddenNumber(world, disguise, (number) => story.find(number)));
  const nearest = (x: number): HiddenNumber | null =>
    hidden.filter((number) => !number.found).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] ?? null;

  const scenery = createScenery(pictures, calm, simple);
  const hooks = createHooks();
  const tower = createTower(world, hooks);
  const lights = createLights(world);
  const windows = createWindows(world);
  const rockets = createRockets(world);
  const weather = createWeather(calm, simple);
  const sign = createLittleSign(pictures.sprites, hooks);
  const trail = createTrail(world);
  const thieves = createThieves(world, nearest);
  const moon = createMoon(world);
  const things: Thing[] = [...tower.things, ...windows.things, lights, ...createToys(world, lights, ordinaryThings(chosen)), ...hidden, ...thieves.all];
  const touch = createTouch({ world, things, moon, sign, scenery });
  const controls = createControls({ host, view, camera, onTap: touch.tap, isSpecial: touch.isSpecial });
  const help = createHelp({ world, thieves, trail, nearest, hint: (text, seconds = 5, gesture) => hud.hint(text, seconds, gesture) });
  const story = createStory({ world, hud, hooks, tower, sign, thieves, trail, help, lights, windows, rockets, moon, weather, controls, complete });

  const update = (dt: number, time: number): void => {
    controls.update(dt);
    // Behind the ticket the view looks around by itself, very slowly.
    if (story.phase === 'idle' && !calm) camera.jump(tower.x + Math.sin(time * 0.17) * 130);
    camera.update(dt);
    timeline.update(dt);
    hooks.update(dt);
    for (const thing of things) thing.update?.(dt, time);
    thieves.update(dt);
    if (story.phase === 'play') help.update(dt);
    trail.update(dt);
    rockets.update(dt);
    glitter.update(dt);
    weather.update(dt, time, view, camera);
    sign.update(dt);
    sounds.update();
  };

  const draw = (time: number): void => {
    stage.begin();
    scenery.drawSky(ctx, camera, time);
    moon.draw(ctx, time);
    scenery.drawMountains(ctx, camera);
    rockets.draw(ctx);
    scenery.drawHill(ctx, camera);
    scenery.drawVillage(ctx, camera);
    camera.enter(ctx);
    things.sort((a, b) => a.near - b.near);
    for (const thing of things) thing.draw?.(ctx, time);
    trail.draw(ctx);
    glitter.draw(ctx);
    scenery.drawNear(ctx, camera);
    camera.enter(ctx);
    for (const number of hidden) number.drawFlight(ctx);
    weather.draw(ctx, view);
    sign.draw(ctx, view);
    controls.draw(ctx, time);
  };

  const loop = createLoop((dt, time) => {
    // On a slow phone the very first step can be negative, because its frame began before the loop did.
    update(Math.max(0, dt), time);
    draw(time);
  });

  stage.onResize(() => {
    camera.resize(view);
    scenery.resize(view, camera);
    sign.resize(view);
    controls.resize();
    draw(0);
  });
  camera.jump(tower.x);
  thieves.parade(true);
  loop.start();

  return {
    start: () => story.begin(),
    pause() {
      loop.stop();
      sounds.silence();
    },
    resume: () => loop.start(),
    destroy() {
      loop.stop();
      timeline.clear();
      controls.destroy();
      sounds.destroy();
      stage.destroy();
      pictures.release();
    },
    inspect() {
      const target = nearest(camera.x);
      return {
        phase: story.phase,
        found: hidden.filter((number) => number.found).length,
        home: story.home,
        total: hidden.length,
        looks: chosen.map((disguise) => disguise.look),
        ring: controls.ring,
        camera: { x: Math.round(camera.x), scale: camera.scale, width: Math.round(camera.width) },
        target: target && {
          look: target.disguise.look,
          x: Math.round(camera.screenX(target.x)),
          y: Math.round(camera.screenY(target.y)),
          visible: camera.sees(target.x, -24, target.y),
        },
      };
    },
  };
};

/** Fetch the pictures while the player still reads the ticket. */
export const preload = loadPictures;

export default createGame;
