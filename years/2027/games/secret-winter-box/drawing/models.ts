import { loadModels } from '@shared/game-engine/models';
import { BufferAttribute, BufferGeometry, Vector3, type Mesh, type Object3D } from 'three';
import caseUrl from '../assets/box_case.glb?url';
import foxUrl from '../assets/box_fox.glb?url';
import giftUrl from '../assets/box_gift.glb?url';
import tilesUrl from '../assets/box_tiles.glb?url';
import { PORTS, SIDES, isPath, type CellKind, type PathKind } from '../puzzle/puzzle';

export type FoxPart = 'body' | 'head' | 'ear' | 'leg' | 'tail' | 'eyes' | 'joy' | 'lamp';
export type PartName = CellKind | FoxPart | 'box' | 'lid' | 'emblem' | 'gift' | 'cover' | 'bow' | 'year' | 'firefly' | 'wing';
export type Parts = Record<PartName, BufferGeometry>;

/** Copy a part out of its compressed form, so every geometry uses plain tile units. */
function unpack(root: Object3D): BufferGeometry {
  const meshes: Mesh<BufferGeometry>[] = [];
  root.updateMatrixWorld(true);
  root.traverse((node) => {
    if ((node as Mesh).isMesh) meshes.push(node as Mesh<BufferGeometry>);
  });
  const mesh = meshes[0];
  if (!mesh) throw new Error(`Empty model part: ${root.name}`);
  const source = mesh.geometry;
  const points = source.getAttribute('position');
  const position = new Float32Array(points.count * 3);
  const at = new Vector3();
  for (let i = 0; i < points.count; i += 1) at.fromBufferAttribute(points as BufferAttribute, i).applyMatrix4(mesh.matrixWorld).toArray(position, i * 3);
  const part = new BufferGeometry();
  part.setAttribute('position', new BufferAttribute(position, 3));
  part.setAttribute('normal', source.getAttribute('normal'));
  part.setAttribute('color', source.getAttribute('color'));
  part.setIndex(source.getIndex());
  return part;
}

/**
 * For every point of a path tile: which side it belongs to and how far it is from the middle.
 * The shader uses it to let the light walk along the stones.
 */
function addWay(part: BufferGeometry, kind: PathKind): void {
  const points = part.getAttribute('position');
  const way = new Float32Array(points.count * 2);
  const open = SIDES.filter((side) => PORTS[kind] & (1 << side));
  for (let i = 0; i < points.count; i += 1) {
    const [x, z] = [points.getX(i), points.getZ(i)];
    if (kind === 'curve') {
      // The path is a quarter circle around the corner between side 0 and side 1.
      const along = Math.atan2(z + 0.5, 0.5 - x) / (Math.PI / 2);
      way.set([along < 0.5 ? 0 : 1, Math.min(0.5, Math.abs(0.5 - along))], i * 2);
      continue;
    }
    const reach = [-z, x, z, -x];
    const side = open.reduce((best, entry) => (reach[entry]! > reach[best]! ? entry : best), open[0]!);
    way.set([side, Math.min(0.5, Math.max(0, reach[side]!))], i * 2);
  }
  part.setAttribute('aWay', new BufferAttribute(way, 2));
}

let cached: Promise<Parts> | null = null;

/** Loaded once per visit. The ticket calls it early, so the box is usually ready before Play is pressed. */
export function loadParts(): Promise<Parts> {
  cached ??= loadModels({ tiles: tilesUrl, case: caseUrl, fox: foxUrl, gift: giftUrl })
    .then((models) => {
      const parts: Partial<Parts> = {};
      for (const { scene } of Object.values(models)) {
        for (const node of [...scene.children]) {
          const name = node.name as PartName;
          const part = unpack(node);
          if (name in PORTS && isPath(name as CellKind)) addWay(part, name as PathKind);
          parts[name] = part;
        }
      }
      return parts as Parts;
    })
    .catch((error: unknown) => {
      cached = null;
      throw error;
    });
  return cached;
}
