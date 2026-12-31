import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { manifest as edition2027 } from './2027/configuration/manifest.ts';
import { siteBasePath } from './shared/configuration/brand.ts';
import { publishedEditions } from './shared/configuration/editions.ts';
import { editionPages } from './tools/vite/edition-pages.ts';

/** Add each new year's manifest here. */
const manifests = [edition2027];
const published = manifests.filter((entry) => publishedEditions.some((edition) => edition.year === entry.year));

const pages = [...published.map((entry) => `${entry.year}/index.html`), 'admin/index.html', 'privacy/index.html', '404.html'];

export default defineConfig({
  base: siteBasePath,
  appType: 'mpa',
  resolve: { alias: { '@shared': fileURLToPath(new URL('./shared', import.meta.url)) } },
  plugins: [editionPages(published)],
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
    rollupOptions: { input: pages.filter((page) => existsSync(page)) },
  },
});
