// Turn full-size renders into light web images.
// Usage: node tools/art/publish.mjs <recipe.json>
// Recipe: [{ "from": "render.png", "to": "years/<year>/assets/x.webp", "crop": [left, top, width, height], "width": 1000, "quality": 74 }]
// `"lossless": true` keeps every value, for pictures that are measurements such as depth maps.
// Crop values are fractions of the source, so a recipe also works with preview renders.
import { mkdir, readFile, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import sharp from 'sharp';

const recipePath = process.argv[2];
if (!recipePath) throw new Error('Give the path of a recipe file');
const recipe = JSON.parse(await readFile(recipePath, 'utf8'));

await Promise.all(
  recipe.map(async (item) => {
    const source = sharp(resolve('tools/modeling/out', item.from));
    const { width = 0, height = 0 } = await source.metadata();
    let image = source;
    if (item.trim) image = image.trim({ threshold: 2 });
    if (item.crop) {
      const [left, top, w, h] = item.crop;
      image = image.extract({
        left: Math.round(left * width),
        top: Math.round(top * height),
        width: Math.min(width, Math.round(w * width)),
        height: Math.min(height, Math.round(h * height)),
      });
    }
    if (item.width) image = image.resize({ width: item.width, height: item.height, fit: 'cover' });
    await mkdir(dirname(item.to), { recursive: true });
    const quality = item.quality ?? 76;
    if (item.to.endsWith('.webp')) image = image.webp({ quality, effort: 6, alphaQuality: 90, lossless: item.lossless === true });
    else if (item.to.endsWith('.jpg')) image = image.flatten({ background: '#14245a' }).jpeg({ quality, mozjpeg: true });
    else image = image.png({ compressionLevel: 9, palette: true });
    await image.toFile(item.to);
    console.log(`${item.to}  ${Math.round((await stat(item.to)).size / 1024)} KB`);
  }),
);
