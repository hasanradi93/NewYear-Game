import { readFileSync } from 'node:fs';
import type { Plugin, ViteDevServer } from 'vite';
import { backend } from '../../shared/configuration/backend.ts';
import { siteBasePath } from '../../shared/configuration/brand.ts';
import { currentYear } from '../../shared/configuration/editions.ts';
import type { EditionFacts } from '../../shared/experience/edition.ts';
import { contentPolicy } from './content-policy.ts';
import { renderMeta } from './page-meta.ts';

const META = '<!-- page:meta -->';
const POLICY = '<!-- page:policy -->';

/** Turn an edition's single source page into the page of one game, or of the whole edition. */
function personalise(html: string, edition: EditionFacts, slug: string | null, path: string): string {
  const game = edition.games.find((entry) => entry.slug === slug);
  const meta = renderMeta({
    title: game ? `${game.title} · Happy New Year ${edition.year}` : `Happy New Year ${edition.year} · ${edition.headline}`,
    description: game ? game.teaser : edition.description,
    path,
    image: `previews/${edition.year}/${game ? game.slug : 'edition'}.jpg`,
    imageAlt: game ? game.title : `${edition.name} ${edition.year}`,
  });
  return html.replace(META, meta).replace('<div id="app"', game ? `<div id="app" data-game="${game.slug}"` : '<div id="app"');
}

/**
 * Every edition has one source page. This plugin serves and builds
 *   /            the current edition
 *   /2027/       the edition
 *   /2027/game/  one real page per game, so links, refreshes and previews work on GitHub Pages
 */
export function editionPages(editions: readonly EditionFacts[]): Plugin {
  const pages = new Map<string, { edition: EditionFacts; slug: string | null }>();
  for (const edition of editions) {
    if (edition.year === currentYear) pages.set('', { edition, slug: null });
    pages.set(`${edition.year}/`, { edition, slug: null });
    for (const game of edition.games) pages.set(`${edition.year}/${game.slug}/`, { edition, slug: game.slug });
  }

  return {
    name: 'edition-pages',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (request, response, next) => {
        const url = new URL(request.url ?? '/', 'http://localhost');
        const page = pages.get(url.pathname.replace(server.config.base, ''));
        if (!page || !url.pathname.startsWith(server.config.base)) return next();
        const source = readFileSync(`${server.config.root}/${page.edition.year}/index.html`, 'utf8');
        const html = personalise(source, page.edition, page.slug, '')
          .replace(POLICY, '')
          .replace(/(href|src|srcset)="\.\.\//g, '$1="/')
          .replace(/(href|src|srcset)="\.\//g, `$1="/${page.edition.year}/`);
        response.setHeader('Content-Type', 'text/html');
        response.end(await server.transformIndexHtml(`/${page.edition.year}/index.html`, html, request.originalUrl));
      });
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        for (const file of Object.values(bundle)) {
          if (file.type !== 'asset' || !file.fileName.endsWith('.html')) continue;
          const kind = file.fileName.startsWith('admin/') ? 'admin' : 'player';
          file.source = String(file.source).replace(POLICY, contentPolicy(kind, backend.authDomain));
        }
        // The source page of an edition is replaced last, because all other pages are copies of it.
        const sources = new Map(editions.map(({ year }) => [year, bundle[`${year}/index.html`]]));
        for (const [path, { edition, slug }] of pages) {
          const built = sources.get(edition.year);
          if (built?.type !== 'asset') throw new Error(`Missing page for ${edition.year}`);
          if (path === `${edition.year}/`) continue;
          this.emitFile({ type: 'asset', fileName: `${path}index.html`, source: personalise(String(built.source), edition, slug, path) });
        }
        for (const edition of editions) {
          const built = sources.get(edition.year);
          if (built?.type === 'asset') built.source = personalise(String(built.source), edition, null, `${edition.year}/`);
        }
      },
    },
    // Links to "/" mean the front door of this website, also while it lives in a folder.
    transformIndexHtml: (html) => html.replace(/(<a\b[^>]*\bhref=")\/"/g, `$1${siteBasePath}"`),
  };
}
