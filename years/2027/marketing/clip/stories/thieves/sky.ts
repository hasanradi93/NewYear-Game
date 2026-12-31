import { drawFireworks } from '../../painting/fireworks';
import type { Ctx } from '../../painting/paint';
import { HEIGHT, WIDTH } from '../../timeline';
import type { Look } from './look';

/** The open sky above the square, in points of the film: around the tower, and down to the roofs. */
const SKY = [[-200, -400], [1280, -400], [1280, 560], [694, 600], [694, 446], [712, 436], [560, 262], [520, 262], [370, 436], [388, 446], [388, 600], [-200, 560]] as const;

const night = document.createElement('canvas');
night.width = WIDTH;
night.height = HEIGHT;
const canvas = night.getContext('2d')!;

/** Large fireworks behind the tower. For a moment they light up the snow. `since` is the time since the first one, in seconds. */
export function drawParty(ctx: Ctx, since: number, { x, y, toX = WIDTH / 2, toY, zoom = 1 }: Look): void {
  canvas.clearRect(0, 0, WIDTH, HEIGHT);
  const light = drawFireworks(canvas, since);
  const open = new Path2D();
  SKY.forEach(([left, top], index) => open[index ? 'lineTo' : 'moveTo'](toX + (left - x) * zoom, toY + (top - y) * zoom));
  open.closePath();
  ctx.save();
  ctx.clip(open);
  ctx.drawImage(night, 0, 0);
  ctx.restore();
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = `rgba(255, 226, 170, ${light * 0.5})`;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.restore();
}
