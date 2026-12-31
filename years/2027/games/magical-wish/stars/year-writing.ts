import { easeOut } from '@shared/animations/easing';
import { glowSprite } from '@shared/animations/sprites';
import { clamp } from '@shared/utilities/math';
import { LightDrawing } from '../drawing/light-drawing';
import type { Point } from '../drawing/lines';
import { PITCH, year2027 } from '../drawing/year';
import { SkyStar } from './sky-star';
import { GOLD, stamp } from './star-sprites';

/** Seconds a star needs from the bird to its place, and seconds to draw one number. */
const FALL = 0.7;
const DRAW = 0.75;
const THICKNESS = 1.45;

interface Flight extends Point {
  readonly start: number;
}

interface Digit {
  readonly drawing: LightDrawing;
  readonly stars: readonly SkyStar[];
  readonly x: number;
  flights: Flight[];
  /** Seconds since its first star left the bird, or -1. */
  age: number;
  /** 0 is lines only, 1 is filled with light. */
  fill: number;
}

/** The number 2027, written with every star that was found. (0, 0) is its middle. */
export class YearWriting {
  unit = 1;
  private readonly digits: Digit[] = year2027.map((sketch, index) => ({
    drawing: new LightDrawing(sketch, THICKNESS),
    stars: sketch.outline.stars.map(({ x, y }, star) => new SkyStar(x, y, star * 1.7 + index)),
    x: (index - 1.5) * PITCH,
    flights: [],
    age: -1,
    fill: 0,
  }));
  private clock = 0;

  resize(unit: number, scale: number): void {
    this.unit = unit;
    for (const { drawing } of this.digits) drawing.resize(unit, scale);
  }

  prepare(index: number): void {
    this.digits[index]?.drawing.prepare();
  }

  /** The bird passes at `from` (in units) and lets go of the stars for this number. */
  letGo(index: number, from: Point): void {
    const digit = this.digits[index];
    if (!digit || digit.age >= 0) return;
    digit.age = 0;
    digit.flights = digit.stars.map((_, star) => ({ ...from, start: star * 0.05 }));
  }

  release(): void {
    for (const { drawing } of this.digits) drawing.release();
  }

  /** Where number `index` stands, in units from the middle. */
  place(index: number): number {
    return this.digits[index]?.x ?? 0;
  }

  /** Every number shines at once. */
  shine(power: number): void {
    for (const { stars } of this.digits) for (const star of stars) star.pulse(power);
  }

  update(dt: number): void {
    this.clock += dt;
    for (const digit of this.digits) {
      if (digit.age < 0) continue;
      const before = digit.age;
      digit.age += dt;
      digit.stars.forEach((star, index) => {
        star.update(dt);
        const land = (digit.flights[index]?.start ?? 0) + FALL;
        if (before < land && digit.age >= land) star.pulse(1);
      });
      const written = clamp((digit.age - FALL * 0.8) / DRAW);
      if (digit.drawing.progress < digit.drawing.total) digit.drawing.paint(easeOut(written) * digit.drawing.total);
      digit.fill = clamp((digit.age - FALL - DRAW * 0.55) / 0.9);
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const { unit, clock } = this;
    this.digits.forEach(({ drawing, stars, flights, x, age, fill }, number) => {
      if (age < 0) return;
      ctx.save();
      ctx.translate(x * unit, Math.sin(clock * 1.3 + number * 0.9) * 2.2 * unit * fill);
      ctx.globalCompositeOperation = 'lighter';
      stamp(ctx, glowSprite(GOLD), 0, 0, 250 * unit, fill * (0.17 + 0.03 * Math.sin(clock * 2 + number)));
      drawing.drawLayer(ctx, 0, 1, fill * (0.94 + 0.06 * Math.sin(clock * 2.4 + number * 1.3)));
      ctx.globalCompositeOperation = 'lighter';
      const grow = clamp(unit / 1.1, 0.72, 1.6);
      stars.forEach((star, index) => {
        const flight = flights[index];
        if (!flight) return;
        const t = clamp((age - flight.start) / FALL);
        if (t <= 0) return;
        for (let echo = t < 1 ? 5 : 0; echo >= 0; echo -= 1) {
          const e = easeOut(Math.max(0, t - echo * 0.05));
          const px = flight.x - x + (star.x - flight.x + x) * e;
          const py = flight.y + (star.y - flight.y) * e + Math.sin(e * Math.PI) * 16;
          if (echo > 0) stamp(ctx, glowSprite(GOLD), px * unit, py * unit, (20 - echo * 2.5) * grow, 0.5 - echo * 0.08);
          else star.draw(ctx, px * unit, py * unit, 'found', GOLD, grow, 1);
        }
      });
      ctx.restore();
    });
  }
}
