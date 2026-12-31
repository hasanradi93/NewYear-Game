import { TAU, clamp, lerp } from '@shared/utilities/math';
import type { Sprites } from '../world/pictures';
import { SPRITE } from '../world/pictures';

/** What the face shows. The rig in snowman.ts moves these numbers like jelly. */
export interface FaceLook {
  /** 0 is closed, 1 is open, a little more is surprised. */
  readonly eyes: number;
  /** Shape of closed eyes: -1 sleeps, 1 laughs. */
  readonly lids: number;
  /** One eye may close alone, for a wink. */
  readonly wink: number;
  readonly lookX: number;
  readonly lookY: number;
  readonly brows: number;
  readonly cheeks: number;
  /** 0 is a line, 1 is wide open. */
  readonly mouth: number;
  readonly wide: number;
  readonly smile: number;
  /** Size of the nose when it lands or itches, 1 is normal. */
  readonly nose: number;
  readonly sniff: number;
}

const INK = '#1a1f38';
const EYE = { x: 21, y: -11, w: 8.6, h: 11.8 };

/** A glossy coal eye with two small lights, painted once. */
function paintEye(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const spot = (x: number, y: number, rx: number, ry: number, style: string | CanvasGradient): void => {
    ctx.fillStyle = style;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fill();
  };
  const coal = ctx.createRadialGradient(40, 46, 4, 48, 64, 64);
  coal.addColorStop(0, '#46507e');
  coal.addColorStop(0.42, '#1b2140');
  coal.addColorStop(1, '#0a0d1d');
  spot(48, 64, 46, 62, coal);
  const glow = ctx.createLinearGradient(0, 78, 0, 126);
  glow.addColorStop(0, 'rgba(150, 178, 255, 0)');
  glow.addColorStop(1, 'rgba(150, 178, 255, 0.55)');
  spot(50, 92, 32, 28, glow);
  spot(34, 38, 14, 18, '#ffffff');
  spot(64, 84, 6, 8, 'rgba(255, 255, 255, 0.75)');
  return canvas;
}

function paintBlush(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const pink = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
  pink.addColorStop(0, 'rgba(255, 128, 122, 0.85)');
  pink.addColorStop(0.55, 'rgba(255, 138, 130, 0.45)');
  pink.addColorStop(1, 'rgba(255, 150, 140, 0)');
  ctx.fillStyle = pink;
  ctx.fillRect(0, 0, 48, 48);
  return canvas;
}

/** Draws the living part of the snowman's head. (0, 0) is the middle of the head, sizes are for a normal phone. */
export function createFace(sprites: Sprites): (ctx: CanvasRenderingContext2D, look: FaceLook, hasNose: boolean) => void {
  const eyePicture = paintEye();
  const blush = paintBlush();

  const eye = (ctx: CanvasRenderingContext2D, x: number, y: number, open: number, lids: number, side: number): void => {
    const { w, h } = EYE;
    if (open < 0.14) {
      ctx.lineWidth = 3.1;
      ctx.strokeStyle = INK;
      ctx.beginPath();
      const bend = lids * 5.4;
      ctx.moveTo(x - w * 0.98, y + 2 + bend * 0.45);
      ctx.quadraticCurveTo(x, y + 2 - bend * 1.35, x + w * 0.98, y + 2 + bend * 0.45);
      ctx.stroke();
      return;
    }
    const tall = h * Math.max(1, open);
    const lid = y - tall + (1 - Math.min(1, open)) * tall * 1.75;
    // Tired lids hang down on the outside, which looks sleepy and never angry.
    const droop = side * (1 - Math.min(1, open)) * 5.5;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - w - 2, lid + 2.4 - droop);
    ctx.quadraticCurveTo(x, lid - 2.6, x + w + 2, lid + 2.4 + droop);
    ctx.lineTo(x + w + 2, y + tall + 2);
    // Laughing eyes are pushed up from below.
    const cheek = clamp(lids) * (1 - Math.min(1, open)) * 9;
    ctx.quadraticCurveTo(x, y + tall + 2 - cheek * 2, x - w - 2, y + tall + 2);
    ctx.clip();
    ctx.drawImage(eyePicture, x - w, y - tall, w * 2, tall * 2);
    ctx.restore();
    if (open > 0.93) return;
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(74, 88, 150, 0.75)';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.98, lid + 2.2 - droop);
    ctx.quadraticCurveTo(x, lid - 2.8, x + w * 0.98, lid + 2.2 + droop);
    ctx.stroke();
  };

  const mouth = (ctx: CanvasRenderingContext2D, look: FaceLook): void => {
    const half = lerp(6.5, 19, clamp(look.wide));
    const y = 23;
    const corner = y - look.smile * 5.5;
    if (look.mouth < 0.07) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.moveTo(-half, corner);
      ctx.quadraticCurveTo(0, y + look.smile * 8.5, half, corner);
      ctx.stroke();
      return;
    }
    const drop = 5 + look.mouth * 21;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-half, corner);
    ctx.quadraticCurveTo(0, y - 3 + look.smile * 5 - look.mouth * (look.smile > 0.2 ? 0 : 7), half, corner);
    ctx.bezierCurveTo(half + 1, y + drop * 0.72, half * 0.52, y + drop, 0, y + drop);
    ctx.bezierCurveTo(-half * 0.52, y + drop, -half - 1, y + drop * 0.72, -half, corner);
    ctx.fillStyle = '#5b1730';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = 'rgba(66, 22, 46, 0.55)';
    ctx.stroke();
    ctx.clip();
    ctx.fillStyle = '#ee7380';
    ctx.beginPath();
    ctx.ellipse(0, y + drop + 1.5, half * 0.66, drop * 0.46, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  };

  return (ctx, look, hasNose) => {
    const sx = look.lookX * 6.5;
    const sy = look.lookY * 5;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const side of [-1, 1]) {
      // Features near the edge turn away, so the head looks round.
      const x = side * EYE.x + sx - side * Math.abs(look.lookX) * 1.6;
      const before = ctx.globalAlpha;
      ctx.globalAlpha = before * clamp(look.cheeks);
      ctx.drawImage(blush, side * 36 + sx * 0.8 - 12, 1 + sy * 0.6, 24, 19);
      ctx.globalAlpha = before;
      eye(ctx, x, EYE.y + sy, side > 0 ? look.eyes * (1 - look.wink) : look.eyes, look.lids, side);
      sprites.draw(ctx, 'brow', x + side * 1.5, EYE.y - 19 + sy * 1.1 - look.brows * 5.5, { scale: SPRITE, turn: side * (0.16 + look.brows * 0.12), flip: side < 0 });
    }
    ctx.save();
    ctx.translate(sx * 1.1, sy * 1.1);
    mouth(ctx, look);
    ctx.restore();
    const nx = 0.5 + sx * 1.5;
    const ny = 5 + sy * 1.3 - look.sniff * 3;
    if (hasNose) {
      sprites.draw(ctx, 'nose', nx, ny, { scale: SPRITE * look.nose, turn: -look.sniff * 0.22, stretchX: 1 + look.sniff * 0.06 });
    } else {
      ctx.fillStyle = 'rgba(118, 142, 214, 0.42)';
      ctx.beginPath();
      ctx.ellipse(nx, ny, 5.2, 4.6, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.beginPath();
      ctx.ellipse(nx + 0.8, ny + 2.6, 4.2, 2.2, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  };
}
