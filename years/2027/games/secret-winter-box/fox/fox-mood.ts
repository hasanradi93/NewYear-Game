import type { RandomSource } from '@shared/utilities/random';
import { TAU, clamp, damp, lerp, wrapAngle } from '@shared/utilities/math';
import { Vector3 } from 'three';
import type { FoxPose } from './fox-body';

/** What the moving part of the fox tells its face and its tail. */
export interface FoxState {
  readonly place: Vector3;
  readonly facing: number;
  readonly running: boolean;
  readonly flying: boolean;
  readonly sitting: boolean;
  /** Tiles per second, wanted and real. The lantern swings when they differ. */
  readonly speed: number;
  readonly moved: number;
}

/** Everything that makes the fox look alive: eyes, ears, tail, tilted head and the swinging lantern. */
export interface FoxMood {
  /** Where the player's eyes are. */
  readonly player: Vector3;
  smiling: boolean;
  glance(x: number, z: number, seconds: number): void;
  cheer(): void;
  wonder(): void;
  move(turn: (place: Vector3) => void): void;
  update(dt: number, time: number, state: FoxState): void;
}

export function createFoxMood(pose: FoxPose, random: RandomSource): FoxMood {
  const player = new Vector3(0, 9, 7);
  const focus = new Vector3();
  const swing = { x: 0, z: 0, vx: 0, vz: 0 };
  let glancing = 0;
  let puzzled = 0;
  let joy = 0;
  let blinkIn = 2;
  let moodIn = 3;
  let twitch = 0;

  /** The head follows what is interesting, and mostly that is the person playing. */
  const look = (dt: number, time: number, { place, facing, running }: FoxState): void => {
    glancing = Math.max(0, glancing - dt);
    puzzled = Math.max(0, puzzled - dt);
    const target = glancing > 0 ? focus : player;
    const [dx, dz] = [target.x - place.x, target.z - place.z];
    const turn = running ? 0 : clamp(wrapAngle(Math.atan2(dx, dz) - facing), -1.2, 1.2);
    const up = running ? 0.12 : clamp(Math.atan2(target.y - place.y - 0.55, Math.hypot(dx, dz)), -0.45, 0.62);
    pose.headTurn = damp(pose.headTurn, turn, 7, dt);
    pose.headUp = damp(pose.headUp, up, 7, dt);
    pose.tilt = damp(pose.tilt, puzzled > 0 ? 0.4 : Math.sin(time * 0.7) * 0.05, 8, dt);
    moodIn -= dt;
    if (moodIn > 0 || running) return;
    moodIn = random.range(3.4, 6.5);
    if (random.chance(0.6)) puzzled = 1.1;
    else twitch = 1;
  };

  /** The lantern hangs on a string: it stays behind when the fox starts and swings on when it stops. */
  const hang = (dt: number, time: number, { speed, moved }: FoxState): void => {
    const { phase, stride } = pose;
    swing.vx += (-swing.x * 70 - swing.vx * 3.2 + (speed - moved) * 4 + Math.sin(phase * 2) * stride * 9 + Math.sin(time * 1.9) * 0.5) * dt;
    swing.vz += (-swing.z * 62 - swing.vz * 3 + Math.cos(phase) * stride * 7 + Math.sin(time * 1.4 + 1) * 0.7) * dt;
    swing.x = clamp(swing.x + swing.vx * dt, -0.7, 0.7);
    swing.z = clamp(swing.z + swing.vz * dt, -0.6, 0.6);
    pose.swingX = swing.x;
    pose.swingZ = swing.z;
  };

  const mood: FoxMood = {
    player,
    smiling: false,
    glance(x, z, seconds) {
      focus.set(x, 0.1, z);
      glancing = seconds;
    },
    cheer() {
      joy = 1;
    },
    wonder() {
      puzzled = 1.3;
    },
    move: (turn) => turn(focus),
    update(dt, time, state) {
      look(dt, time, state);
      hang(dt, time, state);
      joy = Math.max(state.sitting ? 0.7 : 0, joy - dt * 0.55);
      const glad = clamp(joy * 1.4);
      pose.wag = Math.sin(time * lerp(2.1, 15, glad)) * lerp(0.2, 0.55, clamp(joy)) * (1 - pose.gallop * 0.7) + (state.sitting ? 0.3 : 0);
      pose.tailUp = Math.sin(time * 1.3) * 0.07 + joy * 0.25;
      pose.ears = damp(pose.ears, state.flying ? 1 : pose.gallop * 0.8, 7, dt);
      twitch = Math.max(0, twitch - dt * 2.4);
      pose.twitch = Math.sin(twitch * TAU * 2) * twitch;
      blinkIn -= dt;
      if (blinkIn < 0) blinkIn = random.range(1.6, 4.2);
      pose.blink = blinkIn < 0.13 ? Math.sin((blinkIn / 0.13) * Math.PI) : 0;
      pose.happy = mood.smiling;
    },
  };
  return mood;
}
