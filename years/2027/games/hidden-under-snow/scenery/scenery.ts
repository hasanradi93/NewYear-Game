import type { Viewport } from '@shared/game-engine/viewport';
import { glowSprite, sparkSprite } from '@shared/animations/sprites';
import type { Layout } from '../world/layout';
import type { Pictures } from '../world/pictures';
import { TILT } from './finale';
import { paintShadows, type Shadows } from './shadows';
import type { Snowfield } from '../snow/snowfield';

/** The village, the ground below the snow, smoke from the chimneys and glitter in the morning sun. */
export interface Scenery {
  arrange(layout: Layout, view: Viewport, shadows: Shadows): void;
  /** Paint again after the phone took the graphics away for a while. */
  refresh(): void;
  update(dt: number): void;
  /** Behind everything. `sky` moves the picture down at the end, to show more sky. */
  drawBehind(ctx: CanvasRenderingContext2D, sky: number): void;
  /** In front of the snow: small ice crystals that catch the light. */
  drawGlitter(ctx: CanvasRenderingContext2D, field: Snowfield): void;
}

/** The snow line inside the picture, and the top of three chimneys, as parts of its width and height. */
const SNOW_LINE = 0.925;
const CHIMNEYS = [[0.146, 0.332], [0.742, 0.486], [0.457, 0.494], [0.844, 0.372]] as const;
/** Extra sky above the screen, as part of its height: a little more than the picture moves down at the end. */
const MORE_SKY = TILT + 0.01;

interface Glint {
  x: number;
  y: number;
  age: number;
  life: number;
  size: number;
}

export function createScenery(pictures: Pictures, calm: boolean, glints: number): Scenery {
  const still = document.createElement('canvas');
  const smoke = glowSprite('244, 240, 255');
  const spark = sparkSprite('255, 238, 196');
  const crystals: Glint[] = Array.from({ length: glints }, () => ({ x: 0, y: 0, age: 0, life: 0, size: 1 }));
  let layout: Layout | null = null;
  let refresh = (): void => undefined;
  let picture = { left: 0, top: 0, width: 0, height: 0 };
  let time = 0;

  /** Both big pictures are painted once for this screen size, then copied every frame. */
  const paint = (view: Viewport, shadows: Shadows): void => {
    if (!layout) return;
    still.width = Math.round(view.width * view.scale);
    const above = view.height * MORE_SKY;
    still.height = Math.round((view.height + above) * view.scale);
    const ctx = still.getContext('2d', { alpha: false });
    if (!ctx) return;
    ctx.setTransform(view.scale, 0, 0, view.scale, 0, above * view.scale);
    ctx.imageSmoothingQuality = 'high';
    const low = layout.wide ? layout.crest(0) : layout.crest(layout.width / 2);
    const { morning, ground } = pictures;
    const ratio = morning.naturalWidth / morning.naturalHeight;
    const height = Math.max(low / SNOW_LINE, layout.width / ratio);
    picture = { left: (layout.width - height * ratio) / 2, top: low - height * SNOW_LINE, width: height * ratio, height };
    // The first and last lines of the picture are stretched, so no seam is visible above and below.
    const line = document.createElement('canvas');
    line.width = 12;
    line.height = 2;
    const pen = line.getContext('2d');
    const stretch = (from: number, top: number, tall: number): void => {
      pen?.drawImage(morning, 0, from, morning.naturalWidth, 4, 0, 0, 12, 2);
      ctx.drawImage(line, 0.5, 0.5, 11, 1, picture.left, top, picture.width, tall);
    };
    stretch(0, -above, above + picture.top + 1);
    stretch(morning.naturalHeight - 4, picture.top + picture.height - 1, 60);
    ctx.drawImage(morning, picture.left, picture.top, picture.width, picture.height);
    ctx.globalCompositeOperation = 'lighter';
    const reach = Math.max(layout.width, 520) * 1.1;
    ctx.globalAlpha = 0.34;
    ctx.drawImage(glowSprite('255, 214, 138'), -reach * 0.62, low * 0.30 - reach * 0.5, reach, reach);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    const { field } = layout;
    const side = Math.max(field.width, field.height);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, layout.height);
    // A little lower than the snow begins, so no dark line shows above it.
    for (let x = 0; x <= layout.width + 6; x += 6) ctx.lineTo(x, layout.crest(x) + 14 * layout.size);
    ctx.lineTo(layout.width + 6, layout.height);
    ctx.clip();
    ctx.drawImage(ground, field.left + (field.width - side) / 2, field.top + (field.height - side) / 2, side, side);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(paintShadows(shadows), field.left, field.top, field.width, field.height);
    ctx.restore();
  };

  const seat = (glint: Glint): void => {
    glint.x = Math.random();
    glint.y = Math.random();
    glint.age = -Math.random() * 2.5;
    glint.life = 0.9 + Math.random() * 1.3;
    glint.size = 5 + Math.random() ** 2 * 12;
  };
  crystals.forEach(seat);

  return {
    arrange(next, view, shadows) {
      layout = next;
      refresh = () => paint(view, shadows);
      refresh();
    },
    refresh: () => refresh(),
    update(dt) {
      time += dt;
      for (const glint of crystals) {
        glint.age += dt;
        if (glint.age > glint.life) seat(glint);
      }
    },
    drawBehind(ctx, sky) {
      if (!layout) return;
      const { width, height } = layout;
      const above = height * MORE_SKY;
      ctx.drawImage(still, 0, sky - above, width, height + above);
      for (const [index, [cx, cy]] of CHIMNEYS.entries()) {
        for (let i = 0; i < 5; i += 1) {
          const p = calm ? (i + 0.5) / 5 : (time * 0.10 + i / 5 + index * 0.13) % 1;
          const size = picture.height * (0.018 + p * 0.085);
          ctx.globalAlpha = Math.min(1, p * 7) * (1 - p) * 0.62;
          ctx.drawImage(smoke, picture.left + cx * picture.width + (p * p * 0.075 + Math.sin(p * 7 + index) * 0.006) * picture.height - size / 2, sky + picture.top + (cy - p * 0.20) * picture.height - size / 2, size, size);
        }
      }
      ctx.globalAlpha = 1;
    },
    drawGlitter(ctx, field) {
      if (!layout) return;
      const { left, top, width, height } = layout.field;
      for (const glint of crystals) {
        if (glint.age < 0) continue;
        const x = left + glint.x * width;
        const y = top + 30 + glint.y * (height - 30);
        if (field.at(x, y) < 0.55) continue;
        const shine = Math.sin((glint.age / glint.life) * Math.PI);
        const size = glint.size * shine * Math.min(1.6, layout.size);
        ctx.globalAlpha = shine;
        ctx.drawImage(spark, x - size / 2, y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
    },
  };
}
