// Small helper for looking at the platform the way a player would.
// It drives the Chrome that is already installed, with real graphics.
import { mkdir, rmdir, stat } from 'node:fs/promises';
import { chromium } from '@playwright/test';

export const BASE = process.env.NYG_BASE ?? 'http://127.0.0.1:5270/NewYear-Game/';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const PIXEL = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';

export const devices = {
  phone: { viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: PIXEL },
  iphone: { viewport: { width: 390, height: 664 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: IPHONE },
  small: { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: PIXEL },
  landscape: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: PIXEL },
  tablet: { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: PIXEL },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
};

const SLOTS = 2;
const STALE_MS = 150_000;

/** At most two test browsers run at once, so the computer stays usable. Others wait here. */
async function takeSlot() {
  await mkdir('testing/tmp', { recursive: true });
  for (;;) {
    for (let slot = 0; slot < SLOTS; slot += 1) {
      const folder = `testing/tmp/.slot-${slot}`;
      const age = await stat(folder).then((info) => Date.now() - info.mtimeMs, () => 0);
      if (age > STALE_MS) await rmdir(folder).catch(() => undefined);
      const taken = await mkdir(folder).then(() => true, () => false);
      if (taken) return () => rmdir(folder).catch(() => undefined);
    }
    await new Promise((resolve) => setTimeout(resolve, 700));
  }
}

/**
 * Open a path in a fresh browser.
 * Returns { page, shot, problems, sent, close }. `problems` collects console errors and failed requests.
 * Statistics are answered here and collected in `sent`; only `{ live: true }` reaches the real database.
 */
export async function open(path = '2027/', device = 'phone', { live = false, ...context } = {}) {
  const freeSlot = await takeSlot();
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  const session = await browser.newContext({ ...devices[device], ...context });
  const page = await session.newPage();
  page.setDefaultTimeout(9000);
  const problems = [];
  const sent = [];
  if (!live) {
    await session.route('https://firestore.googleapis.com/**', (route) => {
      sent.push(route.request().postDataJSON());
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
    });
  }
  page.on('console', (message) => ['error', 'warning'].includes(message.type()) && problems.push(`${message.type()}: ${message.text()}`));
  page.on('pageerror', (error) => problems.push(`crash: ${error.message}`));
  page.on('requestfailed', (request) => problems.push(`request: ${request.url()} ${request.failure()?.errorText}`));
  const close = () => browser.close().finally(freeSlot);
  await page.goto(new URL(path, BASE).href, { waitUntil: 'load' }).catch((error) => close().then(() => { throw error; }));
  return {
    page,
    problems,
    sent,
    shot: (name) => page.screenshot({ path: `testing/tmp/${name}.jpg`, type: 'jpeg', quality: 72, scale: 'css' }),
    close,
  };
}

/** Press something that keeps moving, such as the floating envelope. */
export async function press(page, selector) {
  await page.waitForSelector(selector);
  await page.locator(selector).first().click({ force: true });
}

/** Break the seal and press Play. Resolves when the game is running. */
export async function startGame(page) {
  await press(page, '.seal');
  await page.waitForSelector('.ticket__play');
  await page.waitForTimeout(500);
  await press(page, '.ticket__play');
  await page.waitForSelector('.app[data-stage="playing"]', { timeout: 20000 });
}
