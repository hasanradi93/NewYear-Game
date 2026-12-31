import { siteBasePath, siteUrl } from '../configuration/brand';
import { cleanName } from '../security/sanitize';

/** Names that make a greeting personal. They stay in the link after "#", so no server ever receives them. */
export interface Names {
  readonly to: string;
  readonly from: string;
}

const nobody: Names = { to: '', from: '' };

export const isNamed = (names: Names): boolean => names.to !== '' || names.from !== '';

export function readNames(hash: string): Names {
  const values = new URLSearchParams(hash.replace(/^#/, ''));
  return { to: cleanName(values.get('to')), from: cleanName(values.get('from')) };
}

function withNames(url: string, names: Names): string {
  const values = new URLSearchParams();
  if (names.to) values.set('to', names.to);
  if (names.from) values.set('from', names.from);
  const text = values.toString();
  return text ? `${url}#${text}` : url;
}

/**
 * The front door "/" always opens the current year. Its address then gets the year as well, so that a link copied from the
 * browser still opens the same letter when the front door belongs to a later year.
 */
export const lastingPath = (path: string, year: number): string =>
  path === siteBasePath || path === `${siteBasePath}index.html` ? `${siteBasePath}${year}/` : path;

export const editionLink = (year: number, names: Names = nobody): string => withNames(`${siteUrl}${year}/`, names);

export const gameLink = (year: number, slug: string, names: Names = nobody): string =>
  withNames(`${siteUrl}${year}/${slug}/`, names);
