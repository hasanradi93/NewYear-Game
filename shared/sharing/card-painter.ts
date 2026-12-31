import { brand } from '../configuration/brand';
import { TAU } from '../utilities/math';
import { createRandom } from '../utilities/random';
import { balancedLines } from './card-text';
import type { Names } from './links';

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;

export interface CardContent {
  /** Null when the picture did not arrive: the card then shows a night full of stars. */
  readonly art: HTMLImageElement | null;
  readonly seal: HTMLImageElement | null;
  readonly wish: string;
  readonly names: Names;
  readonly year: number;
  readonly accent: string;
}

type Ctx = CanvasRenderingContext2D;

const INK = '#1d2440';
const SOFT = '#565d7c';
const MARGIN = 58;
const ART_HEIGHT = 612;

function fill(ctx: Ctx, path: Path2D | null, style: string | CanvasGradient): void {
  ctx.fillStyle = style;
  if (path) ctx.fill(path);
  else ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
}

function rounded(x: number, y: number, w: number, h: number, r: number): Path2D {
  const path = new Path2D();
  path.moveTo(x + r, y);
  path.arcTo(x + w, y, x + w, y + h, r);
  path.arcTo(x + w, y + h, x, y + h, r);
  path.arcTo(x, y + h, x, y, r);
  path.arcTo(x, y, x + w, y, r);
  path.closePath();
  return path;
}

/** Paper with a faint grain and the red and blue edge of an air-mail letter. */
function paintPaper(ctx: Ctx): void {
  fill(ctx, null, '#fffdf6');
  const stripe = 46;
  const count = Math.ceil((CARD_WIDTH + CARD_HEIGHT) / (stripe * 2));
  for (let i = 0; i <= count; i += 1) {
    const x = i * stripe * 2;
    ctx.fillStyle = i % 2 === 0 ? '#c92b41' : '#2c4391';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + stripe, 0);
    ctx.lineTo(x + stripe - CARD_HEIGHT, CARD_HEIGHT);
    ctx.lineTo(x - CARD_HEIGHT, CARD_HEIGHT);
    ctx.fill();
  }
  const sheet = ctx.createLinearGradient(0, 0, 0, CARD_HEIGHT);
  sheet.addColorStop(0, '#fffaf0');
  sheet.addColorStop(1, '#fbeed4');
  fill(ctx, rounded(24, 24, CARD_WIDTH - 48, CARD_HEIGHT - 48, 20), sheet);
  const random = createRandom(2027);
  for (let i = 0; i < 900; i += 1) {
    ctx.fillStyle = `rgba(150, 110, 50, ${random.range(0.015, 0.06)})`;
    ctx.fillRect(random.range(26, CARD_WIDTH - 28), random.range(26, CARD_HEIGHT - 28), random.range(1, 3), random.range(1, 3));
  }
}

function paintStars(ctx: Ctx): void {
  const random = createRandom(7);
  for (let i = 0; i < 90; i += 1) {
    ctx.fillStyle = `rgba(255, 214, 122, ${random.range(0.3, 1)})`;
    ctx.beginPath();
    ctx.arc(random.range(MARGIN, CARD_WIDTH - MARGIN), MARGIN + random.range(0, ART_HEIGHT), random.range(1.5, 6), 0, TAU);
    ctx.fill();
  }
}

function paintArt(ctx: Ctx, art: HTMLImageElement | null): void {
  const width = CARD_WIDTH - MARGIN * 2;
  const frame = rounded(MARGIN, MARGIN, width, ART_HEIGHT, 26);
  ctx.save();
  ctx.shadowColor = 'rgba(60, 40, 10, 0.32)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  fill(ctx, frame, '#14245a');
  ctx.restore();
  ctx.save();
  ctx.clip(frame);
  if (art) {
    const scale = Math.max(width / art.naturalWidth, ART_HEIGHT / art.naturalHeight);
    const w = art.naturalWidth * scale;
    const h = art.naturalHeight * scale;
    ctx.drawImage(art, MARGIN + (width - w) / 2, MARGIN + (ART_HEIGHT - h) * 0.45, w, h);
  } else paintStars(ctx);
  ctx.restore();
}

/** The ribbon with the year, carrying a little snow. */
function paintRibbon(ctx: Ctx, text: string, accent: string): void {
  ctx.font = "700 60px 'Sansita Swashed'";
  const w = ctx.measureText(text).width + 110;
  const h = 98;
  const x = (CARD_WIDTH - w) / 2;
  const y = MARGIN + ART_HEIGHT - h / 2 - 4;
  ctx.save();
  ctx.shadowColor = 'rgba(40, 20, 10, 0.4)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 9;
  fill(ctx, rounded(x, y, w, h, 28), accent);
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 10);
  const bumps = Math.round(w / 74);
  for (let i = 0; i < bumps; i += 1) {
    const left = x + 12 + ((w - 24) * i) / bumps;
    const right = x + 12 + ((w - 24) * (i + 1)) / bumps;
    ctx.quadraticCurveTo((left + right) / 2, y + (i % 2 ? 17 : 27), right, y + 10);
  }
  ctx.quadraticCurveTo(x + w - 14, y - 9, x + w - 44, y - 8);
  ctx.lineTo(x + 44, y - 8);
  ctx.quadraticCurveTo(x + 14, y - 9, x + 12, y + 10);
  ctx.fill();
  ctx.fillStyle = '#fff8ea';
  ctx.fillText(text, CARD_WIDTH / 2, y + 71);
}

function paintLetter(ctx: Ctx, content: CardContent, top: number, bottom: number): void {
  const { names, wish } = content;
  const greeting = `Dear ${names.to || 'friend'},`;
  const closing = names.from ? `With love, ${names.from}` : '';
  let size = 58;
  let lines: string[] = [];
  let height = 0;
  for (; size > 38; size -= 2) {
    ctx.font = `500 ${size}px 'Alegreya'`;
    lines = balancedLines((text) => ctx.measureText(text).width, wish, CARD_WIDTH - MARGIN * 2 - 60);
    height = 84 + lines.length * size * 1.26 + (closing ? 86 : 0);
    if (height <= bottom - top) break;
  }
  let y = top + (bottom - top - height) / 2 + 52;
  ctx.font = "600 56px 'Sansita Swashed'";
  ctx.fillStyle = '#c92b41';
  ctx.fillText(greeting, CARD_WIDTH / 2, y, CARD_WIDTH - 160);
  y += 32 + size;
  ctx.font = `500 ${size}px 'Alegreya'`;
  ctx.fillStyle = INK;
  for (const line of lines) {
    ctx.fillText(line, CARD_WIDTH / 2, y);
    y += size * 1.26;
  }
  if (!closing) return;
  ctx.font = "500 46px 'Sansita Swashed'";
  ctx.fillStyle = '#1f6b55';
  ctx.fillText(closing, CARD_WIDTH / 2, y + 22, CARD_WIDTH - 400);
}

function paintSignature(ctx: Ctx, seal: HTMLImageElement | null): void {
  const y = CARD_HEIGHT - 66;
  ctx.textAlign = 'left';
  ctx.fillStyle = SOFT;
  ctx.font = "800 38px 'Alegreya Sans'";
  ctx.fillText(brand.signature, MARGIN + 8, y - 32);
  ctx.font = "500 30px 'Alegreya Sans'";
  ctx.fillText(brand.studio, MARGIN + 8, y + 6);
  if (!seal) return;
  ctx.save();
  ctx.shadowColor = 'rgba(70, 10, 20, 0.35)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 7;
  ctx.drawImage(seal, CARD_WIDTH - MARGIN - 142, CARD_HEIGHT - MARGIN - 134, 146, 146);
  ctx.restore();
}

/** Draw the finished greeting card. The picture on screen and the saved picture are the same. */
export async function paintCard(content: CardContent): Promise<HTMLCanvasElement> {
  await Promise.allSettled(
    ["700 60px 'Sansita Swashed'", "500 58px 'Alegreya'", "800 38px 'Alegreya Sans'", "500 30px 'Alegreya Sans'"].map((font) => document.fonts.load(font)),
  );
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available in this browser');
  paintPaper(ctx);
  paintArt(ctx, content.art);
  ctx.textAlign = 'center';
  paintRibbon(ctx, `Happy New Year ${content.year}`, content.accent);
  paintLetter(ctx, content, MARGIN + ART_HEIGHT + 62, CARD_HEIGHT - 146);
  paintSignature(ctx, content.seal);
  return canvas;
}

export const cardToBlob = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The card could not be saved'))), 'image/jpeg', 0.92);
  });
