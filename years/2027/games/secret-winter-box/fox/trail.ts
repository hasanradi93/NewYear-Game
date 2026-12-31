import { Vector3 } from 'three';

/** A smooth way through the garden, measured in tiles from its beginning. */
export interface Trail {
  readonly length: number;
  /** Place and direction (radians, 0 looks at the player) after this many tiles. */
  at(distance: number, out: Vector3): number;
  /** The garden was turned: turn every point of the way. */
  move(turn: (place: Vector3) => void): void;
}

const SAMPLES = 7;

/** From the middle of the first tile over the edges of the tiles in between to the middle of the last one. */
export function createTrail(middles: readonly Vector3[]): Trail {
  const points: Vector3[] = [middles[0]!.clone()];
  const edges = middles.slice(1).map((middle, index) => middle.clone().add(middles[index]!).multiplyScalar(0.5));
  middles.slice(1, -1).forEach((middle, index) => {
    const [from, to] = [edges[index]!, edges[index + 1]!];
    // A straight tile is a line; a corner is a quarter circle around the corner of the tile.
    const pivot = from.clone().add(to).sub(middle);
    const bend = pivot.distanceTo(middle) > 0.1;
    for (let i = 0; i <= SAMPLES; i += 1) {
      const t = i / SAMPLES;
      const point = from.clone().lerp(to, t);
      if (bend) point.sub(pivot).setLength(0.5).add(pivot);
      points.push(point);
    }
  });
  if (middles.length > 1) points.push(edges[edges.length - 1]!.clone(), middles[middles.length - 1]!.clone());

  const marks = [0];
  for (let i = 1; i < points.length; i += 1) marks.push(marks[i - 1]! + points[i]!.distanceTo(points[i - 1]!));
  const length = marks[marks.length - 1]!;

  return {
    length,
    move: (turn) => points.forEach(turn),
    at(distance, out) {
      const wanted = Math.min(length, Math.max(0, distance));
      let i = 1;
      while (i < marks.length - 1 && marks[i]! < wanted) i += 1;
      const [a, b] = [points[i - 1]!, points[Math.min(i, points.length - 1)]!];
      const part = (wanted - marks[i - 1]!) / Math.max(1e-5, marks[i]! - marks[i - 1]!);
      out.copy(a).lerp(b, part);
      return Math.atan2(b.x - a.x, b.z - a.z);
    },
  };
}
