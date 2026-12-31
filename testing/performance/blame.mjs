// Which code blocks the page? Prints what the longest tasks of a game spent their time on.
//   node testing/performance/blame.mjs <slug> [seconds of play] [slowdown]
import { open, openLetter, press } from '../tools/browser.mjs';
import { lightGame, year } from '../tools/edition.ts';

const [slug = lightGame.slug, seconds = '6', slow = '4'] = process.argv.slice(2);
const { page, close } = await open(`${year}/${slug}/?qa=1&seed=2027`, 'phone', { before: (tab) => tab.setDefaultTimeout(60_000) });
const devtools = await page.context().newCDPSession(page);
await devtools.send('Emulation.setCPUThrottlingRate', { rate: Number(slow) });
await openLetter(page);
await devtools.send('Profiler.enable');
await devtools.send('Profiler.setSamplingInterval', { interval: 500 });
await devtools.send('Profiler.start');
await press(page, '.ticket__play');
await page.waitForSelector('.app[data-stage="playing"]');
await page.waitForTimeout(Number(seconds) * 1000);
const { profile } = await devtools.send('Profiler.stop');
await close();

const nodes = new Map(profile.nodes.map((node) => [node.id, node]));
for (const node of profile.nodes) for (const child of node.children ?? []) nodes.get(child).parent = node.id;
const quiet = new Set(['(idle)', '(program)', '(garbage collector)']);
const nameOf = ({ callFrame }) => `${callFrame.functionName || 'nameless'} ${callFrame.url.split('/').slice(-2).join('/').split('?')[0]}:${callFrame.lineNumber + 1}`;

/** A task is a run of samples without a rest. */
const tasks = [];
let task = null;
let now = 0;
profile.samples.forEach((id, index) => {
  const ms = profile.timeDeltas[index] / 1000;
  now += ms;
  const node = nodes.get(id);
  if (node.callFrame.functionName === '(idle)' || node.callFrame.functionName === '(program)') { task = null; return; }
  if (!task) tasks.push(task = { at: now, ms: 0, own: new Map(), all: new Map() });
  task.ms += ms;
  const add = (map, name) => map.set(name, (map.get(name) ?? 0) + ms);
  if (!quiet.has(node.callFrame.functionName)) add(task.own, nameOf(node)); else add(task.own, node.callFrame.functionName);
  const seen = new Set();
  for (let step = node; step; step = nodes.get(step.parent)) { const name = nameOf(step); if (!seen.has(name) && step.parent) add(task.all, name); seen.add(name); }
});
const top = (map, count) => [...map].sort((a, b) => b[1] - a[1]).slice(0, count).map(([name, ms]) => `${Math.round(ms)} ${name}`).join('\n      ');
for (const entry of tasks.sort((a, b) => b.ms - a.ms).slice(0, 7)) console.log(`${Math.round(entry.ms)} ms, ${Math.round(entry.at)} ms after Play\n   own time:\n      ${top(entry.own, 5)}\n   called from:\n      ${top(entry.all, 9)}`);
