import type { Ctx } from '../../painting/paint';
import { HEIGHT, WIDTH } from '../../timeline';

/** How a picture lies on the screen: its point `x`, `y` is shown at `toX`, `toY`, `zoom` times as large. */
export interface Look {
  x: number;
  y: number;
  toX?: number;
  toY: number;
  zoom?: number;
}

/** The sky ends softly at the upper edge of a picture, and the same colour goes on above it. */
const SOFT_EDGE = 130;

const layer = document.createElement('canvas');
layer.width = WIDTH;
layer.height = HEIGHT;
const upper = layer.getContext('2d')!;
const drop = document.createElement('canvas');
drop.width = drop.height = 1;
const mixer = drop.getContext('2d')!;

export function drawPicture(ctx: Ctx, picture: ImageBitmap, { x, y, toX = WIDTH / 2, toY, zoom = 1 }: Look): void {
  const [w, h] = [picture.width * zoom, picture.height * zoom];
  // The picture always covers the full width.
  const left = Math.min(0, Math.max(WIDTH - w, toX - x * zoom));
  const top = toY - y * zoom;
  if (top <= 0) {
    ctx.drawImage(picture, left, top, w, h);
    return;
  }
  mixer.drawImage(picture, 0, 0, picture.width, 8, 0, 0, 1, 1);
  ctx.fillStyle = `rgb(${[...mixer.getImageData(0, 0, 1, 1).data].slice(0, 3).join()})`;
  ctx.fillRect(0, 0, WIDTH, top + SOFT_EDGE);
  upper.globalCompositeOperation = 'copy';
  upper.drawImage(picture, left, top, w, h);
  upper.globalCompositeOperation = 'destination-in';
  const edge = upper.createLinearGradient(0, top, 0, top + SOFT_EDGE);
  edge.addColorStop(0, 'rgba(0, 0, 0, 0)');
  edge.addColorStop(1, '#000');
  upper.fillStyle = edge;
  upper.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.drawImage(layer, 0, 0);
}
