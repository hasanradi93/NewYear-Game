import type { CreateGame } from '@shared/game-engine/contract';
import { createCanvasStage } from '@shared/game-engine/canvas-stage';
import { createLoop } from '@shared/game-engine/loop';
import { createTimeline } from '@shared/animations/timeline';
import { createBreather } from '@shared/utilities/timing';
import { createActs } from './snowman/acts';
import { createBrush } from './search/brush';
import { createCrumbs } from './world/crumbs';
import { createFinale } from './scenery/finale';
import { createFriends } from './friends';
import { arrange } from './world/layout';
import { createMood } from './snowman/mood';
import { loadPictures } from './world/pictures';
import { createRobin } from './friends/robin';
import { createSceneSetup } from './scenery/scene-setup';
import { createScenery } from './scenery/scenery';
import { createSearch } from './search/search';
import { createSnowView } from './snow/snow-view';
import { createSnowfield } from './snow/snowfield';
import { createSnowman } from './snowman/snowman';
import { createSounds } from './world/sounds';
import { blowStorm } from './snow/storm';
import { hideThings } from './search/things';
import type { World } from './world/world';

export const preload = loadPictures;

/** Three pictures lie on top of each other: ground and snowman, then the snow, then everything that flies. */
const createGame: CreateGame = async ({ host, hud, audio, random, reducedMotion, quality, complete }) => {
  const pictures = await loadPictures();
  const { sprites } = pictures;
  const breathe = createBreather();
  const under = createCanvasStage(host, quality, true);
  const snow = createSnowView(host, () => scenery.refresh());
  const over = createCanvasStage(host, quality);
  await breathe();
  const things = hideThings(random);
  const seed = random.int(1, 9999);
  const layout = arrange(under.view);
  const world: World = {
    sprites,
    timeline: createTimeline(),
    sounds: createSounds(audio),
    crumbs: createCrumbs(sprites, quality),
    snowman: createSnowman(sprites),
    calm: reducedMotion,
    layout,
    field: createSnowfield(layout, seed),
  };
  await breathe();
  const { timeline, sounds, crumbs, snowman } = world;
  let phase: 'waiting' | 'playing' | 'ending' | 'done' = 'waiting';
  let paused = false;
  let touched = false;
  let shake = 0;

  const scenery = createScenery(pictures, reducedMotion, quality === 'low' ? 10 : 26);
  const robin = createRobin(world);
  const friends = createFriends(world);
  const finale = createFinale(world);
  const acts = createActs(snowman, timeline, {
    storm() {
      blowStorm(world, things, random);
      robin.blowAway();
    },
    puff(place, size) {
      const { x, y } = snowman.spot(place);
      crumbs.burst(x, y, size * world.layout.snowman.size, 6 + size / 3);
    },
    shake: (power) => { shake = reducedMotion ? 0 : power; },
    sparkle(place) {
      const { x, y } = snowman.spot(place);
      for (let i = 0; i < 12; i += 1) crumbs.star(x, y, 42 * world.layout.snowman.size);
    },
  }, sounds);
  const mood = createMood(snowman, timeline, acts, sounds);
  const search = createSearch(world, things, friends, robin, mood, hud);
  const brush = createBrush(host, world, {
    active: () => phase === 'playing' && !paused,
    press(x, y) {
      touched = true;
      if (robin.touches(x, y)) robin.poke();
      else if (snowman.touches(x, y)) mood.poke();
      else return friends.poke(x, y);
      return true;
    },
    stroke: search.look,
  });

  const setup = createSceneSetup(world, things, scenery, snow, seed);
  await setup.first(under.view);
  under.onResize((view) => setup.again(view, phase !== 'waiting'));

  const end = async (): Promise<void> => {
    phase = 'ending';
    hud.hint(null);
    acts.dance();
    friends.cheer(things, finale.floor);
    await finale.play();
    phase = 'done';
    complete();
  };

  const update = (dt: number): void => {
    timeline.update(dt);
    brush.update(dt);
    mood.watch(brush.hand);
    mood.update(dt);
    if (phase === 'playing') {
      search.update(dt);
      if (search.home === things.filter((thing) => thing.needed).length && !mood.busy) void end();
    }
    for (const part of [snowman, friends, robin, crumbs, scenery, finale]) part.update(dt);
    shake = Math.max(0, shake - dt * 2.2);
  };

  const draw = (time: number): void => {
    const jolt = shake * shake * 7;
    const x = Math.sin(time * 71) * jolt;
    const y = Math.sin(time * 83 + 1) * jolt + finale.sky;
    under.begin();
    scenery.drawBehind(under.ctx, finale.sky);
    finale.drawBehind(under.ctx);
    under.ctx.translate(x, y);
    search.drawBelow(under.ctx);
    snowman.draw(under.ctx);
    mood.drawBreath(under.ctx);
    snow.draw();
    snow.move(x, y);
    over.begin();
    over.ctx.save();
    over.ctx.translate(x, y);
    scenery.drawGlitter(over.ctx, world.field);
    friends.draw(over.ctx);
    robin.draw(over.ctx);
    search.drawAbove(over.ctx);
    crumbs.draw(over.ctx);
    brush.draw(over.ctx);
    over.ctx.restore();
    finale.drawBalls(over.ctx);
  };

  const loop = createLoop((dt, time) => {
    // The first step after loading can be negative, because the browser's frame began before the loop did.
    update(Math.max(0, dt));
    draw(time);
  });
  draw(0);
  loop.start();

  return {
    start() {
      phase = 'playing';
      hud.setProgress(0, things.filter((thing) => thing.needed).length);
      hud.hint('Rub the snow away to wake him', 5);
      // Players who wait and wonder see how it is done.
      timeline.after(2.4, () => { if (!touched && search.next) brush.show(search.next); });
    },
    pause() {
      paused = true;
      loop.stop();
      sounds.silence();
    },
    resume() {
      paused = false;
      loop.start();
    },
    destroy() {
      loop.stop();
      timeline.clear();
      sounds.silence();
      brush.destroy();
      over.destroy();
      snow.destroy();
      under.destroy();
    },
    inspect() {
      const { next, home } = search;
      return {
        phase, found: home, total: 5, busy: mood.busy, brush: world.layout.brush, hand: { ...brush.at },
        target: next && { x: next.x, y: next.y, radius: next.radius, seen: next.seen },
        things: things.map(({ kind, x, y, found }) => ({ kind, x, y, found })),
      };
    },
  };
};

export default createGame;
