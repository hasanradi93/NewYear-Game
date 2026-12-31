import { easeIn } from '@shared/animations/easing';
import { PAPER } from '@shared/components/envelope';
import { COLOUR, part, type Ctx } from './paint';

/** The letter of the website, drawn around its middle. It is 300 wide and 200 high: use `ctx.scale` for its size. */
export interface Envelope {
  /** The words on its front. */
  name: string;
  /** How far the flap is open, 0 to 1. */
  open?: number;
  /** How far the sheet has come out, 0 to 1. */
  slide?: number;
  /** Seconds since the seal broke. Below 0 it is whole. */
  broken?: number;
  /** The seal grows by this part, to say "press me". */
  pulse?: number;
}

const shapes = {
  back: new Path2D(PAPER.back),
  sides: new Path2D(PAPER.sides),
  pocket: new Path2D(PAPER.pocket),
  flap: new Path2D(PAPER.flap),
  edge: new Path2D(PAPER.lowerEdge),
  stripes: PAPER.stripes.map((d) => new Path2D(d)),
};
/** The wax seal is one picture, cut along this crack. */
const CRACK = [[54, 0], [44, 24], [58, 47], [42, 70], [53, 100]] as const;
const SEAL = 92;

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

function drawSeal(ctx: Ctx, seal: HTMLImageElement, broken: number, pulse: number): void {
  if (broken > 0.6) return;
  const fall = Math.max(0, broken);
  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.translate(150 + side * fall * 105, 106 + 330 * fall * fall - fall * 34);
    ctx.rotate(side * fall * 2);
    ctx.scale(1 + pulse, 1 + pulse);
    ctx.globalAlpha = 1 - easeIn(part(broken, 0.2, 0.6));
    ctx.beginPath();
    CRACK.forEach(([x, y], index) => ctx[index ? 'lineTo' : 'moveTo']((x / 100 - 0.5) * SEAL, (y / 100 - 0.5) * SEAL));
    ctx.lineTo((side * SEAL) / 2, SEAL / 2);
    ctx.lineTo((side * SEAL) / 2, -SEAL / 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(seal, -SEAL / 2, -SEAL / 2, SEAL, SEAL);
    ctx.restore();
  }
}

export function drawEnvelope(ctx: Ctx, seal: HTMLImageElement, { name, open = 0, slide = 0, broken = -1, pulse = 0 }: Envelope): void {
  ctx.save();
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
  ctx.fillText(name, 150, 179);
  if (open <= 0.5) drawFlap(ctx, open);
  drawSeal(ctx, seal, broken, pulse);
  ctx.restore();
}
