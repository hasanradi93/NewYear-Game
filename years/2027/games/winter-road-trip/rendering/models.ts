import { loadModels } from '@shared/game-engine/models';
import { BufferAttribute, BufferGeometry, Vector3, type Mesh, type Object3D } from 'three';
import { createTurns } from './warm-up';
import carUrl from '../assets/road_car.glb?url';
import folkUrl from '../assets/road_folk.glb?url';
import homeUrl from '../assets/road_home.glb?url';
import villageUrl from '../assets/road_village.glb?url';
import woodsUrl from '../assets/road_woods.glb?url';

export type ShapeName =
  | 'body' | 'wheel' | 'gift' | 'hat' | 'dog' | 'ear' | 'scarf'
  | 'pine_a' | 'pine_b' | 'pine_c' | 'party_tree' | 'lantern' | 'lamp' | 'fence'
  | 'cottage' | 'tall_house' | 'wide_house' | 'clock_tower' | 'gate' | 'garland'
  | 'snowman' | 'snowman_head' | 'penguin' | 'wing' | 'person' | 'surprise' | 'heap' | 'ramp' | 'star'
  | 'home' | 'door' | 'letter_box';

export type Shapes = Record<ShapeName, BufferGeometry>;

/** What the exporter leaves in the deepest corners. See tools/modeling/kit/export.py. */
const SHADE = [0.34, 0.38, 0.66] as const;
/** The strength of the two marker colours (#d000d0 and #00d0d0) in linear light. */
const MARK = 0.6308;
const SIDEWAYS: readonly string[] = ['garland', 'gate'];

interface Piece {
  mesh: Mesh<BufferGeometry>;
  count: number;
}

/**
 * Join the painted and the glowing half of a model, so one draw call shows both.
 * `aTrait` tells the shader what a point is: glowing, first colour, second colour, order of waking up.
 */
function join(root: Object3D, name: string): BufferGeometry {
  const pieces: Piece[] = [];
  root.updateMatrixWorld(true);
  root.traverse((node) => {
    const mesh = node as Mesh<BufferGeometry>;
    if (mesh.isMesh) pieces.push({ mesh, count: mesh.geometry.getAttribute('position').count });
  });
  const total = pieces.reduce((sum, piece) => sum + piece.count, 0);
  const position = new Float32Array(total * 3);
  const normal = new Int8Array(total * 4);
  const colour = new Uint8Array(total * 4);
  const trait = new Uint8Array(total * 4);
  const index: number[] = [];
  const at = new Vector3();
  let start = 0;
  for (const { mesh, count } of pieces) {
    const source = mesh.geometry;
    const [points, normals, colours] = [source.getAttribute('position'), source.getAttribute('normal'), source.getAttribute('color')];
    const glows = (mesh.material as { name?: string }).name === 'glow';
    for (let i = 0; i < count; i += 1) {
      const to = start + i;
      at.fromBufferAttribute(points as BufferAttribute, i).applyMatrix4(mesh.matrixWorld).toArray(position, to * 3);
      normal.set([normals.getX(i) * 127, normals.getY(i) * 127, normals.getZ(i) * 127, 0], to * 4);
      const paint = [colours.getX(i), colours.getY(i), colours.getZ(i)] as [number, number, number];
      const first = paint[1] < 0.004 && paint[0] > 0.1 && paint[2] > 0.1;
      const second = paint[0] < 0.004 && paint[1] > 0.1 && paint[2] > 0.1;
      if (first || second) {
        const channel = first ? 0 : 1;
        const light = (paint[channel] / MARK - SHADE[channel]) / (1 - SHADE[channel]);
        for (let c = 0; c < 3; c += 1) paint[c] = Math.min(1, SHADE[c]! + (1 - SHADE[c]!) * light);
      }
      colour.set([paint[0] * 255, paint[1] * 255, paint[2] * 255, 255], to * 4);
      trait.set([glows ? 255 : 0, first ? 255 : 0, second ? 255 : 0, 0], to * 4);
    }
    const order = source.getIndex();
    for (let i = 0; i < (order?.count ?? 0); i += 1) index.push(start + (order?.getX(i) ?? 0));
    start += count;
    source.dispose();
  }
  setOrder(position, trait, SIDEWAYS.includes(name) ? 0 : 1);
  if (name === 'gate') gild(position, trait, colour);
  const joined = new BufferGeometry();
  joined.setAttribute('position', new BufferAttribute(position, 3));
  joined.setAttribute('normal', new BufferAttribute(normal, 4, true));
  joined.setAttribute('color', new BufferAttribute(colour, 4, true));
  joined.setAttribute('aTrait', new BufferAttribute(trait, 4, true));
  joined.setIndex(index);
  joined.computeBoundingBox();
  return joined;
}

/** Lamps wake up one after another: from the ground to the roof, or along a garland. */
function setOrder(position: Float32Array, trait: Uint8Array, axis: 0 | 1): void {
  let low = Infinity;
  let high = -Infinity;
  for (let i = 0; i < trait.length / 4; i += 1) {
    if (!trait[i * 4]) continue;
    low = Math.min(low, position[i * 3 + axis]!);
    high = Math.max(high, position[i * 3 + axis]!);
  }
  for (let i = 0; i < trait.length / 4; i += 1) {
    trait[i * 4 + 3] = Math.max(0, Math.min(255, ((position[i * 3 + axis]! - low) / Math.max(0.01, high - low)) * 255));
  }
}

/** The big year above the gate: deep gold at its feet, light gold on top. */
function gild(position: Float32Array, trait: Uint8Array, colour: Uint8Array): void {
  for (let i = 0; i < trait.length / 4; i += 1) {
    const rise = (position[i * 3 + 1]! - 6.9) / 1.9;
    if (trait[i * 4] && rise > -0.05) colour[i * 4 + 1] = Math.min(255, colour[i * 4 + 1]! * (0.62 + 0.72 * Math.min(1, rise)));
  }
}

let cached: Promise<Shapes> | null = null;

/** Loaded once per visit. Calling it early makes the game start faster. */
export function loadShapes(): Promise<Shapes> {
  cached ??= loadModels({ car: carUrl, folk: folkUrl, home: homeUrl, village: villageUrl, woods: woodsUrl })
    .then(async (models) => {
      const shapes: Partial<Shapes> = {};
      const breathe = createTurns();
      for (const { scene } of Object.values(models)) {
        for (const part of [...scene.children]) {
          await breathe();
          shapes[part.name as ShapeName] = join(part, part.name);
        }
      }
      return shapes as Shapes;
    })
    .catch((error: unknown) => {
      cached = null;
      throw error;
    });
  return cached;
}
