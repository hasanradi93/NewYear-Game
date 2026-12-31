// Checks that the dashboard is closed to visitors and that Google's sign-in window opens on the published website.
// Usage: node testing/live/sign-in-window.mjs [website]
process.env.NYG_BASE = process.argv[2] ?? 'https://hasanradi93.github.io/NewYear-Game/';
const { open } = await import('../tools/browser.mjs');
const { page, problems, shot, close } = await open('admin/', 'desktop', { live: true });
const button = page.getByRole('button', { name: /google/i });
await button.waitFor();
const [popup] = await Promise.all([page.waitForEvent('popup', { timeout: 20000 }), button.click()]);
await popup.waitForURL(/accounts\.google\.com/, { timeout: 25000 }).catch(() => undefined);
console.log({ window: new URL(popup.url()).host, title: await popup.title(), text: (await popup.evaluate(() => document.body.innerText).catch(() => '')).replace(/\s+/g, ' ').slice(0, 160), problems });
await shot('live-admin');
await close();
