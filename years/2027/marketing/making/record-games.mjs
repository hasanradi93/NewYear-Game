// Films the scenes of the real games that a story needs. They are smooth on every computer, however slow it is.
//
//   npm run dev                                                                 (in another window)
//   node years/2027/marketing/making/record-games.mjs <story> [scene ...]       -> clip/frames/<story>/<scene>/000.jpg ...
//   node years/2027/marketing/making/record-games.mjs <story> --look [scene]    -> clip/frames/<story>/<scene>-look.jpg, one picture per second
//
// The stories are letter, thieves and names. Their scenes are in the folder `filming`.
import { chromium } from 'playwright';
import { filmScene, lookAtScene } from './filming/camera.mjs';

const [story = 'letter', ...wanted] = process.argv.slice(2).filter((word) => !word.startsWith('--'));
const { film } = await import(`./filming/${story}.mjs`);
const work = process.argv.includes('--look') ? lookAtScene : filmScene;

const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
try {
  for (const [name, scene] of Object.entries(film.scenes)) {
    if (wanted.length === 0 || wanted.includes(name)) await work(browser, film, story, name, scene);
  }
} finally {
  await browser.close();
}
