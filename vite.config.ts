import { fileURLToPath } from 'node:url';
import { defineConfig, type UserConfig } from 'vite';
import { siteBasePath } from './shared/configuration/brand.ts';
import { currentYear, editions as years } from './shared/configuration/editions.ts';
import { editionFolder, editionPages, readEditions } from './tools/vite/edition-pages.ts';
import { editionPreviews } from './tools/vite/edition-previews.ts';

export default defineConfig(async ({ command }): Promise<UserConfig> => {
  // Every published year in shared/configuration/editions.ts is built from its folder years/<year>/. A year that is still being made
  // can be seen only with `npm run dev`, and in a build for its own tests: NYG_YEAR=2028.
  const asked = Number(process.env.NYG_YEAR);
  const visible = years.filter(({ year, published }) => published || year === asked || command === 'serve');
  const editions = await readEditions(visible.map(({ year }) => year));
  const pages = [...editions.map(({ year }) => `${editionFolder(year)}/index.html`), 'admin/index.html', 'privacy/index.html', '404.html'];

  return {
    base: siteBasePath,
    appType: 'mpa',
    resolve: {
      alias: {
        '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
        // Pages without a year of their own, such as the privacy page, wear the pictures of the current one.
        '@current': fileURLToPath(new URL(`./${editionFolder(currentYear)}`, import.meta.url)),
      },
    },
    plugins: [editionPages(editions), editionPreviews(editions)],
    // The same address on every computer. Without it some listen only on "localhost". `-- --host` opens it for a phone in the same Wi-Fi.
    server: {
      host: '127.0.0.1',
      port: 5270,
      strictPort: true,
      // NYG_STEADY=1 stops automatic page reloads, so an edit never interrupts a running browser test.
      hmr: process.env.NYG_STEADY !== '1',
      watch: { ignored: ['**/tools/vendor/**', '**/modeling/**', '**/testing/**', '**/years/*/tests/**'] },
    },
    optimizeDeps: {
      include: ['three', 'three/examples/jsm/loaders/GLTFLoader.js', 'three/examples/jsm/utils/BufferGeometryUtils.js', 'three/examples/jsm/utils/SkeletonUtils.js'],
    },
    preview: { host: '127.0.0.1', port: 5271, strictPort: true },
    build: {
      target: ['es2020', 'chrome87', 'safari14', 'firefox85'],
      assetsInlineLimit: 2048,
      chunkSizeWarningLimit: 900,
      rollupOptions: { input: pages },
    },
  };
});
