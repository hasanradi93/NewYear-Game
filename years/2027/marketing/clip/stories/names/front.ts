import { COLOUR, rounded, type Ctx } from '../../painting/paint';

/** The side of a letter with the name, 300 wide and 190 high, drawn around its middle. */
export const FRONT = { width: 300, height: 190 } as const;
const STAMP = { x: 222, y: 19, width: 60, height: 70, teeth: 4.4 } as const;
const EDGE = 7;
const NAME = { x: 150, y: 157, size: 50, width: 254 } as const;

/** Red and blue stripes all around, as on a real air-mail letter. */
function drawStripes(ctx: Ctx, outside: Path2D): void {
  const { width, height } = FRONT;
  ctx.save();
  ctx.clip(outside);
  const frame = new Path2D();
  frame.rect(-1, -1, width + 2, height + 2);
  frame.roundRect(EDGE, EDGE, width - EDGE * 2, height - EDGE * 2, 3);
  ctx.clip(frame, 'evenodd');
  for (let index = 0, x = -height; x < width + 20; index += 1, x += 15) {
    ctx.fillStyle = index % 2 ? '#2c4391' : COLOUR.berry;
    ctx.beginPath();
    ctx.moveTo(x + height, 0);
    ctx.lineTo(x + height + 8.5, 0);
    ctx.lineTo(x + 8.5, height);
    ctx.lineTo(x, height);
    ctx.fill();
  }
  ctx.restore();
}

function drawStamp(ctx: Ctx, picture: HTMLImageElement): void {
  const { x, y, width, height, teeth } = STAMP;
  ctx.save();
  ctx.translate(x + width / 2, y + height / 2);
  ctx.rotate(0.05);
  ctx.translate(-width / 2, -height / 2);
  const paper = new Path2D();
  paper.rect(0, 0, width, height);
  for (let across = teeth; across < width; across += teeth * 1.94) for (const edge of [0, height]) hole(paper, across, edge);
  for (let down = teeth; down < height; down += teeth * 1.94) for (const edge of [0, width]) hole(paper, edge, down);
  ctx.shadowColor = 'rgba(60, 40, 14, 0.4)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#fffdf6';
  ctx.fill(paper, 'evenodd');
  ctx.shadowColor = 'transparent';
  ctx.clip(rounded(5, 5, width - 10, height - 10, 1.5));
  const scale = Math.max((width - 10) / picture.naturalWidth, (height - 10) / picture.naturalHeight);
  ctx.drawImage(picture, (width - picture.naturalWidth * scale) / 2, (height - picture.naturalHeight * scale) / 2, picture.naturalWidth * scale, picture.naturalHeight * scale);
  ctx.restore();
}

function hole(paper: Path2D, x: number, y: number): void {
  paper.moveTo(x + 2.7, y);
  paper.arc(x, y, 2.7, 0, Math.PI * 2);
}

/** The post office was here on the last day of the year. */
function drawPostmark(ctx: Ctx): void {
  ctx.save();
  ctx.translate(196, 45);
  ctx.rotate(-0.16);
  ctx.strokeStyle = ctx.fillStyle = 'rgba(29, 36, 64, 0.62)';
  ctx.lineWidth = 1.7;
  for (const radius of [23, 16.5]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let line = 0; line < 4; line += 1) {
    ctx.beginPath();
    for (let x = 0; x <= 52; x += 2) ctx.lineTo(25 + x, (line - 1.5) * 8 + Math.sin(x * 0.36) * 2.2);
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.font = "800 11px 'Alegreya Sans'";
  ctx.fillText('31', 0, -0.5);
  ctx.fillText('DEC', 0, 9);
  ctx.restore();
}

/** `near` goes from 0 to 1 while the letter flies towards us. Its shadow grows with it. */
export function drawFront(ctx: Ctx, name: string, picture: HTMLImageElement, near = 1): void {
  const { width, height } = FRONT;
  ctx.save();
  ctx.translate(-width / 2, -height / 2);
  const outside = rounded(0, 0, width, height, 7);
  ctx.save();
  ctx.shadowColor = 'rgba(5, 9, 34, 0.62)';
  ctx.shadowBlur = 58 * near;
  ctx.shadowOffsetY = 30 * near;
  ctx.fillStyle = '#fbf0d8';
  ctx.fill(outside);
  ctx.restore();
  const paper = ctx.createLinearGradient(0, 0, width * 0.4, height);
  paper.addColorStop(0, '#fff9ea');
  paper.addColorStop(1, '#f8e8c8');
  ctx.fillStyle = paper;
  ctx.fill(outside);
  drawStripes(ctx, outside);
  drawStamp(ctx, picture);
  drawPostmark(ctx);
  // Long names are written a little smaller.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOUR.ink;
  ctx.font = `700 ${NAME.size}px 'Sansita Swashed'`;
  const size = Math.min(NAME.size, (NAME.size * NAME.width) / ctx.measureText(name).width);
  ctx.font = `700 ${size}px 'Sansita Swashed'`;
  ctx.fillText(name, NAME.x, NAME.y);
  ctx.restore();
}
