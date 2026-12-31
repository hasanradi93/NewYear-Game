import { easeInOut } from '@shared/animations/easing';
import { clamp, damp, wrapAngle } from '@shared/utilities/math';
import { Group, Mesh, Vector3 } from 'three';
import type { Parts } from '../drawing/models';
import type { Sprites, Tint } from '../drawing/sprites';
import type { TileMotion } from '../garden/tile-motion';
import { toyMaterial } from '../drawing/toy-material';
import type { World } from '../drawing/world';

const SHINE: Tint = [1, 0.94, 0.5];
/** Seconds to show the turn once, and to rest before the next time. */
const [SHOW, REST] = [0.95, 0.75];
const RADIUS = 0.5;

/** A friendly light that lives in the lantern of the fox. It flies to a tile and shows which way to turn it. */
export interface Firefly {
  readonly root: Group;
  readonly busy: boolean;
  /** Fly from here to the tile and stay until `leave`. */
  visit(from: Vector3, tile: TileMotion, x: number, z: number): void;
  leave(home: Vector3): void;
  /** The garden was turned: keep everything on its tile. */
  move(turn: (place: Vector3) => void): void;
  update(dt: number, time: number, sprites: Sprites): void;
}

export function createFirefly(world: World, parts: Parts): Firefly {
  const root = new Group();
  const paint = toyMaterial(world);
  root.add(new Mesh(parts.firefly, paint));
  const wings = [1, -1].map((side) => {
    const wing = new Mesh(parts.wing, paint);
    wing.scale.x = side;
    wing.position.set(side * 0.012, 0.042, 0.01);
    root.add(wing);
    return wing;
  });
  root.scale.setScalar(1.7);
  root.visible = false;
  const [from, home, spot, last] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  let tile: TileMotion | null = null;
  let time = 0;
  let mode: 'home' | 'coming' | 'showing' | 'leaving' = 'home';

  const stop = (): void => {
    tile?.lean(0);
    tile?.glow(0);
    tile = null;
  };

  /** One quarter turn around the tile; the tile leans along with it. */
  const show = (sprites: Sprites): void => {
    const t = time % (SHOW + REST);
    const part = easeInOut(clamp(t / SHOW));
    const back = clamp((t - SHOW) / (REST * 0.6));
    const a = -Math.PI * 0.75 + (part - easeInOut(back)) * (Math.PI / 2);
    root.position.set(spot.x + Math.cos(a) * RADIUS, 0.34 + Math.sin(part * Math.PI) * 0.1, spot.z + Math.sin(a) * RADIUS);
    tile?.lean((part - easeInOut(back)) * 0.34);
    tile?.glow(0.35 + part * 0.4);
    for (let i = 0; i < 9; i += 1) {
      const dot = i / 8;
      const shown = clamp((part - dot) * 6 + 1) * (1 - back);
      const b = -Math.PI * 0.75 + dot * (Math.PI / 2);
      sprites.add('glow', spot.x + Math.cos(b) * RADIUS, 0.2, spot.z + Math.sin(b) * RADIUS, 0.09 + dot * 0.09, SHINE, shown * (0.35 + dot * 0.65));
    }
  };

  return {
    root,
    get busy() {
      return mode !== 'home';
    },
    visit(start, target, x, z) {
      stop();
      tile = target;
      from.copy(mode === 'home' ? start : root.position);
      spot.set(x, 0.34, z);
      time = 0;
      mode = 'coming';
      root.visible = true;
    },
    leave(to) {
      if (mode === 'home' || mode === 'leaving') return;
      stop();
      from.copy(root.position);
      home.copy(to);
      time = 0;
      mode = 'leaving';
    },
    move(turn) {
      for (const place of [from, home, spot, root.position]) turn(place);
    },
    update(dt, now, sprites) {
      if (mode === 'home') return;
      time += dt;
      last.copy(root.position);
      if (mode === 'showing') show(sprites);
      else {
        const t = clamp(time / 1.25);
        const [a, b] = mode === 'coming' ? [from, spot] : [from, home];
        root.position.lerpVectors(a, b, easeInOut(t));
        const loop = Math.sin(t * Math.PI);
        root.position.x += Math.sin(t * 9) * 0.32 * loop;
        root.position.y += loop * 0.75;
        root.position.z += Math.cos(t * 9) * 0.24 * loop;
        if (t >= 1) {
          time = 0;
          mode = mode === 'coming' ? 'showing' : 'home';
          root.visible = mode === 'showing';
        }
      }
      const [dx, dz] = [root.position.x - last.x, root.position.z - last.z];
      if (Math.hypot(dx, dz) > 0.002) root.rotation.y += wrapAngle(Math.atan2(dx, dz) - root.rotation.y) * Math.min(1, dt * 9);
      root.position.y += Math.sin(now * 5.2) * 0.012;
      root.rotation.z = damp(root.rotation.z, Math.sin(now * 3) * 0.15, 5, dt);
      wings.forEach((wing, index) => {
        wing.rotation.z = (index ? -1 : 1) * (0.35 + Math.sin(now * 62) * 0.75);
      });
      const pulse = 0.8 + 0.2 * Math.sin(now * 7);
      sprites.add('glow', root.position.x, root.position.y, root.position.z, 0.85, SHINE, 0.55 * pulse);
      sprites.add('glow', root.position.x, root.position.y, root.position.z, 0.26, SHINE, 0.9);
    },
  };
}
