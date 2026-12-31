/** Films of the real games, made by record-games.mjs: 30 pictures for every second. */
const RATE = 30;

export interface Film {
  /** The picture that belongs to `age`, in seconds after picture number `from`. It is loaded only when it is needed. */
  picture(age: number, from?: number): Promise<ImageBitmap>;
}

const found = import.meta.glob<string>('../frames/*/*/*.jpg', { import: 'default', query: '?url' });

/** `scene` is one of the folders that record-games.mjs has filled for this story. */
export function openFilm(story: string, scene: string): Film {
  const paths = Object.keys(found).filter((path) => path.includes(`/${story}/${scene}/`)).sort();
  if (paths.length === 0) throw new Error(`Film "${scene}" is missing: node years/2027/marketing/making/record-games.mjs ${story}`);
  let shown: { index: number; picture: ImageBitmap } | null = null;

  return {
    async picture(age, from = 0) {
      const index = Math.min(paths.length - 1, Math.max(0, from + Math.floor(age * RATE + 0.001)));
      if (shown?.index === index) return shown.picture;
      const file = await fetch(await found[paths[index]!]!());
      const picture = await createImageBitmap(await file.blob());
      shown?.picture.close();
      shown = { index, picture };
      return picture;
    },
  };
}
