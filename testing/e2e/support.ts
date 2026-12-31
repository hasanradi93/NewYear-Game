import { expect, test as base, type Page } from '@playwright/test';
import { games, lightGame, year } from '../tools/edition';

export { expect, games, lightGame, year };
/** The link of the game that most tests of the journey use, as a test visit. */
export const LIGHT = `${year}/${lightGame.slug}/?qa=1&quality=low`;

/** One change that the website sent to the database, in a readable form. */
export interface SentWrite {
  kind: string;
  fields: Record<string, string>;
}

export interface Visit {
  /** Everything the website sent to the database. It is answered here. Only the last words of a closing page can slip through, marked as a test. */
  readonly sent: SentWrite[];
  /** Errors and warnings of the page. A test fails when there are any at the end. */
  readonly problems: string[];
}

/**
 * Messages that say nothing about our website: browsers without a graphics card, Firefox and its note about the picture for
 * the other screen direction or about the test tool's own script, and Google's sign-in, which refuses to work on a local address.
 */
const HARMLESS = [
  /software WebGL|SwiftShader|GPU stall|GL Driver Message|WebGL warning|Failed to create WebGL context|AudioContext/i,
  /preloaded using link preload|Preload of .* was ignored|Layout was forced .*debugger eval code/i,
  /current domain is not authorized for OAuth|API key not valid|A network error \(such as timeout|status of 400/i,
];

interface RestWrite {
  update: { name: string; fields: Record<string, Record<string, string>> };
}

const readable = (write: RestWrite): SentWrite => ({
  kind: write.update.name.split('/').at(-2) ?? '',
  fields: Object.fromEntries(Object.entries(write.update.fields).map(([name, value]) => [name, String(Object.values(value)[0])])),
});

export const test = base.extend<{ visit: Visit }>({
  visit: [
    async ({ context, page }, use) => {
      const visit: Visit = { sent: [], problems: [] };
      const report = (text: string): void => {
        if (!HARMLESS.some((known) => known.test(text))) visit.problems.push(text);
      };
      await context.route('https://firestore.googleapis.com/**', (route) => {
        const body = route.request().postDataJSON() as { writes?: RestWrite[] } | null;
        visit.sent.push(...(body?.writes ?? []).map(readable));
        return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
      });
      page.on('console', (message) => ['error', 'warning'].includes(message.type()) && report(`${message.type()}: ${message.text()}`));
      page.on('pageerror', (error) => report(`crash: ${error.message}`));
      await use(visit);
      expect(visit.problems, 'messages in the browser console').toEqual([]);
    },
    { auto: true },
  ],
});

/** The newest value of a field in the statistics of a game. */
export const latest = (visit: Visit, kind: string, field: string): string | undefined =>
  visit.sent.filter((write) => write.kind === kind && field in write.fields).at(-1)?.fields[field];

/** Buttons that open a new window, such as WhatsApp. Returns the address instead of opening it. */
export async function addressOf(page: Page, press: () => Promise<void>): Promise<string> {
  await page.evaluate(() => {
    window.open = (url) => {
      document.documentElement.dataset.opened = String(url);
      return null;
    };
  });
  await press();
  return (await page.evaluate(() => document.documentElement.dataset.opened)) ?? '';
}
