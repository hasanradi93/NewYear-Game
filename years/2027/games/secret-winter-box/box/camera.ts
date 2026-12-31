import type { ThreeStage } from '@shared/game-engine/three-stage';
import type { Viewport } from '@shared/game-engine/viewport';
import { clamp, damp, lerp } from '@shared/utilities/math';
import { Vector3 } from 'three';

/** Space for the buttons above and the hint below the garden, in CSS pixels. On a phone on its side the hint stands beside the box. */
const SPACE = { tall: { top: 66, bottom: 92 }, low: { top: 50, bottom: 74 }, side: { top: 50, bottom: 14 } } as const;
/** Tiles never get narrower than this, even if the lid then leaves the screen. */
const TILE = 66;
/** Longer than wide open: the picture in the lid stays readable from above. */
const LENS = 1.9;

interface Framing {
  pitch: number;
  distance: number;
  /** Moves the whole picture down, in CSS pixels. */
  shift: number;
}

export interface Eye {
  /** The size of the garden, in tiles. Glides there unless `now` is set. */
  look(wide: number, deep: number, now?: boolean): void;
  /** 0 looks at the closed box from the front, 1 looks into the open garden. */
  open: number;
  /** -1 to 1 across the screen: the box answers a little to the finger. */
  lean(x: number, y: number): void;
  /** Come closer to the middle of the ending, 0 to 1. */
  near: number;
  update(dt: number, time: number): void;
  /** From the scene to CSS pixels on the screen. */
  toScreen(place: Vector3): { x: number; y: number };
  /** Where a point of the screen touches the garden (height 0.03). */
  toGarden(x: number, y: number): { x: number; z: number };
}

export function createEye(stage: ThreeStage, calm: boolean): Eye {
  const { camera } = stage;
  const goal: Framing = { pitch: 0.94, distance: 12, shift: 0 };
  const now: Framing = { ...goal };
  const closed: Framing = { ...goal };
  const size = { wide: 3, deep: 3 };
  const finger = { x: 0, y: 0, atX: 0, atY: 0 };
  const point = new Vector3();
  const ray = new Vector3();
  let jump = true;

  /** The y of a place in front of the lens, in pixels from the middle of the picture, for a camera at this distance. */
  const drop = (y: number, z: number, pitch: number, distance: number, focal: number): number =>
    (-focal * (y * Math.cos(pitch) - z * Math.sin(pitch))) / (distance - y * Math.sin(pitch) - z * Math.cos(pitch));

  /** The shortest distance that passes the test. */
  const search = (fits: (distance: number) => boolean): number => {
    let [near, far] = [3, 60];
    for (let i = 0; i < 26; i += 1) {
      const middle = (near + far) / 2;
      if (fits(middle)) far = middle;
      else near = middle;
    }
    return far;
  };

  const frame = (view: Viewport): void => {
    const { width, height } = view;
    const focal = LENS * Math.sqrt(width * height);
    camera.fov = (Math.atan(height / 2 / focal) * 360) / Math.PI;
    const { wide, deep } = size;
    const pitch = height >= width ? 0.95 : 0.9;
    const [front, back, side] = [deep / 2 + 0.1, -deep / 2 - 0.1, wide / 2 + 0.43];
    const space = height > 560 ? SPACE.tall : width > height ? SPACE.side : SPACE.low;
    const [top, bottom] = [space.top + view.safeTop, height - space.bottom - view.safeBottom];
    const span = (distance: number, low: readonly [number, number], high: readonly [number, number], tilt = pitch): number =>
      drop(...low, tilt, distance, focal) - drop(...high, tilt, distance, focal);
    const garden = search((distance) => span(distance, [0, front], [0, back]) <= bottom - top && (focal * side) / (distance - front * Math.cos(pitch)) <= width / 2 - 5);
    const lid: readonly [number, number] = [deep * 0.956 + 0.93, back - 0.3 - (deep + 0.8) * 0.29];
    const foot: readonly [number, number] = [-1.15, front + 0.35];
    const whole = search((distance) => span(distance, foot, lid) <= height - 14);
    const distance = Math.max(garden, Math.min(whole, focal / TILE));
    const middle = height / 2 - (drop(...foot, pitch, distance, focal) + drop(...lid, pitch, distance, focal)) / 2;
    const lowest = bottom - drop(0, front, pitch, distance, focal);
    const highest = top - drop(0, back, pitch, distance, focal);
    Object.assign(goal, { pitch, distance, shift: clamp(middle, Math.min(lowest, highest), Math.max(lowest, highest)) - height / 2 });
    const low = 0.58;
    const box = search((far) => span(far, [-1.2, front + 0.4], [0.5, back - 0.3], low) <= height * 0.72 && (focal * (side + 0.1)) / (far - 1.5) <= width / 2 - 4);
    Object.assign(closed, { pitch: low, distance: box, shift: height * 0.03 });
  };

  stage.onResize((view) => {
    frame(view);
    jump = true;
  });

  const eye: Eye = {
    open: 0,
    near: 0,
    look(wide, deep, at = false) {
      Object.assign(size, { wide, deep });
      frame(stage.view);
      jump ||= at;
    },
    lean(x, y) {
      finger.x = clamp(x, -1, 1);
      finger.y = clamp(y, -1, 1);
    },
    update(dt, time) {
      const speed = jump ? 1e6 : 3.4;
      jump = false;
      for (const key of ['pitch', 'distance', 'shift'] as const) now[key] = damp(now[key], goal[key], speed, dt);
      finger.atX = damp(finger.atX, finger.x, 3, dt);
      finger.atY = damp(finger.atY, finger.y, 3, dt);
      const still = calm ? 0 : 1;
      const yaw = still * (Math.sin(time * 0.33) * 0.022 + finger.atX * 0.045);
      const pitch = lerp(closed.pitch, now.pitch, eye.open) + still * (Math.sin(time * 0.27 + 1) * 0.01 - finger.atY * 0.025);
      const distance = lerp(closed.distance, now.distance, eye.open) * (1 - eye.near * 0.12);
      camera.position.set(Math.sin(yaw) * Math.cos(pitch) * distance, Math.sin(pitch) * distance, Math.cos(yaw) * Math.cos(pitch) * distance);
      camera.lookAt(0, 0, 0);
      const { width, height } = stage.view;
      camera.setViewOffset(width, height, 0, -lerp(closed.shift, now.shift, eye.open), width, height);
      camera.updateMatrixWorld();
    },
    toScreen(place) {
      point.copy(place).project(camera);
      return { x: (point.x * 0.5 + 0.5) * stage.view.width, y: (0.5 - point.y * 0.5) * stage.view.height };
    },
    toGarden(x, y) {
      ray.set((x / stage.view.width) * 2 - 1, 1 - (y / stage.view.height) * 2, 0.5).unproject(camera).sub(camera.position);
      const reach = (0.03 - camera.position.y) / ray.y;
      return { x: camera.position.x + ray.x * reach, z: camera.position.z + ray.z * reach };
    },
  };
  return eye;
}
