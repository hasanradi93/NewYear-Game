export type ImageSet<K extends string> = Record<K, HTMLImageElement>;

const RETRIES = 2;

function loadOnce(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Image failed to load: ${url}`));
    image.src = url;
  });
}

export async function loadImage(url: string): Promise<HTMLImageElement> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      const image = await loadOnce(url);
      await image.decode?.().catch(() => undefined);
      return image;
    } catch (error) {
      if (attempt >= RETRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
    }
  }
}

/** Load a named group of images together. */
export async function loadImages<K extends string>(urls: Record<K, string>): Promise<ImageSet<K>> {
  const names = Object.keys(urls) as K[];
  const images = await Promise.all(names.map((name) => loadImage(urls[name])));
  return Object.fromEntries(names.map((name, index) => [name, images[index]])) as ImageSet<K>;
}
