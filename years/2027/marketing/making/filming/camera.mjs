// Opens a game in a real browser and films it one picture at a time: the clock of the page stands still between two pictures.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { takeHand } from '../../../../../testing/tools/finger.mjs';
import { openLetter, pressPlay, startGame } from '../../../../../testing/tools/journey.mjs';

const RATE = 30;
const STEP = 1000 / RATE;
const FRAMES = 'years/2027/marketing/clip/frames';
/** The overview of a scene: one picture per second. */
const LOOK = { seconds: 48, columns: 12, width: 200 };

const site = process.env.NYG_SITE ?? 'http://127.0.0.1:5270/NewYear-Game/';

/** Stops the clock of the page `settle` milliseconds from now. A busy computer may need a little longer to do it. */
async function stopClock(page, settle) {
  for (let wait = settle; ; wait += 60) {
    const stopped = await page.clock.pauseAt(await page.evaluate((ms) => Date.now() + ms, wait)).then(() => true, () => false);
    if (stopped) return;
    if (wait > settle + 2000) throw new Error('The clock of the page cannot be stopped');
  }
}

/** Presses Play while the clock stands still, and lets time pass in tiny steps until the very first moment of the game. */
async function startExactly(page) {
  await openLetter(page);
  await stopClock(page, 50);
  const pressed = pressPlay(page);
  for (let steps = 0; (await page.evaluate(() => window.__game?.inspect()?.phase)) !== 'play'; steps += 1) {
    if (steps > 900) throw new Error('The game does not start');
    await page.clock.runFor(16);
    await new Promise((resolve) => setTimeout(resolve, 15));
  }
  await pressed;
}

/** The buttons of the website are not part of the film. */
const HIDDEN = '.hud, .studio, .sound-switch, .view--leaving { visibility: hidden !important; }';

/**
 * @returns the running game, with a stopped clock. `settle` is the time after its start, in milliseconds.
 * With `exact` the clock stops at the very first moment. That works for games with a phase called "play".
 * `changes` are small changes to the code of the game that exist only while it is filmed: { file, from, to }.
 */
async function openGame(browser, { size, sharpness = 1 }, { game, seed, zoom = 1, settle = 1500, exact = false, changes = [] }) {
  const context = await browser.newContext({ viewport: size, deviceScaleFactor: sharpness * zoom, hasTouch: true, bypassCSP: true });
  const page = await context.newPage();
  await page.route('https://firestore.googleapis.com/**', (route) => route.fulfill({ status: 200, body: '{}' }));
  for (const { file, from, to } of changes) {
    await page.route(`**/${file}*`, async (route) => {
      const response = await route.fetch();
      const code = await response.text();
      if (!code.includes(from)) throw new Error(`${file} does not contain "${from}" any more`);
      await route.fulfill({ response, body: code.replace(from, to) });
    });
  }
  await page.clock.install();
  await page.goto(`${site}2027/${game}/?qa=1&seed=${seed}&quality=high`, { timeout: 90_000 });
  if (exact) await startExactly(page);
  else await startGame(page);
  await page.addStyleTag({ content: HIDDEN });
  if (!exact) await stopClock(page, settle);
  return { context, page };
}

/**
 * Films one scene. Without `direct` the automatic player of the tests plays, and `from` says when the film begins.
 * With `direct` a script holds the finger, so every movement takes exactly as many pictures as it should.
 */
export async function filmScene(browser, film, story, name, scene) {
  const size = scene.size ?? film.size;
  const { from = 0, pictures = 0, zoom = 1, at: [across, down] = [0.5, 0.5], direct } = scene;
  const { context, page } = await openGame(browser, { ...film, size }, scene);
  const [width, height] = [size.width / zoom, size.height / zoom];
  const clip = { x: (size.width - width) * across, y: (size.height - height) * down, width, height };
  let folder = '';
  let rolling = false;
  let count = 0;

  /** Starts the camera, or stops it with `false`. With a name the pictures go into a folder of their own. */
  const roll = (into = name) => {
    rolling = into !== false;
    if (!rolling || folder === `${FRAMES}/${story}/${into}`) return;
    folder = `${FRAMES}/${story}/${into}`;
    count = 0;
    rmSync(folder, { recursive: true, force: true });
    mkdirSync(folder, { recursive: true });
  };
  /**
   * Lets time pass. While the camera rolls, every step becomes a picture. `each` gets the progress from 0 to 1.
   * With a `speed` above 1 the game runs faster in the film.
   */
  const frames = async (steps, each, speed = 1) => {
    for (let index = 1; index <= steps; index += 1) {
      await each?.(index / steps);
      await page.clock.runFor(STEP * speed);
      if (!rolling) continue;
      writeFileSync(`${folder}/${String(count).padStart(3, '0')}.jpg`, await page.screenshot({ type: 'jpeg', quality: 93, clip }));
      count += 1;
    }
  };

  if (direct) {
    await direct({ page, hand: await takeHand(page), view: size, frames, roll, state: () => page.evaluate(() => window.__game?.inspect() ?? null) });
  } else {
    const { play } = await import(`../../../tests/players/${scene.game}.mjs`);
    // The player goes on in the background. It may stop with an error when the page is closed at the end.
    play(page).catch(() => undefined);
    await frames(Math.round(from * RATE));
    roll();
    await frames(pictures);
  }
  await context.close();
  console.log(`${story}/${name}: ready`);
}

/** All seconds of a game on one sheet, from left to right, to choose the best moment. */
export async function lookAtScene(browser, film, story, name, scene) {
  const size = scene.size ?? film.size;
  const { context, page } = await openGame(browser, { ...film, size }, scene);
  const { play } = await import(`../../../tests/players/${scene.game}.mjs`);
  play(page).catch(() => undefined);
  const { seconds, columns, width } = LOOK;
  const height = Math.round((width * size.height) / size.width);
  const parts = [];
  for (let second = 0; second < seconds; second += 1) {
    for (let index = 0; index < RATE; index += 1) await page.clock.runFor(STEP);
    const input = await sharp(await page.screenshot({ type: 'jpeg', quality: 80 })).resize(width, height).toBuffer();
    parts.push({ input, left: (second % columns) * width, top: Math.floor(second / columns) * height });
  }
  await context.close();
  mkdirSync(`${FRAMES}/${story}`, { recursive: true });
  const sheet = sharp({ create: { width: columns * width, height: Math.ceil(seconds / columns) * height, channels: 3, background: '#000' } });
  await sheet.composite(parts).jpeg({ quality: 82 }).toFile(`${FRAMES}/${story}/${name}-look.jpg`);
  console.log(`${story}/${name}: the overview is ready`);
}
