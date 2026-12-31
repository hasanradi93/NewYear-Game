import type { Ctx } from '../../painting/paint';
import { HEIGHT, WIDTH } from '../../timeline';

/** Two rows of tiny footprints: somebody ran up the hill with something heavy. */
function drawFootprints(ctx: Ctx): void {
  ctx.fillStyle = 'rgba(104, 104, 176, 0.42)';
  for (let step = 0; step < 17; step += 1) {
    const way = step / 16;
    const near = 1 - way * 0.62;
    const x = 1030 - 70 * way - 34 * Math.sin(way * 3.2) + (step % 2 ? 17 : -17) * near;
    const y = 1900 - 590 * way ** 0.8;
    ctx.beginPath();
    ctx.ellipse(x, y, 11 * near, 17 * near, -0.12, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Fresh snow right in front of us. It keeps the lower third quiet: here is the place for the link. */
export function drawHill(ctx: Ctx): void {
  const crest = new Path2D();
  crest.moveTo(-20, 1352);
  crest.bezierCurveTo(190, 1296, 380, 1300, 560, 1322);
  crest.bezierCurveTo(760, 1346, 930, 1330, WIDTH + 20, 1290);
  crest.lineTo(WIDTH + 20, HEIGHT + 20);
  crest.lineTo(-20, HEIGHT + 20);
  crest.closePath();
  const snow = ctx.createLinearGradient(0, 1290, 0, HEIGHT);
  snow.addColorStop(0, '#dcd6ee');
  snow.addColorStop(0.12, '#c6c3e6');
  snow.addColorStop(0.5, '#adaddc');
  snow.addColorStop(1, '#8f93cc');
  ctx.save();
  ctx.shadowColor = 'rgba(52, 48, 120, 0.4)';
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = -12;
  ctx.fillStyle = snow;
  ctx.fill(crest);
  ctx.restore();
  ctx.save();
  ctx.clip(crest);
  // Warm light from the village on the left and the right, and a soft hollow between them.
  for (const [x, y, radius, colour] of [[150, 1320, 420, '255, 214, 190'], [960, 1310, 380, '255, 214, 190'], [560, 1700, 560, '122, 126, 200']] as const) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, `rgba(${colour}, 0.34)`);
    light.addColorStop(1, `rgba(${colour}, 0)`);
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  drawFootprints(ctx);
  ctx.restore();
}
