import { clamp } from '@shared/utilities/math';
import { Group, Mesh, Vector3 } from 'three';
import type { FoxPart, Parts } from '../drawing/models';
import { toyMaterial } from '../drawing/toy-material';
import type { World } from '../drawing/world';

/** Joints of the toy, the same numbers as SPOTS in tools/modeling/models/box_fox.py. */
const SPOT = {
  body: [0, 0.245, 0], head: [0, 0.365, 0.15], ear: [0.118, 0.235, 0.045], eyes: [0, 0.142, 0.184],
  front: [0.074, 0.17, 0.115], back: [0.08, 0.17, -0.125], tail: [0, 0.275, -0.165], lamp: [0.33, 0.735, 0.06],
} as const;

/** Everything the fox can do with its body. All values can change at any moment; the body follows smoothly by itself. */
export interface FoxPose {
  /** How far the legs swing, 0 stands still. */
  stride: number;
  /** Moves the legs. One full step is 2 PI. */
  phase: number;
  /** 0 trots, 1 gallops. */
  gallop: number;
  sit: number;
  /** Where the head points, in radians from straight ahead. */
  headTurn: number;
  headUp: number;
  tilt: number;
  /** Tail: side swing in radians, and how high it is held. */
  wag: number;
  tailUp: number;
  /** 0 relaxed, 1 laid back. */
  ears: number;
  twitch: number;
  blink: number;
  happy: boolean;
  /** Positive stretches upwards, negative squashes. */
  squash: number;
  /** Swing of the lantern, forwards and sideways. */
  swingX: number;
  swingZ: number;
}

export interface FoxBody {
  readonly root: Group;
  readonly pose: FoxPose;
  /** Move all pieces into the current pose. */
  apply(): void;
  /** Where the flame of the lantern is, in the scene. */
  lampAt(out: Vector3): Vector3;
}

export function createFoxBody(world: World, parts: Parts): FoxBody {
  const paint = toyMaterial(world, { dusk: [0.74, 0.76, 0.82] });
  const root = new Group();
  const body = new Group();
  const head = new Group();
  const piece = (part: FoxPart, parent: Group, spot: readonly [number, number, number], mirror = false): Mesh => {
    const mesh = new Mesh(parts[part], paint);
    mesh.position.set(...spot);
    if (mirror) mesh.scale.x = -1;
    mesh.frustumCulled = false;
    parent.add(mesh);
    return mesh;
  };
  root.add(body);
  body.position.set(...SPOT.body);
  const inBody = (spot: readonly [number, number, number]): [number, number, number] => [spot[0] - SPOT.body[0], spot[1] - SPOT.body[1], spot[2] - SPOT.body[2]];
  piece('body', body, [0, 0, 0]);
  head.position.set(...inBody(SPOT.head));
  body.add(head);
  piece('head', head, [0, 0, 0]);
  const ears = [piece('ear', head, SPOT.ear), piece('ear', head, [-SPOT.ear[0], SPOT.ear[1], SPOT.ear[2]], true)];
  const eyes = piece('eyes', head, SPOT.eyes);
  const joy = piece('joy', head, SPOT.eyes);
  const tail = piece('tail', body, inBody(SPOT.tail));
  const lamp = piece('lamp', body, inBody(SPOT.lamp));
  const legs = [SPOT.front, SPOT.back].flatMap(([x, y, z]) => [piece('leg', root, [x, y, z]), piece('leg', root, [-x, y, z])]);
  const flame = new Vector3();

  const pose: FoxPose = {
    stride: 0, phase: 0, gallop: 0, sit: 0, headTurn: 0, headUp: 0, tilt: 0, wag: 0, tailUp: 0, ears: 0, twitch: 0,
    blink: 0, happy: false, squash: 0, swingX: 0, swingZ: 0,
  };

  return {
    root,
    pose,
    apply() {
      const { stride, phase, gallop, sit, squash } = pose;
      const trot = stride * (1 - gallop);
      const leap = stride * gallop;
      const bob = Math.abs(Math.sin(phase)) * 0.022 * trot + Math.max(0, Math.sin(phase + 0.5)) * 0.1 * leap;
      const lean = Math.sin(phase + 1.4) * 0.17 * leap;
      body.position.y = SPOT.body[1] + bob - sit * 0.02;
      body.position.z = -sit * 0.03;
      body.rotation.set(lean - sit * 0.62, 0, Math.sin(phase) * 0.05 * trot);
      body.scale.set(1 - squash * 0.5, 1 + squash, 1 - squash * 0.5);
      head.rotation.set(-pose.headUp - lean * 0.8 + sit * 0.62 + Math.sin(phase * 2) * 0.03 * trot, pose.headTurn, pose.tilt, 'YXZ');
      ears.forEach((ear, index) => {
        const side = index === 0 ? 1 : -1;
        const flick = side > 0 ? pose.twitch : 0;
        ear.rotation.set(-pose.ears * 0.75, 0, -side * (0.16 + pose.ears * 0.32 - flick * 0.4));
      });
      eyes.visible = !pose.happy;
      joy.visible = pose.happy;
      eyes.scale.y = 1 - 0.92 * clamp(pose.blink);
      tail.rotation.set(-pose.tailUp + leap * 0.75 + sit * 0.75 + Math.sin(phase) * 0.12 * leap, pose.wag, pose.wag * 0.35);
      lamp.rotation.set(pose.swingX - lean + sit * 0.62, 0, pose.swingZ);
      legs.forEach((leg, index) => {
        const front = index < 2;
        const side = index % 2 === 0 ? 1 : -1;
        const paired = front ? Math.sin(phase + side * 0.16) : Math.sin(phase + 2.5 + side * 0.16);
        const swing = Math.sin(phase) * side * (front ? 1 : -1) * 0.62 * trot + paired * 0.98 * leap;
        const spot = front ? SPOT.front : SPOT.back;
        leg.rotation.x = swing - (front ? 0 : sit * 1.28);
        leg.position.set(side * (spot[0] + (front ? 0 : sit * 0.045)), spot[1] + bob * 0.75 + (front ? sit * 0.05 : -sit * 0.105), spot[2] + (front ? -sit * 0.045 : sit * 0.02));
        leg.scale.y = front ? 1 + sit * 0.24 : 1;
      });
    },
    lampAt(out) {
      lamp.updateWorldMatrix(true, false);
      return out.copy(flame.set(0, -0.143, 0)).applyMatrix4(lamp.matrixWorld);
    },
  };
}
