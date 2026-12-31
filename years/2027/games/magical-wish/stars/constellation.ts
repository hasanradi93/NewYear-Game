import { glowSprite } from '@shared/animations/sprites';
import { clamp } from '@shared/utilities/math';
import { LightDrawing } from '../drawing/light-drawing';
import { along, type Point } from '../drawing/lines';
import type { Picture } from '../drawing/pictures';
import { poseOf, type Pose } from './living';
import { SkyStar } from './sky-star';
import { stamp, starSprite, WHITE } from './star-sprites';

const LAMP = '255, 188, 92';

/** One picture in the sky: its stars, the line of light between them, and its life when it is finished. */
export class Constellation {
  readonly stars: readonly SkyStar[];
  /** Number of stars the player has reached. */
  found = 0;
  /** 0 is invisible, 1 is there. */
  shown = 0;
  /** 0 is a drawing, 1 is alive. */
  life = 0;
  /** How close the finger is to the next star, 0 to 1. */
  near = 0;
  aliveFor = 0;
  /** Pixels per picture unit. */
  unit = 1;
  private readonly drawing: LightDrawing;
  private readonly pose: Pose = { x: 0, y: 0, turn: 0, scale: 1, flap: 1, lamp: 0 };
  private finished = false;

  constructor(readonly picture: Picture) {
    this.drawing = new LightDrawing(picture);
    this.stars = picture.outline.stars.map(({ x, y }, index) => new SkyStar(x, y, index * 1.7));
  }

  get complete(): boolean {
    return this.found >= this.stars.length;
  }

  resize(size: number, scale: number): void {
    this.unit = size / 100;
    this.drawing.resize(this.unit, scale);
  }

  /** Do the slow work now, in a calm moment, so that nothing stutters under the finger. */
  prepare(): void {
    this.drawing.prepare();
    starSprite(this.picture.light[1]);
  }

  /** The next star has been reached. */
  reach(): void {
    this.pulse(this.found, 1);
    this.found += 1;
    this.near = 0;
  }

  pulse(index: number, power: number): void {
    this.stars[index]?.pulse(power);
  }

  /** Close the shape, draw the fine lines and wake the picture up. */
  finish(): void {
    this.finished = true;
  }

  /** A point on the way from the last star to the next one, for the little comet that shows the way. */
  way(t: number): Point | null {
    const line = this.picture.outline.lines[this.found - 1];
    return line ? along(line, t) : null;
  }

  update(dt: number): void {
    for (const star of this.stars) star.update(dt);
    const { reach, total } = this.drawing;
    const goal = this.finished ? total : (reach[this.found - 2] ?? 0);
    if (this.drawing.progress < goal) {
      const outline = reach[reach.length - 1] ?? 0;
      const left = (this.drawing.progress < outline ? Math.min(goal, outline) : goal) - this.drawing.progress;
      this.drawing.paint(Math.min(goal, this.drawing.progress + Math.max(220, left * 7) * dt + (this.finished ? 4 : 0)));
    }
    if (!this.finished) return;
    this.life = Math.min(1, this.life + dt * 0.9);
    this.aliveFor += dt;
  }

  /** Draw with (0, 0) in the middle of the picture. */
  draw(ctx: CanvasRenderingContext2D): void {
    if (this.shown <= 0) return;
    const { picture, unit, drawing, shown } = this;
    const pose = poseOf(picture.name, this.aliveFor, this.life, this.pose);
    ctx.save();
    ctx.translate(pose.x * unit, pose.y * unit);
    ctx.rotate(pose.turn);
    ctx.scale(pose.scale, pose.scale);
    if (this.found > 1) {
      drawing.drawLayer(ctx, 0, shown, this.life * shown);
      this.drawLamps(ctx, pose.lamp * shown);
      if (picture.wing) this.drawWing(ctx, pose.flap, shown);
    }
    this.drawTip(ctx);
    ctx.globalCompositeOperation = 'lighter';
    this.drawStars(ctx, pose.flap);
    ctx.restore();
  }

  private drawLamps(ctx: CanvasRenderingContext2D, power: number): void {
    if (power <= 0) return;
    const { lamps, light, name } = this.picture;
    const sprite = glowSprite(name === 'heart' ? light[0] : LAMP);
    ctx.globalCompositeOperation = 'lighter';
    for (const [x, y, size] of lamps) stamp(ctx, sprite, x * this.unit, y * this.unit, size * this.unit, power * 0.62);
  }

  /** Flap around the line between the two stars where the wing begins. */
  private drawWing(ctx: CanvasRenderingContext2D, flap: number, ink: number): void {
    ctx.save();
    this.foldWing(ctx, flap);
    this.drawing.drawLayer(ctx, 1, ink, this.life * ink * 0.9);
    ctx.restore();
  }

  private foldWing(ctx: CanvasRenderingContext2D, flap: number): void {
    const [root, tip] = this.wingBase();
    const angle = Math.atan2(tip.y - root.y, tip.x - root.x);
    ctx.translate(root.x * this.unit, root.y * this.unit);
    ctx.rotate(angle);
    ctx.scale(1, flap);
    ctx.rotate(-angle);
    ctx.translate(-root.x * this.unit, -root.y * this.unit);
  }

  private wingBase(): [Point, Point] {
    const star = this.picture.wing?.star ?? 0;
    return [this.stars[star - 1] ?? { x: 0, y: 0 }, this.stars[star + 1] ?? { x: 1, y: 0 }];
  }

  /** The bright end of a line that is still growing. */
  private drawTip(ctx: CanvasRenderingContext2D): void {
    const { drawing } = this;
    const goal = this.finished ? drawing.total : (drawing.reach[this.found - 2] ?? 0);
    const tip = drawing.progress < goal ? drawing.tip() : null;
    if (!tip) return;
    ctx.globalCompositeOperation = 'lighter';
    stamp(ctx, glowSprite(WHITE), tip.x * this.unit, tip.y * this.unit, 30, 0.9 * this.shown);
  }

  /** The stars light up one after another when the picture appears. */
  private drawStars(ctx: CanvasRenderingContext2D, flap: number): void {
    const { stars, unit, shown, picture } = this;
    const grow = clamp(unit / 1.5, 0.8, 1.7);
    const late = 0.12;
    for (const [index, star] of stars.entries()) {
      const { x, y } = index === picture.wing?.star && flap !== 1 ? this.foldPoint(star, flap) : star;
      const state = index < this.found ? 'found' : index === this.found && !this.finished ? 'next' : 'asleep';
      const alpha = clamp(shown * (1 + stars.length * late) - index * late);
      star.draw(ctx, x * unit, y * unit, state, picture.light[1], grow, alpha, this.near);
    }
  }

  /** Where the star at the end of the wing is while the wing beats. */
  private foldPoint(star: Point, flap: number): Point {
    const [root, tip] = this.wingBase();
    const length = Math.hypot(tip.x - root.x, tip.y - root.y);
    const nx = -(tip.y - root.y) / length;
    const ny = (tip.x - root.x) / length;
    const away = (star.x - root.x) * nx + (star.y - root.y) * ny;
    return { x: star.x + nx * away * (flap - 1), y: star.y + ny * away * (flap - 1) };
  }

  /** Free the hidden canvases while the picture is out of sight. */
  release(): void {
    this.drawing.release();
  }
}
