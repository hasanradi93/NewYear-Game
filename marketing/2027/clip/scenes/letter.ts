import { easeIn, easeInOut, easeOut } from '@shared/animations/easing';
import { PAPER } from '@shared/components/envelope';
import { lerp } from '@shared/utilities/math';
import { COLOUR, glow, part, spring, type Ctx } from '../painting/paint';
import { START, WIDTH } from '../timeline';

const SCALE = 2.6;
const PLACE = { x: WIDTH / 2, y: 868 };
/** Seconds after the seal has cracked. */
const FLAP = [0.12, 0.44] as const;
const SLIDE = [0.24, 0.64] as const;

const shapes = {
  back: new Path2D(PAPER.back),
  sides: new Path2D(PAPER.sides),
  pocket: new Path2D(PAPER.pocket),
  flap: new Path2D(PAPER.flap),
  edge: new Path2D(PAPER.lowerEdge),
  stripes: PAPER.stripes.map((d) => new Path2D(d)),
};

function paper(ctx: Ctx, path: Path2D, colour: string, outline = true): void {
  ctx.fillStyle = colour;
  ctx.fill(path);
  if (!outline) return;
  ctx.strokeStyle = '#e3cfa6';
  ctx.lineWidth = 0.8;
  ctx.stroke(path);
}

function drawFlap(ctx: Ctx, open: number): void {
  const turn = Math.cos(open * Math.PI * 0.99);
  ctx.save();
  ctx.scale(1, turn);
  ctx.shadowColor = 'rgba(60, 40, 14, 0.4)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 7;
  paper(ctx, shapes.flap, turn > 0 ? '#fdf4df' : '#ead6ae');
  ctx.restore();
}

function drawSheet(ctx: Ctx, slide: number): void {
  ctx.save();
  ctx.translate(0, -slide * 128);
  const sheet = new Path2D();
  sheet.roundRect(18, 10, 264, 166, 6);
  ctx.shadowColor = 'rgba(60, 40, 14, 0.3)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#fffaf0';
  ctx.fill(sheet);
  ctx.shadowColor = 'transparent';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e0a02c';
  ctx.font = "800 60px 'Sansita Swashed'";
  ctx.fillText('2027', 150, 82);
  ctx.restore();
}

/** The wax seal is one picture, cut along a crack. */
function drawSeal(ctx: Ctx, seal: HTMLImageElement, t: number): void {
  const age = t - START.seal;
  const call = Math.sin(part(t, 1.15, 1.6) * Math.PI) * 0.13 + Math.sin(part(t, 1.66, START.seal) * Math.PI * 0.5) * -0.12;
  const crack = [[54, 0], [44, 24], [58, 47], [42, 70], [53, 100]] as const;
  const size = 92;
  if (age > 0.6) return;
  for (const side of [-1, 1] as const) {
    const fall = Math.max(0, age);
    ctx.save();
    ctx.translate(150 + side * fall * 105, 106 + 330 * fall * fall - fall * 34);
    ctx.rotate(side * fall * 2);
    ctx.scale(1 + call, 1 + call);
    ctx.globalAlpha = 1 - easeIn(part(age, 0.2, 0.6));
    ctx.beginPath();
    crack.forEach(([x, y], index) => ctx[index ? 'lineTo' : 'moveTo']((x / 100 - 0.5) * size, (y / 100 - 0.5) * size));
    ctx.lineTo((side * size) / 2, size / 2);
    ctx.lineTo((side * size) / 2, -size / 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(seal, -size / 2, -size / 2, size, size);
    ctx.restore();
  }
}

/** The letter falls out of the sky, waits, breaks open and shines. */
export function drawLetter(ctx: Ctx, t: number, seal: HTMLImageElement): void {
  const land = spring(t + 0.1, 8.5, 0.5);
  const age = t - START.seal;
  const open = easeInOut(part(age, ...FLAP));
  const slide = easeOut(part(age, ...SLIDE));
  const float = Math.sin(t * 2.4) * 7;
  const jolt = age > 0 ? Math.exp(-age * 9) * Math.sin(age * 46) * 9 : 0;

  ctx.save();
  ctx.translate(PLACE.x + jolt, lerp(40, PLACE.y, land) + float);
  ctx.rotate(lerp(-0.5, 0.012, land) + Math.sin(t * 1.7) * 0.012);
  const zoom = SCALE * (1 + 0.05 * easeInOut(part(age, 0.1, 0.6)));
  ctx.scale(zoom, zoom);
  ctx.translate(-150, -100);

  ctx.save();
  ctx.shadowColor = 'rgba(7, 12, 34, 0.55)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 46;
  paper(ctx, shapes.back, '#d9c39b', false);
  ctx.restore();
  if (open > 0.5) drawFlap(ctx, open);
  drawSheet(ctx, slide);
  paper(ctx, shapes.sides, '#f0e0c0', false);
  ctx.save();
  ctx.shadowColor = 'rgba(88, 60, 20, 0.28)';
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = -5;
  paper(ctx, shapes.pocket, '#fbf0d8');
  ctx.restore();
  ctx.save();
  ctx.clip(shapes.edge);
  shapes.stripes.forEach((stripe, index) => {
    ctx.fillStyle = index % 2 ? '#2c4391' : COLOUR.berry;
    ctx.fill(stripe);
  });
  ctx.restore();
  ctx.fillStyle = COLOUR.ink;
  ctx.textAlign = 'center';
  ctx.font = "600 23px 'Sansita Swashed'";
  ctx.fillText('For you', 150, 179);
  if (open <= 0.5) drawFlap(ctx, open);
  drawSeal(ctx, seal, t);
  ctx.restore();

  const shine = easeIn(part(age, 0.16, 0.62));
  glow(ctx, PLACE.x, PLACE.y - 190, 300 + shine * 1500, '255, 222, 150', shine);
}
