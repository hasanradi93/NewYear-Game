/** The list of annual editions. Adding a year starts here (see documentation/guides/ADD-A-NEW-YEAR.md). */
export interface EditionEntry {
  readonly year: number;
  readonly name: string;
  readonly published: boolean;
}

/** The edition shown at the main address. */
export const currentYear = 2027;

export const editions: readonly EditionEntry[] = [
  { year: 2027, name: 'The Winter Post', published: true },
];

export const publishedEditions = editions.filter((edition) => edition.published);
