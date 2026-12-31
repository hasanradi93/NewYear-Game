import type { RandomSource } from '@shared/utilities/random';
import { clamp, damp, lerp, wrapAngle } from '@shared/utilities/math';
import { Vector3, type Object3D } from 'three';
import { createFoxBody } from './fox-body';
import { createFoxMood, type FoxMood } from './fox-mood';
import type { Parts } from '../drawing/models';
import type { Trail } from './trail';
import type { World } from '../drawing/world';

const FLOOR = 0.026;
const SIZE = 1.1;
const GRAVITY = 15;
/** Standing still it shows its side, its lantern and its tail. */
const REST = 0.42;

export interface FoxEvents {
  /** A paw touches the ground while it runs. */
  onStep(place: Vector3): void;
  onLand(place: Vector3, speed: number): void;
}

export interface Fox {
  readonly root: Object3D;
  readonly place: Vector3;
  /** The flame of its lantern. */
  readonly lamp: Vector3;
  readonly mood: FoxMood;
  visible: boolean;
  /** Happy: a hop, a wagging tail. */
  cheer(power: number): void;
  stand(x: number, y: number, z: number): void;
  /** Jump in a high arc and land there after some seconds. */
  leap(x: number, z: number, seconds: number, onDone?: () => void): void;
  run(trail: Trail, stopBefore: number, onDone: () => void): void;
  sit(): void;
  /** The garden was turned: go along with it. */
  move(turn: (place: Vector3) => void): void;
  update(dt: number, time: number): void;
}

interface Jump {
  readonly from: Vector3;
  readonly to: Vector3;
  readonly seconds: number;
  readonly onDone?: (() => void) | undefined;
  time: number;
}

export function createFox(world: World, parts: Parts, random: RandomSource, events: FoxEvents): Fox {
  const body = createFoxBody(world, parts);
  const { root, pose } = body;
  const mood = createFoxMood(pose, random);
  root.scale.setScalar(SIZE);
  const place = new Vector3(0, FLOOR, 0);
  const [lamp, last, ahead] = [new Vector3(), new Vector3(), new Vector3()];
  let facing = REST;
  let lift = 0;
  let liftSpeed = 0;
  let squeeze = 0;
  let sitting = false;
  let speed = 0;
  let course: { trail: Trail; at: number; end: number; onDone: () => void } | null = null;
  let jump: Jump | null = null;

  const turnTo = (angle: number, pace: number, dt: number): void => {
    facing += wrapAngle(angle - facing) * Math.min(1, dt * pace);
  };

  /** Trot, then gallop, then slow down in front of the gift. */
  const follow = (now: NonNullable<typeof course>, dt: number): void => {
    const left = now.end - now.at;
    const fast = clamp(now.at / 1.1) * 0.85 + clamp((now.at - 1) / 2) * 0.95;
    speed = damp(speed, left < 0.75 ? 0.75 + left * 2 : 1 + fast * 1.55, 7, dt);
    now.at = Math.min(now.end, now.at + speed * dt);
    const here = now.trail.at(now.at, place);
    const next = now.trail.at(now.at + 0.16, ahead);
    place.y = FLOOR;
    turnTo(here + wrapAngle(next - here) * 0.5, 13, dt);
    const before = Math.floor(pose.phase / Math.PI);
    pose.gallop = damp(pose.gallop, speed > 2.1 ? 1 : 0, 6, dt);
    pose.phase += dt * lerp(speed * 9.5, speed * 5.6, pose.gallop);
    if (Math.floor(pose.phase / Math.PI) !== before) events.onStep(place);
    if (now.at < now.end) return;
    course = null;
    now.onDone();
  };

  const fly = (now: Jump, dt: number): void => {
    now.time += dt;
    const t = clamp(now.time / now.seconds);
    place.lerpVectors(now.from, now.to, t);
    place.y += Math.sin(t * Math.PI) * (0.8 + now.seconds * 0.9);
    if (t > 0.45) turnTo(REST, 7, dt);
    if (t < 1) return;
    jump = null;
    squeeze -= 4.6;
    events.onLand(place, 3);
    now.onDone?.();
  };

  /** Little hops of joy, and the squash and stretch of soft clay. */
  const bounce = (dt: number): void => {
    liftSpeed -= GRAVITY * dt;
    lift += liftSpeed * dt;
    if (lift < 0) {
      if (liftSpeed < -1.2) {
        squeeze -= 1.6;
        events.onLand(place, 1);
      }
      lift = liftSpeed = 0;
    }
    squeeze += (-pose.squash * 330 - squeeze * 17) * dt;
    pose.squash = clamp(pose.squash + squeeze * dt, -0.3, 0.3);
  };

  return {
    root, place, lamp, mood,
    get visible() {
      return root.visible;
    },
    set visible(value) {
      root.visible = value;
    },
    cheer(power) {
      mood.cheer();
      if (!course && !jump && lift === 0) liftSpeed = 1.4 + power;
    },
    stand(x, y, z) {
      place.set(x, FLOOR + y, z);
      facing = REST;
    },
    leap(x, z, seconds, onDone) {
      sitting = mood.smiling = false;
      jump = { from: place.clone(), to: new Vector3(x, FLOOR, z), time: 0, seconds, onDone };
      squeeze += 5;
    },
    run(trail, stopBefore, onDone) {
      mood.glance(0, 0, 0);
      course = { trail, at: 0, end: trail.length - stopBefore, onDone };
    },
    sit() {
      sitting = true;
      mood.cheer();
    },
    move(turn) {
      turn(place);
      mood.move(turn);
      if (jump) for (const end of [jump.from, jump.to]) turn(end);
      course?.trail.move(turn);
    },
    update(dt, time) {
      last.copy(place);
      if (course) follow(course, dt);
      else {
        speed = damp(speed, 0, 9, dt);
        pose.gallop = damp(pose.gallop, 0, 9, dt);
        if (jump) fly(jump, dt);
        else turnTo(sitting ? REST * 0.6 : REST, 6, dt);
      }
      const running = course !== null;
      pose.stride = damp(pose.stride, running ? 1 : 0, 10, dt);
      pose.sit = damp(pose.sit, sitting ? 1 : 0, 7, dt);
      bounce(dt);
      mood.update(dt, time, { place, facing, running, sitting, speed, flying: jump !== null, moved: place.distanceTo(last) / Math.max(dt, 0.001) });
      root.position.set(place.x, place.y + lift, place.z);
      root.rotation.y = facing;
      body.apply();
      body.lampAt(lamp);
    },
  };
}
