/**
 * Hand-drawn lines written as text, in picture units (a picture reaches from -100 to 100).
 *
 *   "0,-40 12,-66 48,-82"   a smooth line through these points
 *   "*48,-82"               this point is a star
 *   "0,94/"                 a sharp corner instead of a smooth bend
 */
export type Line = Float32Array;

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Outline {
  readonly stars: readonly Point[];
  /** Line number i leads from star i to the next one. The last line closes the shape. */
  readonly lines: readonly Line[];
}

interface Knot extends Point {
  star: boolean;
  corner: boolean;
}

/** Distance between two points of a finished line, in picture units. */
const SPACING = 1.3;
const STEPS = 20;

function readKnots(text: string): Knot[] {
  return text.trim().split(/\s+/).map((token) => {
    const [x = 0, y = 0] = token.replace(/[*/]/g, '').split(',').map(Number);
    return { x, y, star: token.startsWith('*'), corner: token.endsWith('/') };
  });
}

/** Many points on the soft curve from one knot to the next (Catmull-Rom). */
function bend(before: Knot, from: Knot, to: Knot, after: Knot): number[] {
  const a = from.corner ? from : before;
  const d = to.corner ? to : after;
  const mix = (t: number, p: number, q: number, r: number, s: number): number =>
    0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t * t * t);
  const points: number[] = [];
  for (let step = 1; step <= STEPS; step += 1) {
    const t = step / STEPS;
    points.push(mix(t, a.x, from.x, to.x, d.x), mix(t, a.y, from.y, to.y, d.y));
  }
  return points;
}

/** Space the points of a line evenly, so the brush leaves the same light everywhere. */
function evenly(points: readonly number[]): Line {
  const result: number[] = [points[0] ?? 0, points[1] ?? 0];
  let next = SPACING;
  for (let i = 2; i < points.length; i += 2) {
    const ax = points[i - 2] ?? 0;
    const ay = points[i - 1] ?? 0;
    const dx = (points[i] ?? 0) - ax;
    const dy = (points[i + 1] ?? 0) - ay;
    const length = Math.hypot(dx, dy);
    for (; next <= length; next += SPACING) result.push(ax + (dx * next) / length, ay + (dy * next) / length);
    next -= length;
  }
  return new Float32Array(result);
}

export function readLine(text: string): Line {
  const knots = readKnots(text);
  const at = (i: number): Knot => knots[Math.min(knots.length - 1, Math.max(0, i))]!;
  const points = [at(0).x, at(0).y];
  for (let i = 0; i < knots.length - 1; i += 1) points.push(...bend(at(i - 1), at(i), at(i + 1), at(i + 2)));
  return evenly(points);
}

/** Read a closed shape and cut it into one line per star. The first point must be a star. */
export function readOutline(text: string): Outline {
  const knots = readKnots(text);
  const at = (i: number): Knot => knots[(i + knots.length) % knots.length]!;
  const lines: Line[] = [];
  let points = [at(0).x, at(0).y];
  for (let i = 0; i < knots.length; i += 1) {
    const end = at(i + 1);
    points.push(...bend(at(i - 1), at(i), end, at(i + 2)));
    if (!end.star) continue;
    lines.push(evenly(points));
    points = [end.x, end.y];
  }
  return { stars: knots.filter((knot) => knot.star), lines };
}

export const pointCount = (line: Line): number => line.length / 2;

/** The place on a line, from 0 (start) to 1 (end). */
export function along(line: Line, t: number): Point {
  const index = Math.round(Math.min(1, Math.max(0, t)) * (pointCount(line) - 1)) * 2;
  return { x: line[index] ?? 0, y: line[index + 1] ?? 0 };
}

/** One closed shape from several lines, for "is this point inside?". Every fifth point is exact enough and much faster. */
export function shapeOf(lines: readonly Line[], scale: number): Path2D {
  const path = new Path2D();
  for (const line of lines) {
    for (let i = 0; i < line.length; i += 10) path.lineTo((line[i] ?? 0) * scale, (line[i + 1] ?? 0) * scale);
  }
  path.closePath();
  return path;
}

/** The smallest box around some lines: left, top, width and height. */
export function boxOf(lines: readonly Line[], scale: number): [number, number, number, number] {
  const least = [Infinity, Infinity];
  const most = [-Infinity, -Infinity];
  for (const line of lines) {
    line.forEach((value, index) => {
      least[index % 2] = Math.min(least[index % 2]!, value * scale);
      most[index % 2] = Math.max(most[index % 2]!, value * scale);
    });
  }
  return [least[0]!, least[1]!, most[0]! - least[0]!, most[1]! - least[1]!];
}

/** The same line seen in a mirror. */
export const mirrored = (line: Line): Line => line.map((value, index) => (index % 2 === 0 ? -value : value));
