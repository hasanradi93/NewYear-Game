import { easeInOut, easeOut } from '@shared/animations/easing';
import { loadImage } from '@shared/game-engine/images';
import { lerp } from '@shared/utilities/math';
import gigglePicture from '../../assets/mouse-giggle.webp';
import { openFilm, type Film } from '../../painting/film';
import { drawFlash } from '../../painting/flash';
import { COLOUR, part, spring, type Ctx } from '../../painting/paint';
import { drawSignature } from '../../painting/signature';
import { drawSnow } from '../../painting/snow';
import { drawWords } from '../../painting/words';
import { WIDTH } from '../../timeline';
import type { Draw, Story } from '../story';
import { drawPicture, type Look } from './look';
import { drawHill } from './hill';
import { beat, START } from './plan';
import { createSign } from './sign';
import { drawParty } from './sky';
import { song } from './song';
import { cues } from './sounds';

/** The whole square, 1080 x 1330 points. Its ground meets the snow in front of us. */
const SQUARE: Look = { x: 540, y: 1330, toY: 1500, zoom: 1 };
/** Close to the golden seven on the tower, where the thief jumps up. */
const TOWER: Look = { x: 590, y: 830, toY: 960, zoom: 1.6 };
/** Close to the street lamp that is a seven. */
const LAMP: Look = { x: 788, y: 983, toX: 640, toY: 1010, zoom: 1.7 };
/** A little closer to the party. */
const PARTY: Look = { x: 540, y: 800, toY: 940, zoom: 1.1 };

/** The camera moves from one look to another. */
function travel(from: Look, to: Look, way: number): Look {
  const mix = (a = WIDTH / 2, b = WIDTH / 2): number => lerp(a, b, easeInOut(way));
  return { x: mix(from.x, to.x), y: mix(from.y, to.y), toX: mix(from.toX, to.toX), toY: mix(from.toY, to.toY), zoom: mix(from.zoom, to.zoom) };
}

/** One find: which picture the shot begins with, and where the hidden number is in the film. */
interface Shot {
  film: Film;
  at: number;
  seconds: number;
  from: number;
  x: number;
  y: number;
}

/** The camera comes closer while the thing turns into gold. */
function drawShot(ctx: Ctx, picture: ImageBitmap, { at, seconds, x, y }: Shot, t: number): void {
  const near = easeInOut(part(t - at, 0, seconds));
  drawPicture(ctx, picture, { x, y, toX: lerp(x, WIDTH / 2, 0.35 + near * 0.65), toY: 1040, zoom: lerp(1.12, 1.42, near) });
}

/** The camera comes a little closer during the whole party. */
const party = (t: number): Look => travel(SQUARE, PARTY, part(t, START.midnight, START.end + 3));

/** A dark veil at the top, so that the words can be read in front of roofs and mountains. */
function drawVeil(ctx: Ctx, strength: number): void {
  const veil = ctx.createLinearGradient(0, 0, 0, 860);
  veil.addColorStop(0, `rgba(12, 22, 78, ${0.85 * strength})`);
  veil.addColorStop(0.6, `rgba(12, 22, 78, ${0.62 * strength})`);
  veil.addColorStop(1, 'rgba(12, 22, 78, 0)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, WIDTH, 860);
}

/** One of the thieves giggles in front of us and hands the game over. */
function drawThief(ctx: Ctx, thief: HTMLImageElement, age: number): void {
  if (age <= 0) return;
  const jump = spring(age, 10, 0.5);
  const giggle = Math.sin(age * 24) * 0.02 * part(age, 0.5, 0.7);
  ctx.save();
  ctx.translate(948, 1424 + (1 - jump) * 420);
  ctx.rotate(giggle);
  ctx.scale(0.6, 0.6 * (1 + Math.abs(giggle)));
  ctx.drawImage(thief, -thief.naturalWidth / 2, -thief.naturalHeight);
  ctx.restore();
}

async function prepare(): Promise<Draw> {
  const [theft, midnight] = [openFilm('thieves', 'theft'), openFilm('thieves', 'midnight')];
  const [sign, thief] = await Promise.all([createSign(), loadImage(gigglePicture)]);
  const shots: Shot[] = [
    { film: openFilm('thieves', 'swan'), at: START.swan, seconds: beat(3), from: -6, x: 545, y: 1455 },
    { film: openFilm('thieves', 'doughnut'), at: START.doughnut, seconds: beat(2), from: 12, x: 540, y: 1290 },
    { film: openFilm('thieves', 'sledge'), at: START.sledge, seconds: beat(2), from: 12, x: 915, y: 1530 },
  ];

  return async (ctx, t) => {
    const shot = shots.findLast(({ at }) => t >= at);
    if (t < START.swan) drawPicture(ctx, await theft.picture(t), travel(TOWER, SQUARE, part(t, 0.75, 1.5)));
    else if (t < START.last) drawShot(ctx, await shot!.film.picture(t - shot!.at, shot!.from), shot!, t);
    else if (t < START.midnight) drawPicture(ctx, await midnight.picture(t - START.last, 10), travel(LAMP, SQUARE, part(t - START.last, 0.85, 1.65)));
    else drawPicture(ctx, await midnight.picture(t - START.last, 10), party(t));
    if (t < START.last) drawVeil(ctx, t < START.swan ? 0.7 : 1);
    drawHill(ctx);
    if (t >= START.midnight) drawParty(ctx, t - START.midnight, party(t));
    drawSnow(ctx, t, 0.75);
    sign.draw(ctx, t);

    const stolen = beat(1.75);
    drawWords(ctx, { text: 'Oh no!', y: 372, size: 150, age: t - 0.1, left: stolen - 0.06 - t });
    drawWords(ctx, { text: 'Somebody stole\nthe New Year!', y: 330, size: 112, age: t - stolen, left: START.swan - 0.05 - t });
    drawWords(ctx, { text: 'Can you find it\nbefore midnight?', y: 582, size: 106, age: t - START.swan - 0.15, left: START.last - 0.1 - t });
    drawWords(ctx, { text: 'Quick! The last one!', y: 360, size: 104, age: t - START.last - 0.06, left: beat(15) - t });
    drawWords(ctx, { text: 'Happy New Year!', y: 372, size: 116, age: t - START.midnight - 0.05, colour: '#fff4d6', pace: 0.12 });
    drawThief(ctx, thief, t - START.turn);
    drawWords(ctx, { text: 'Now it’s your turn!', y: 1430, size: 84, x: 440, age: t - START.turn - 0.1, colour: COLOUR.berry, plain: true });
    drawSignature(ctx, easeOut(part(t - START.turn - beat(1), 0, 0.5)), 1640);

    for (const cut of [START.swan, START.doughnut, START.sledge, START.last]) drawFlash(ctx, t - cut, 0.45);
    drawFlash(ctx, t - START.midnight);
  };
}

/** Story 2: mice have stolen the year from the clock tower. Who finds it before midnight? */
export const story: Story = { poster: 13.2, song, cues, prepare };
