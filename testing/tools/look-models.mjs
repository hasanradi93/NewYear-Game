// See game models without starting a game.
// Usage: node testing/tools/look-models.mjs <name> <model.glb> [more.glb ...]   (paths from the project root)
// Saves testing/tmp/<name>.jpg
import { open } from './browser.mjs';

const [name, ...files] = process.argv.slice(2);
const models = files.map((file) => `/NewYear-Game/${file}`).join(',');
const { page, shot, problems, close } = await open(`testing/tools/model-view.html?models=${encodeURIComponent(models)}`, 'desktop');
await page.waitForFunction(() => document.title === 'ready');
await shot(name);
console.log(problems.join('\n') || `testing/tmp/${name}.jpg`);
await close();
