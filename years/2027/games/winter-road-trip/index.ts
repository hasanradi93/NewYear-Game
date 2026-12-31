import type { CreateGame } from '@shared/game-engine/contract';
import { createLoop } from '@shared/game-engine/loop';
import { clamp, damp, smoothstep } from '@shared/utilities/math';
import { createArrival } from './story/arrival';
import { createEngineSound } from './driving/engine-sound';
import { createGuide } from './story/guide';
import { loadShapes } from './rendering/models';
import { STOPS } from './landscape/route';
import { createStageSet } from './story/stage-set';
import { createVoices, warmSounds } from './story/voices';

/** Fetch the models and record the sounds while the player still opens the letter. */
export const preload = async (): Promise<void> => {
  await loadShapes();
  await warmSounds();
};

const LAMPS = 8;
/** The film with the car ends here and the player takes over, in seconds. */
const HANDS_ON = 1.9;
/** Metres per second in the forest, in the village and on the last hill. */
const cruise = (d: number): number => 12.6 + 2.6 * smoothstep(20, 330, d) + 1.4 * smoothstep(420, 660, d) - 1.6 * smoothstep(STOPS.hill, STOPS.yard, d);

const createGame: CreateGame = async (context) => {
  const { hud, audio, complete } = context;
  const set = await createStageSet(context, await loadShapes());
  const { car, stage, steering, chase, stars, route, world } = set;
  const engine = createEngineSound(audio, car);
  const guide = createGuide(car, stars, steering, set.decals);
  const voices = createVoices(audio);
  const arrival = createArrival(set.play, set.home, chase, complete);

  let phase: 'waiting' | 'driving' | 'arriving' | 'home' = 'waiting';
  /** Metres of road drawn behind the car. More while the camera looks back. */
  let behind = 100;
  let time = 0;
  /** Seconds since the player pressed "Play". */
  let played = 0;
  let lamps = 0;
  let told = false;

  const drive = (dt: number): void => {
    const wanted = Math.min(cruise(car.d) * car.pace + set.boost * 2.2, arrival.limit(car.d));
    played += dt;
    car.speed = wanted < car.speed ? damp(car.speed, wanted, 9, dt) : damp(car.speed, wanted, 1.5, dt);
    if (phase === 'driving') car.aim = steering.aim;
    car.d += car.speed * dt;
    behind = damp(behind, 16, 1.4, dt);
    if (phase === 'driving') guide.update(dt, time);
    voices.update(car.d);
    if (!told && played > HANDS_ON) {
      told = true;
      hud.hint('Slide left and right to steer', 5);
    }
    arrival.update(dt, time);
    if (arrival.begun && phase === 'driving') phase = 'arriving';
    if (arrival.over) phase = 'home';
    const done = arrival.over ? LAMPS : Math.min(LAMPS - 1, Math.floor((car.d / (STOPS.home - 20)) * LAMPS));
    if (done === lamps) return;
    lamps = done;
    hud.setProgress(lamps, LAMPS);
  };

  const step = (passed: number): void => {
    // The very first frame can carry a time from before the start.
    const dt = Math.max(0, passed);
    time += dt;
    world.uniforms.uTime.value = time;
    steering.update(dt);
    set.begin();
    if (phase !== 'waiting') drive(dt);
    set.actors(dt, time, car.d - behind, car.d + set.reach);
    car.update(dt, time);
    set.surroundings(dt, time, behind);
    engine.update(dt);
    chase.update(dt, time);
    set.end();
    // The stage draws fewer pixels on slow phones. While the ticket flies away the whole page is busy,
    // so those moments must not count.
    stage.render(played > 0 && played < 2.5 ? 1 / 60 : dt);
  };
  step(1 / 60);
  const loop = createLoop(step);
  loop.start();

  return {
    start() {
      phase = 'driving';
      hud.setProgress(0, LAMPS);
      engine.start();
      audio.play('honk', { volume: 0.7 });
      chase.show('drive', 2.4);
    },
    pause() {
      loop.stop();
      engine.hold(true);
    },
    resume() {
      engine.hold(false);
      loop.start();
    },
    destroy() {
      loop.stop();
      engine.stop();
      set.destroy();
    },
    inspect() {
      const star = stars.next(car.d + 2);
      const { calls, triangles } = stage.renderer.info.render;
      return {
        phase, progress: clamp(car.d / STOPS.home), d: car.d, x: car.x, speed: car.speed, heading: route.heading(car.d),
        stars: stars.taken, total: stars.total, target: steering.touchFor(star?.x ?? 0), calls, triangles,
      };
    },
  };
};

export default createGame;
