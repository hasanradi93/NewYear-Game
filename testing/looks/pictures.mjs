// Puts pictures side by side, to see many moments at a glance.
// Usage: node testing/looks/pictures.mjs <out.jpg> <height> <a.jpg> <b.jpg> ...
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const WIDTH = 2000;
const GAP = 6;

/** `pictures` are files or screenshots in memory. They fill one row after the other. */
export async function sideBySide(pictures, file, height = 460) {
  const cells = await Promise.all(pictures.map((picture) => sharp(picture).resize({ height, width: WIDTH, fit: 'inside' }).toBuffer({ resolveWithObject: true })));
  const placed = [];
  let x = 0;
  let y = 0;
  for (const { data, info } of cells) {
    if (x > 0 && x + info.width > WIDTH) {
      x = 0;
      y += height + GAP;
    }
    placed.push({ input: data, left: x, top: y });
    x += info.width + GAP;
  }
  const width = y > 0 ? WIDTH : Math.max(1, x);
  await sharp({ create: { width, height: y + height, channels: 3, background: '#777777' } }).composite(placed).jpeg({ quality: 85 }).toFile(file);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [out, height, ...files] = process.argv.slice(2);
  if (files.length === 0) throw new Error('Usage: node testing/looks/pictures.mjs <out.jpg> <height> <a.jpg> <b.jpg> ...');
  await sideBySide(files, out, Number(height));
}
