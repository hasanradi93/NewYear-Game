import { currentYear } from '../configuration/editions';

/** The page for addresses that do not exist. A future year gets a kinder answer. */
const year = Number(/\/(20\d\d)(?:\/|$)/.exec(window.location.pathname)?.[1]);

if (year > currentYear) {
  const title = document.getElementById('title');
  const text = document.getElementById('text');
  if (title) title.textContent = `The ${year} letter is still being written`;
  if (text) text.textContent = `Come back when ${year} is near. Until then, the ${currentYear} letter is waiting for you.`;
}
