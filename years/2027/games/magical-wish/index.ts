import { createParticles } from '@shared/animations/particles';
import { createTimeline } from '@shared/animations/timeline';
import { createCanvasStage } from '@shared/game-engine/canvas-stage';
import type { CreateGame } from '@shared/game-engine/contract';
import { createLoop } from '@shared/game-engine/loop';
import { createLand } from './camp/land';
import { loadLandArt } from './camp/land-art';
import { createFlakes } from './sky/flakes';
import { createNightSky } from './sky/night-sky';
import { createLayout, viewOf } from './story/layout';
import { createConductor } from './story/melody';
import { createStory } from './story/story';
import { createFingerLight } from './touch/finger-light';
import { createTracer } from './touch/tracer';

/** The platform calls this early, so the pictures are here when the game opens. */
export const preload = (): Promise<unknown> => loadLandArt(viewOf(window.innerWidth, window.innerHeight));

/** The Song of the Stars: draw from star to star and play Auld Lang Syne on a winter sky. */
const createGame: CreateGame = async (context) => {
  const { host, quality, random, reducedMotion } = context;
  const [art, sky] = await Promise.all([loadLandArt(viewOf(host.clientWidth, host.clientHeight)), createNightSky(host, quality, random, reducedMotion)]);
  const stage = createCanvasStage(host, quality);
  const timeline = createTimeline();
  const conductor = createConductor(context.audio);
  const sparkles = createParticles(quality === 'low' ? 90 : 220);
  const story = createStory(context, timeline, conductor, sparkles);
  const fingerLight = createFingerLight(sparkles);
  const flakes = createFlakes(quality === 'low' ? 24 : 60);
  const land = createLand(context, art);
  const tracer = createTracer(host, story.target);
  let layout = createLayout(stage.view);
  stage.onResize((view) => {
    layout = createLayout(view);
    sky.resize(view, layout);
    land.resize(layout);
    story.resize(layout, view.scale);
  });

  const frame = (dt: number): void => {
    const { ctx } = stage;
    timeline.update(dt);
    conductor.update(dt);
    tracer.update();
    story.update(dt, tracer.near());
    fingerLight.update(dt, tracer, story.anchor);
    sparkles.update(dt);
    land.update(dt, story.mood);
    flakes.update(dt, story.mood.snow);
    sky.render(story.mood, dt);
    stage.begin();
    story.draw(ctx);
    land.draw(ctx);
    flakes.draw(ctx, layout);
    fingerLight.draw(ctx);
    sparkles.draw(ctx);
  };
  const loop = createLoop(frame);
  frame(0);
  loop.start();

  return {
    start: () => story.start(),
    pause: () => loop.stop(),
    resume: () => loop.start(),
    destroy() {
      loop.stop();
      tracer.destroy();
      timeline.clear();
      conductor.clear();
      stage.destroy();
      sky.destroy();
      story.destroy();
    },
    inspect: () => story.inspect(),
  };
};

export default createGame;
