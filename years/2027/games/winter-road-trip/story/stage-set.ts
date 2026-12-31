import type { GameContext } from '@shared/game-engine/contract';
import { createThreeStage, type ThreeStage } from '@shared/game-engine/three-stage';
import { clamp } from '@shared/utilities/math';
import { createBits } from '../rendering/bits';
import { createBumps } from '../encounters/bumps';
import { createChase, type Chase } from '../driving/camera';
import { createCar, type Car } from '../driving/car';
import { createCarLights } from '../driving/car-lights';
import { createDecals, type Decals } from '../rendering/decals';
import { createGround } from '../landscape/ground';
import { createHome, type Home } from './home';
import { createLand } from '../landscape/land';
import { createLayout, flatSpots } from '../landscape/layout';
import { createLightMap } from '../rendering/light-map';
import type { Shapes } from '../rendering/models';
import { createEvening } from '../landscape/mood';
import { createMountains } from '../landscape/mountains';
import { createPenguins } from '../encounters/penguins';
import { createPlan } from './plan';
import type { Play } from './play';
import { BOW, STOPS, createRoute, type Route } from '../landscape/route';
import { VIEW, createScenery } from '../landscape/scenery';
import { createSky } from '../landscape/sky';
import { createSnow } from '../landscape/snow';
import { createSnowmen } from '../encounters/snowmen';
import { createSprites } from '../rendering/sprites';
import { createStars, type Stars } from '../encounters/stars';
import { createSteering, type Steering } from '../driving/steering';
import { createTurns, warmUp } from '../rendering/warm-up';
import { createWorld, type World } from '../rendering/world';

/** Everything on the stage, built once and moved every frame. */
export interface StageSet {
  readonly stage: ThreeStage;
  readonly world: World;
  readonly route: Route;
  readonly car: Car;
  readonly steering: Steering;
  readonly chase: Chase;
  readonly stars: Stars;
  readonly decals: Decals;
  readonly home: Home;
  readonly play: Play;
  /** 1 right after a full line of stars or a gift, then it fades. */
  readonly boost: number;
  readonly reach: number;
  begin(): void;
  actors(dt: number, time: number, near: number, far: number): void;
  surroundings(dt: number, time: number, behind: number): void;
  end(): void;
  destroy(): void;
}

/** Builds the world in small portions, because the ticket is moving in front of it. */
export async function createStageSet({ host, audio, random, reducedMotion, quality }: GameContext, shapes: Shapes): Promise<StageSet> {
  const breathe = createTurns();
  const light = quality === 'low';
  const route = createRoute(random, reducedMotion);
  const lightMap = createLightMap();
  const world = createWorld(route, lightMap.texture);
  const stage = createThreeStage(host, quality);
  await breathe();
  const sprites = createSprites(world, light ? 260 : 440);
  const decals = createDecals(world, 240);
  const bits = createBits(sprites, light ? 110 : 280);
  const land = createLand(random, flatSpots());
  const plan = createPlan(random);
  const layout = await createLayout(random, plan, land, light ? 0.6 : 1, breathe);
  const scenery = createScenery(world, shapes, layout, lightMap, sprites, decals, audio);
  await breathe();
  const ground = await createGround(world, land, !light, breathe);
  const sky = createSky(world, random, light ? 140 : 320);
  const mountains = createMountains(world, random, sky.uniforms.uHeading);
  const evening = createEvening(world, sky);
  await breathe();
  const snow = createSnow(world, light ? 130 : reducedMotion ? 160 : 420);
  const car = createCar(world, shapes);
  const steering = createSteering(host, stage.view);
  const chase = createChase(stage.camera, car, reducedMotion);
  const play: Play = { world, shapes, land, car, audio, random, bits, sprites, decals, shake: (power) => chase.shake(power) };
  const carLights = createCarLights(play);
  let boost = 0;
  const cheer = (): void => {
    boost = 1;
    audio.play('sparkle', { volume: 0.45 });
  };
  const bumps = createBumps(play, plan.bumps, cheer);
  const snowmen = createSnowmen(play, plan.bumps.filter((bump) => bump.kind === 'snowman'), layout.snowmen);
  const penguins = createPenguins(play, plan.bumps.filter((bump) => bump.kind === 'penguins'), layout.penguins);
  await breathe();
  const home = createHome(play, lightMap);
  const stars = createStars(play, plan.stars, { onStar: (index) => scenery.wake(scenery.byStar[index]!), onLine: cheer });
  car.onLand = (fall) => {
    if (fall < 3) return;
    audio.play('snowPuff', { volume: 0.8 });
    audio.play('boing', { volume: 0.4, pitch: 0.8 });
    bits.puff(car.x, 0.2, car.d, 22, 3.6, car.speed * 0.4);
    chase.shake(0.3);
  };
  stage.scene.add(car.root, scenery.root, bumps.root, snowmen.root, penguins.root, home.root, stars.herd.mesh, ground.mesh, mountains, sky.root, snow.points, decals.mesh, sprites.mesh);
  stage.onResize((view) => {
    chase.frame(view);
    snow.density.value = (view.height * stage.renderer.getPixelRatio()) / Math.tan((stage.camera.fov * Math.PI) / 360) / 2;
  });
  await warmUp(stage, breathe);

  return {
    stage, world, route, car, steering, chase, stars, decals, home, play,
    reach: VIEW.ahead,
    get boost() {
      return boost;
    },
    begin() {
      sprites.begin();
      decals.begin();
    },
    actors(dt, time, near, far) {
      boost = Math.max(0, boost - dt / 1.6);
      if (boost > 0.1 && random.next() < dt * 50 * boost) bits.trail(car.x, 0.5 + random.next() * 2.4, car.d - 1.4);
      bumps.update(dt, time, near, far);
      snowmen.update(dt, time, near, far);
      penguins.update(dt, time, near, far);
      stars.herd.update(near, far);
      stars.update(dt, time);
      home.update(dt, time);
      carLights.update(dt);
      if (car.d > STOPS.village - 34) scenery.wake(scenery.gate);
    },
    surroundings(dt, time, behind) {
      world.uniforms.uCar.value.set(car.x, car.y, car.d, car.yaw + car.twist);
      world.uniforms.uDip.value = 2 * Math.sqrt(BOW * stage.camera.position.y);
      world.follow(car.d);
      evening.update(car.d);
      sky.update(route.heading(car.d), stage.renderer.getPixelRatio());
      ground.update(car.d, car.x, car.y < 0.05);
      scenery.update(dt, car.d, behind, time);
      bits.update(dt);
      decals.shadow(car.x, car.y > 1.2 ? 0 : car.y, car.d, 1.75 + car.y * 0.2, clamp(0.95 - car.y * 0.14));
    },
    end() {
      sprites.end();
      decals.end();
    },
    destroy() {
      steering.destroy();
      for (const texture of [route.texture, lightMap.texture, sprites.atlas, ...ground.textures]) texture.dispose();
      stage.destroy();
    },
  };
}
