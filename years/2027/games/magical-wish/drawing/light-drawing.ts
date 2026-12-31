import { paintCloud, paintLine } from './brush';
import { boxOf, pointCount, shapeOf, type Line, type Point } from './lines';
import type { Sketch } from './pictures';

interface Stroke {
  readonly line: Line;
  readonly layer: 0 | 1;
  readonly width: number;
  readonly strength: number;
  /** Position of the first point when all strokes are counted together. */
  readonly start: number;
}

interface Layer {
  readonly ink: HTMLCanvasElement;
  readonly cloud: HTMLCanvasElement;
}

/** The picture with a border, in picture units, so that the glow is never cut off. */
const HALF = 142;

/**
 * The glowing drawing of one picture. Light is painted once onto hidden canvases and only
 * the new part is added in each frame, so a long line costs nothing after it is drawn.
 * Layer 0 is the picture. Layer 1 is a part that can move alone, the wing of the bird.
 */
export class LightDrawing {
  /** Point number where the line to each star is finished. */
  readonly reach: readonly number[];
  readonly total: number;
  private readonly strokes: Stroke[] = [];
  private layers: Layer[] = [];
  private painted = 0;
  private unit = 1;
  private scale = 1;

  constructor(private readonly picture: Sketch, private readonly thickness = 1) {
    let start = 0;
    const add = (line: Line, layer: 0 | 1, width: number, strength: number): number => {
      this.strokes.push({ line, layer, width, strength, start });
      start += pointCount(line);
      return start;
    };
    const { outline, details, wing } = picture;
    this.reach = outline.lines.map((line, index) => add(line, wing?.lines.includes(index) ? 1 : 0, 3.2, 1));
    details.forEach((line) => add(line, 0, 2.3, 0.75));
    wing?.feathers.forEach((line) => add(line, 1, 2.3, 0.7));
    this.total = start;
  }

  /** `unit` is screen pixels per picture unit, `scale` canvas pixels per screen pixel. */
  resize(unit: number, scale: number): void {
    const until = this.painted;
    this.unit = unit;
    this.scale = scale;
    this.release();
    if (until > 0) this.paint(until);
  }

  /** Make the hidden canvases. This takes a few milliseconds, so do it before anybody is drawing. */
  prepare(): void {
    if (this.layers.length === 0) this.createLayers();
  }

  /** Paint more of the drawing, up to this point number. */
  paint(until: number): void {
    this.prepare();
    const { light } = this.picture;
    for (const [index, stroke] of this.strokes.entries()) {
      const from = this.painted - stroke.start;
      const to = until - stroke.start;
      if (to <= 0) break;
      if (from >= pointCount(stroke.line)) continue;
      const ctx = this.layers[stroke.layer]?.ink.getContext('2d');
      const width = stroke.width * Math.max(0.8, Math.min(1.7, this.unit / 1.5)) * this.thickness;
      if (ctx) paintLine(ctx, stroke.line, this.unit, Math.max(0, Math.ceil(from)), Math.ceil(to), { from: light[0], to: light[1], width, strength: stroke.strength }, index + 1);
    }
    this.painted = Math.max(this.painted, until);
  }

  /** Where the light is right now, in picture units. */
  tip(): Point | null {
    const stroke = this.strokes.find((entry) => this.painted <= entry.start + pointCount(entry.line));
    if (!stroke) return null;
    const index = Math.min(pointCount(stroke.line) - 1, Math.max(0, Math.floor(this.painted - stroke.start))) * 2;
    return { x: stroke.line[index] ?? 0, y: stroke.line[index + 1] ?? 0 };
  }

  get progress(): number {
    return this.painted;
  }

  drawLayer(ctx: CanvasRenderingContext2D, index: 0 | 1, ink: number, cloud: number): void {
    const layer = this.layers[index];
    if (!layer) return;
    const size = HALF * 2 * this.unit;
    ctx.globalCompositeOperation = 'source-over';
    if (cloud > 0.004) {
      ctx.globalAlpha = cloud;
      ctx.drawImage(layer.cloud, -size / 2, -size / 2, size, size);
    }
    ctx.globalAlpha = ink;
    ctx.drawImage(layer.ink, -size / 2, -size / 2, size, size);
  }

  /** Give the memory back. The drawing can be painted again later. */
  release(): void {
    for (const { ink, cloud } of this.layers) {
      ink.width = 0;
      cloud.width = 0;
    }
    this.layers = [];
    this.painted = 0;
  }

  private createLayers(): void {
    const { outline, details, inside, fill = 1, hollow, wing } = this.picture;
    const hole = hollow && details[0] ? shapeOf([details[0]], this.unit) : null;
    const still = outline.lines.filter((_, index) => !wing?.lines.includes(index));
    const moving = outline.lines.filter((_, index) => wing?.lines.includes(index));
    this.layers = [still, moving].filter((lines) => lines.length > 0).map((lines) => {
      const ink = this.canvas(this.scale);
      const cloud = this.canvas(this.scale * 0.5);
      const ctx = cloud.getContext('2d');
      if (ctx) paintCloud(ctx, { shape: shapeOf(lines, this.unit), hole, box: boxOf(lines, this.unit), colours: inside, strength: fill });
      return { ink, cloud };
    });
  }

  private canvas(scale: number): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(HALF * 2 * this.unit * scale);
    canvas.height = canvas.width;
    const ctx = canvas.getContext('2d');
    ctx?.scale(scale, scale);
    ctx?.translate(HALF * this.unit, HALF * this.unit);
    return canvas;
  }
}
