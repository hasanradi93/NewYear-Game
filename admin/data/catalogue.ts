import { editions } from '@shared/configuration/editions';
import type { EditionFacts, Wish } from '@shared/experience/edition';

/** Titles and wishes of every edition, read from the edition folders, so a new year appears here by itself. */
const manifests = import.meta.glob<EditionFacts>('../../years/*/configuration/manifest.ts', { import: 'manifest', eager: true });
const wishFiles = import.meta.glob<Record<string, readonly Wish[]>>('../../years/*/wishes/*.ts');

const facts = new Map(Object.values(manifests).map((manifest) => [manifest.year, manifest]));

export const years: readonly number[] = editions.map((edition) => edition.year).sort((a, b) => b - a);

export const gamesOf = (year: number): { value: string; label: string }[] =>
  (facts.get(year)?.games ?? []).map((game) => ({ value: game.slug, label: game.title }));

export const gameTitle = (year: number, slug: string): string => facts.get(year)?.games.find((game) => game.slug === slug)?.title ?? slug;

const texts = new Map<string, string>();

/** Load the wish texts of a year, to show words instead of numbers. */
export async function loadWishes(year: number): Promise<void> {
  const files = Object.entries(wishFiles).filter(([path]) => path.includes(`/${year}/wishes/`));
  for (const module of await Promise.all(files.map(([, load]) => load()))) {
    for (const list of Object.values(module)) for (const wish of list) texts.set(`${year} ${wish.id}`, wish.text);
  }
}

export const wishText = (year: number, id: string): string => texts.get(`${year} ${id}`) ?? id;
