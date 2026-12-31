import { damp } from '@shared/utilities/math';
import { Group, Mesh, type ShaderMaterial } from 'three';
import type { Shapes } from '../rendering/models';

/** What the dog feels of the drive. */
export interface Ride {
  /** 0 standing, 1 full speed. */
  pace: number;
  /** Direction of the car's nose. */
  yaw: number;
  /** How far the load leans, and how high the body bounces. */
  sway: number;
  lift: number;
  flying: boolean;
}

export interface Dog {
  readonly root: Group;
  update(dt: number, time: number, ride: Ride): void;
}

const SEAT = { x: -0.98, y: 1.5, z: -0.02 } as const;

/** The dog who loves the wind: head out of the window, ears in the air. */
export function createDog(shapes: Shapes, fur: ShaderMaterial, cloth: ShaderMaterial): Dog {
  const root = new Group();
  const part = (name: 'dog' | 'ear' | 'scarf', material: ShaderMaterial): Mesh => {
    const mesh = new Mesh(shapes[name], material);
    mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  };
  part('dog', fur);
  const ears = [-1, 1].map((side) => {
    const ear = part('ear', fur);
    ear.position.set(side * 0.2, 0.28, 0);
    ear.scale.x = side;
    return ear;
  });
  part('scarf', cloth).position.set(-0.1, -0.14, 0.2);
  root.position.set(SEAT.x, SEAT.y, SEAT.z);

  return {
    root,
    update(dt, time, { pace, yaw, sway, lift, flying }) {
      root.rotation.y = damp(root.rotation.y, 0.28 + Math.sin(time * 0.9) * 0.22 + yaw * 1.5, 6, dt);
      root.rotation.z = 0.2 + Math.sin(time * 1.7) * 0.05 + sway * 0.6;
      root.position.y = SEAT.y + Math.sin(time * 5.3) * 0.02 + lift * 0.4;
      ears.forEach((ear, index) => {
        const flap = Math.sin(time * (17 + index * 2.3) + index) * 0.2 * pace;
        ear.rotation.x = 0.35 + pace * 0.75 + flap - (flying ? 1.4 : 0);
        ear.rotation.z = (index ? -1 : 1) * (0.15 + 0.35 * pace + flap * 0.6);
      });
    },
  };
}
