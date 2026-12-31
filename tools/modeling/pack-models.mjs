// Make exported models small enough for a phone.
// Usage: node tools/modeling/pack-models.mjs <target-folder> <model.glb> [more.glb ...]
// Reads from tools/modeling/out and writes <target-folder>/<model>.glb
import { mkdir, stat } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, quantize, weld } from '@gltf-transform/functions';

const [target, ...files] = process.argv.slice(2);
if (!target || files.length === 0) throw new Error('Usage: node tools/modeling/pack-models.mjs <target-folder> <model.glb> ...');
await mkdir(target, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

for (const file of files) {
  const document = await io.read(resolve('tools/modeling/out', file));
  await document.transform(dedup(), weld(), quantize({ quantizePosition: 13, quantizeNormal: 8, quantizeColor: 8, quantizeTexcoord: 10 }), prune());
  const to = resolve(target, basename(file));
  await io.write(to, document);
  const points = document.getRoot().listAccessors().filter((item) => item.getType() === 'VEC3').reduce((most, item) => most + item.getCount(), 0) / 2;
  console.log(`${basename(file)}  ${Math.round((await stat(to)).size / 1024)} KB  ${Math.round(points)} points`);
}
