import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { siteBasePath } from './shared/configuration/brand.ts';
import { publishedEditions } from './shared/configuration/editions.ts';
import { editionFolder, editionPages, readEditions } from './tools/vite/edition-pages.ts';

/** Every published year in shared/configuration/editions.ts is built from its folder years/<year>/. */
const editions = await readEditions(publishedEditions.map(({ year }) => year));
const pages = [...editions.map(({ year }) => `${editionFolder(year)}/index.html`), 'admin/index.html', 'privacy/index.html', '404.html'];

export default defineConfig({
  base: siteBasePath,
  appType: 'mpa',
  resolve: { alias: { '@shared': fileURLToPath(new URL('./shared', import.meta.url)) } },
  plugins: [editionPages(editions)],
  server: {
    port: 5270,
    strictPort: true,
    // NYG_STEADY=1 stops automatic page reloads, so an edit never interrupts a running browser test.
    hmr: process.env.NYG_STEADY !== '1',
    watch: { ignored: ['**/tools/vendor/**', '**/tools/modeling/**', '**/testing/**'] },
  },
  optimizeDeps: {
    include: ['three', 'three/examples/jsm/loaders/GLTFLoader.js', 'three/examples/jsm/utils/BufferGeometryUtils.js', 'three/examples/jsm/utils/SkeletonUtils.js'],
  },
  preview: { port: 5271, strictPort: true },
  build: {
    target: ['es2020', 'chrome87', 'safari14', 'firefox85'],
    assetsInlineLimit: 2048,
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: pages },
  },
});
