// Pack cut-out renders into one light picture plus a small list of positions.
// Usage: node tools/art/pack-sprites.mjs <recipe.json>
// Recipe: { "prefix": "snowman", "to": "years/<year>/games/x/assets/snowman", "scale": 0.5, "quality": 80, "width": 1024,
//           "only": ["head"], "sizes": { "head": 0.75 } }
// Reads tools/modeling/out/<prefix>_<name>.png and <prefix>_anchors.json, writes <to>.webp and <to>.json
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import sharp from 'sharp';

const recipePath = process.argv[2];
if (!recipePath) throw new Error('Give the path of a recipe file');
const recipes = [JSON.parse(await readFile(recipePath, 'utf8'))].flat();
const OUT = 'tools/modeling/out';
const GAP = 3;

/** Cut away the empty border and remember where the anchor went. */
async function prepare(recipe, name, anchor) {
  const scale = (recipe.scale ?? 1) * (recipe.sizes?.[name] ?? 1);
  const resized = await sharp(`${OUT}/${recipe.prefix}_${name}.png`)
    .resize({ width: Math.max(1, Math.round(anchor.width * scale)) })
    .png()
    .toBuffer();
  const { data, info } = await sharp(resized).trim({ background: '#00000000', threshold: 3 }).png().toBuffer({ resolveWithObject: true });
  return {
    name,
    data,
    width: info.width,
    height: info.height,
    anchorX: Math.round(anchor.x * scale + (info.trimOffsetLeft ?? 0)),
    anchorY: Math.round(anchor.y * scale + (info.trimOffsetTop ?? 0)),
    detail: recipe.sizes?.[name] ?? 1,
  };
}

/** Simple shelves: tallest pictures first. */
function arrange(sprites, width) {
  let x = 0;
  let y = 0;
  let shelf = 0;
  for (const sprite of [...sprites].sort((a, b) => b.height - a.height)) {
    if (x + sprite.width > width) {
      x = 0;
      y += shelf + GAP;
      shelf = 0;
    }
    Object.assign(sprite, { left: x, top: y });
    x += sprite.width + GAP;
    shelf = Math.max(shelf, sprite.height);
  }
  return y + shelf;
}

for (const recipe of recipes) {
  const anchors = JSON.parse(await readFile(`${OUT}/${recipe.prefix}_anchors.json`, 'utf8'));
  const names = recipe.only ?? Object.keys(anchors);
  const sprites = await Promise.all(names.map((name) => prepare(recipe, name, anchors[name])));
  const width = Math.max(recipe.width ?? 1024, ...sprites.map((sprite) => sprite.width));
  const height = arrange(sprites, width);
  await mkdir(dirname(recipe.to), { recursive: true });
  await sharp({ create: { width, height, channels: 4, background: '#00000000' } })
    .composite(sprites.map((sprite) => ({ input: sprite.data, left: sprite.left, top: sprite.top })))
    .webp({ quality: recipe.quality ?? 80, alphaQuality: 88, effort: 6 })
    .toFile(`${recipe.to}.webp`);
  const frames = Object.fromEntries(
    sprites.map((s) => [s.name, [s.left, s.top, s.width, s.height, s.anchorX, s.anchorY, ...(s.detail === 1 ? [] : [s.detail])]]),
  );
  await writeFile(`${recipe.to}.json`, `${JSON.stringify(frames)}\n`);
  console.log(`${recipe.to}.webp  ${width}x${height}  ${Math.round((await stat(`${recipe.to}.webp`)).size / 1024)} KB  ${sprites.length} pictures`);
}
