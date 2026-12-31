import { DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry, type Color, type Material } from 'three';

/** One thing standing beside or on the road. */
export interface Thing {
  x: number;
  y: number;
  d: number;
  /** Radians around the upright axis. */
  turn?: number;
  scale?: number;
  /** Stretch upwards only. */
  tall?: number;
  wall?: Color;
  roof?: Color;
  /** 0 sleeping, 1 all lamps on. */
  awake?: number;
}

const UP = new Vector3(0, 1, 0);

/**
 * Many copies of one model along the whole road, drawn with one call.
 * Only the copies near the car are sent to the graphics card: a window slides over the sorted list.
 */
export class Herd {
  readonly mesh: InstancedMesh;
  readonly things: readonly Thing[];
  private readonly matrices: Float32Array;
  private readonly looks: Float32Array;
  private readonly walls: Float32Array;
  private readonly roofs: Float32Array;
  private readonly look: InstancedBufferAttribute;
  private readonly wall: InstancedBufferAttribute;
  private readonly roof: InstancedBufferAttribute;
  private from = 0;
  private to = 0;
  private dirty = true;

  constructor(shape: BufferGeometry, material: Material, things: Thing[], reach: number) {
    this.things = things.sort((a, b) => a.d - b.d);
    const count = things.length;
    this.matrices = new Float32Array(count * 16);
    this.looks = new Float32Array(count * 4);
    this.walls = new Float32Array(count * 3).fill(1);
    this.roofs = new Float32Array(count * 3).fill(1);
    const capacity = Math.max(1, widest(this.things, reach));
    const geometry = shape.clone();
    this.look = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(DynamicDrawUsage) as InstancedBufferAttribute;
    this.wall = new InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
    this.roof = new InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
    geometry.setAttribute('aLook', this.look);
    geometry.setAttribute('aWall', this.wall);
    geometry.setAttribute('aRoof', this.roof);
    this.mesh = new InstancedMesh(geometry, material, capacity);
    // One copy is enough until the first update.
    this.mesh.count = 1;
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    things.forEach((thing, index) => {
      this.place(index, thing);
      this.looks[index * 4] = thing.awake ?? 0;
      this.looks[index * 4 + 2] = thing.d * 0.14;
      thing.wall?.toArray(this.walls, index * 3);
      thing.roof?.toArray(this.roofs, index * 3);
    });
  }

  /** The visible part of the list. */
  get window(): readonly [number, number] {
    return [this.from, this.to];
  }

  /** Move or resize one copy. */
  place(index: number, thing: Thing): void {
    const scale = thing.scale ?? 1;
    MATRIX.compose(SPOT.set(thing.x, thing.y, -thing.d), TURN.setFromAxisAngle(UP, thing.turn ?? 0), SIZE.set(scale, scale * (thing.tall ?? 1), scale));
    MATRIX.toArray(this.matrices, index * 16);
    this.dirty = true;
  }

  /** Give one copy a free position and turn. */
  setMatrix(index: number, matrix: Matrix4): void {
    matrix.toArray(this.matrices, index * 16);
    this.dirty = true;
  }

  /** `awake` switches its lamps on, `pop` stretches it upwards for a moment. */
  setLook(index: number, awake: number, pop: number): void {
    this.looks[index * 4] = awake;
    this.looks[index * 4 + 1] = pop;
    this.dirty = true;
  }

  /** Show everything between two distances. */
  update(near: number, far: number): void {
    let { from, to } = this;
    while (from > 0 && this.things[from - 1]!.d > near) from -= 1;
    while (from < this.things.length && this.things[from]!.d <= near) from += 1;
    to = Math.max(from, to);
    while (to > from && this.things[to - 1]!.d >= far) to -= 1;
    while (to < this.things.length && this.things[to]!.d < far) to += 1;
    to = Math.min(to, from + this.look.count);
    if (!this.dirty && from === this.from && to === this.to) return;
    this.dirty = false;
    this.from = from;
    this.to = to;
    this.mesh.count = to - from;
    this.mesh.visible = to > from;
    this.mesh.instanceMatrix.array.set(this.matrices.subarray(from * 16, to * 16));
    this.look.array.set(this.looks.subarray(from * 4, to * 4));
    this.wall.array.set(this.walls.subarray(from * 3, to * 3));
    this.roof.array.set(this.roofs.subarray(from * 3, to * 3));
    for (const attribute of [this.mesh.instanceMatrix, this.look, this.wall, this.roof]) attribute.needsUpdate = true;
  }
}

const MATRIX = new Matrix4();
const SPOT = new Vector3();
const TURN = new Quaternion();
const SIZE = new Vector3();

/** The most things that can be visible at the same time. */
function widest(things: readonly Thing[], reach: number): number {
  let most = 0;
  let start = 0;
  things.forEach((thing, index) => {
    while (thing.d - things[start]!.d > reach) start += 1;
    most = Math.max(most, index - start + 1);
  });
  return most;
}
