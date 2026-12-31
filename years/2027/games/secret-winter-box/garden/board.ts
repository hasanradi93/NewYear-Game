import { DynamicDrawUsage, Euler, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry, type ShaderMaterial } from 'three';
import type { Layout } from '../puzzle/layout';
import type { TileLight } from './light-flow';
import type { Parts } from '../drawing/models';
import { isPath, type CellKind } from '../puzzle/puzzle';
import type { TileMotion } from './tile-motion';
import { toyMaterial } from '../drawing/toy-material';
import type { World } from '../drawing/world';

/** Evening in the garden: blue and dim, so every lantern makes a difference. */
const DUSK = [0.37, 0.44, 0.58] as const;
/** The most tiles of one kind on one board. */
const MOST = 16;
/** Friends of the garden always face the player, however the garden is turned. */
const KINDS: readonly CellKind[] = ['end', 'straight', 'curve', 'tee', 'cross', 'pine', 'grove', 'bush', 'pond', 'snowman', 'cabin'];

interface Kind {
  readonly mesh: InstancedMesh<BufferGeometry, ShaderMaterial>;
  readonly look: InstancedBufferAttribute;
  readonly mood: InstancedBufferAttribute;
  count: number;
}

/** Draws every tile of the garden: one draw call per kind of tile. */
export interface Board {
  readonly root: Group;
  draw(tiles: readonly TileMotion[], lights: readonly TileLight[], layout: Layout): void;
}

export function createBoard(world: World, parts: Parts): Board {
  const root = new Group();
  const paths = toyMaterial(world, { way: true, inside: true, dusk: DUSK });
  const garden = toyMaterial(world, { inside: true, dusk: DUSK });
  const kinds = new Map<CellKind, Kind>();
  for (const kind of KINDS) {
    const geometry = parts[kind].clone();
    const look = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
    const mood = new InstancedBufferAttribute(new Float32Array(MOST * 2), 2);
    look.setUsage(DynamicDrawUsage);
    mood.setUsage(DynamicDrawUsage);
    geometry.setAttribute('aLook', look);
    geometry.setAttribute('aMood', mood);
    const mesh = new InstancedMesh(geometry, isPath(kind) ? paths : garden, MOST);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    root.add(mesh);
    kinds.set(kind, { mesh, look, mood, count: 0 });
  }

  const place = new Vector3();
  const size = new Vector3();
  const turn = new Quaternion();
  const angles = new Euler(0, 0, 0, 'XYZ');
  const matrix = new Matrix4();

  return {
    root,
    draw(tiles, lights, layout) {
      for (const kind of kinds.values()) kind.count = 0;
      tiles.forEach((tile, index) => {
        const { cell, rise } = tile;
        const kind = kinds.get(cell.kind)!;
        const light = lights[index]!;
        if (rise <= 0.001) return;
        const path = isPath(cell.kind);
        const down = 1 - rise;
        const small = 0.55 + 0.45 * rise;
        place.set(layout.x(cell), tile.height - down * 0.62, layout.z(cell));
        angles.set(-down * 1.25, path ? -tile.angle - (layout.quarter * Math.PI) / 2 : -Math.sin(tile.angle * 4) * 0.02, 0);
        size.setScalar(small * (1 - Math.min(0.07, tile.height * 0.4)));
        matrix.compose(place, turn.setFromEuler(angles), size);
        const at = kind.count;
        kind.count += 1;
        kind.mesh.setMatrixAt(at, matrix);
        kind.look.setXYZW(at, light.walked, path ? light.entry : 4, light.power, light.awake);
        kind.mood.setXY(at, tile.squash, tile.highlight + light.flash);
      });
      for (const { mesh, look, mood, count } of kinds.values()) {
        mesh.count = count;
        mesh.visible = count > 0;
        mesh.instanceMatrix.needsUpdate = true;
        look.needsUpdate = true;
        mood.needsUpdate = true;
      }
    },
  };
}
