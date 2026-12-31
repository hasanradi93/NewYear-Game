/** What the website remembers about its own files. The list is published together with them. */
export interface FileList {
  /** The files of the newest version. */
  readonly newest: readonly string[];
  /** Files of earlier versions, with the moment they left the newest version (milliseconds). */
  readonly older: Readonly<Record<string, number>>;
}

/** Long enough for a tab that stays open over the holidays. */
export const KEEP = 3 * 24 * 60 * 60 * 1000;

/** Only plain file names. The list comes from the internet, so a path in it is never followed. */
const isFileName = (name: unknown): name is string => typeof name === 'string' && /^\w[\w-]*(\.[\w-]+)+$/.test(name);

/** The next list: everything just built, and the files of earlier versions that are still young enough. */
export function planFiles(live: FileList, built: readonly string[], now: number): FileList {
  const fresh = new Set(built);
  const older: Record<string, number> = {};
  for (const [name, left] of Object.entries(live.older)) if (isFileName(name) && now - left < KEEP) older[name] = left;
  for (const name of live.newest) if (isFileName(name)) older[name] = now;
  for (const name of fresh) delete older[name];
  return { newest: [...fresh].sort(), older };
}
