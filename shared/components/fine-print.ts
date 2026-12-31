import { publishedEditions } from '../configuration/editions';
import { el } from '../utilities/dom';

/** Small links that are always there but never in the way: privacy, and earlier years once there are any. */
export function finePrint(): HTMLElement {
  const home = import.meta.env.BASE_URL;
  const years = publishedEditions.length > 1 ? publishedEditions : [];
  return el(
    'nav',
    { class: 'fine-print', 'aria-label': 'More' },
    el('a', { href: `${home}privacy/` }, 'Privacy'),
    ...years.map(({ year }) => el('a', { href: `${home}${year}/`, 'aria-label': `Open the ${year} edition` }, String(year))),
  );
}
