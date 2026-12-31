import { easeInOut } from '@shared/animations/easing';
import { openFilm } from '../../painting/film';
import type { Ctx } from '../../painting/paint';
import { HEIGHT, WIDTH } from '../../timeline';

/** The film of the real game, with more snow in front of it. */
export interface Night {
  /** Paints the picture that belongs to `age`, in seconds after the first one. */
  draw(ctx: Ctx, age: number): Promise<void>;
}

/** A filmed picture is this high on the screen. It sits a little higher, so the friends stay above the link. */
const TALL = 1600;
const TOP = -22;
/** Below the film the snow goes on. Its colours come from the last lines of the picture, melted into a few soft spots. */
const SNOW = { lines: 60, spots: 6, fade: 120, height: HEIGHT - TOP - TALL + 120 } as const;

function brush(width: number, height: number): Ctx {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d')!;
}

/** Paints the snow in front of the film. It fades in over the last lines, so that nobody sees where the film ends. */
function createSnow(): (ctx: Ctx, picture: ImageBitmap) => void {
  // Two lines: the colours of the snow, and below them the same colours mixed, because light does not reach that far.
  const melt = brush(SNOW.spots, 2);
  const ground = brush(WIDTH, SNOW.height);
  const fade = ground.createLinearGradient(0, 0, 0, SNOW.fade);
  for (let step = 0; step <= 8; step += 1) fade.addColorStop(step / 8, `rgba(0, 0, 0, ${easeInOut(step / 8)})`);
  // Near us the snow lies in the blue shadow of the night.
  const shadow = ground.createLinearGradient(0, SNOW.fade, 0, SNOW.height);
  shadow.addColorStop(0, 'rgba(66, 88, 168, 0)');
  shadow.addColorStop(1, 'rgba(66, 88, 168, 0.6)');
  return (ctx, picture) => {
    const lines = (SNOW.lines * picture.height) / TALL;
    melt.imageSmoothingQuality = 'high';
    melt.drawImage(picture, 0, picture.height - lines, picture.width, lines, 0, 0, SNOW.spots, 1);
    melt.drawImage(picture, 0, picture.height - lines, picture.width, lines, 0, 1, SNOW.spots, 1);
    melt.globalAlpha = 0.75;
    melt.drawImage(melt.canvas, 0, 0, SNOW.spots, 1, 0, 1, SNOW.spots, 1);
    melt.drawImage(melt.canvas, 1, 0, SNOW.spots - 2, 1, -1, 1, SNOW.spots + 2, 1);
    melt.globalAlpha = 1;
    ground.imageSmoothingQuality = 'high';
    ground.globalCompositeOperation = 'copy';
    ground.drawImage(melt.canvas, 0.5, 0.5, SNOW.spots - 1, 1, 0, 0, WIDTH, SNOW.height);
    ground.globalCompositeOperation = 'source-over';
    ground.fillStyle = shadow;
    ground.fillRect(0, 0, WIDTH, SNOW.height);
    ground.globalCompositeOperation = 'destination-in';
    ground.fillStyle = fade;
    ground.fillRect(0, 0, WIDTH, SNOW.height);
    ctx.drawImage(ground.canvas, 0, HEIGHT - SNOW.height);
  };
}

export function openNight(scene: string): Night {
  const film = openFilm('names', scene);
  const drawSnow = createSnow();
  return {
    async draw(ctx, age) {
      const picture = await film.picture(age);
      ctx.drawImage(picture, 0, TOP, WIDTH, TALL);
      drawSnow(ctx, picture);
    },
  };
}
