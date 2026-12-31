import { currentYear } from '../../shared/configuration/editions.ts';
import type { EditionFacts, GameFacts } from '../../shared/experience/edition.ts';

/** Tests and tools look at the current edition. NYG_YEAR=2027 lets them look at an older one. */
export const year = Number(process.env.NYG_YEAR ?? currentYear);

export const readManifest = async (of: number): Promise<EditionFacts> =>
  ((await import(`../../years/${of}/configuration/manifest.ts`)) as { manifest: EditionFacts }).manifest;

export const manifest = await readManifest(year);
export const games: readonly GameFacts[] = manifest.games;
export const slugs = games.map((game) => game.slug);

/** Tests of the journey itself take a game that runs in every browser, also without 3D graphics. */
export const lightGame: GameFacts = games.findLast((game) => !game.needs3d) ?? games[0]!;

/** The automatic player that wins this game with real touches. */
export const playerFile = (slug: string): URL => new URL(`../../years/${year}/tests/players/${slug}.mjs`, import.meta.url);
