import { existsSync, readdirSync, readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import type { EditionFacts } from '../../shared/experience/edition.ts';

const PREVIEW = /^previews\/(\d{4})\/([\w-]+\.jpg)$/;
const folder = (year: number | string): string => `years/${year}/previews`;

/**
 * The pictures that chats show for a link. They live in years/<year>/previews/ and are published as /previews/<year>/.
 * Chats remember these addresses for a long time, so they never change.
 */
export function editionPreviews(editions: readonly EditionFacts[]): Plugin {
  return {
    name: 'edition-previews',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const { pathname } = new URL(request.url ?? '/', 'http://localhost');
        const [, year = '', file = ''] = PREVIEW.exec(pathname.replace(server.config.base, '')) ?? [];
        const picture = `${server.config.root}/${folder(year)}/${file}`;
        if (file === '' || !existsSync(picture)) return next();
        response.setHeader('Content-Type', 'image/jpeg');
        response.end(readFileSync(picture));
      });
    },
    generateBundle() {
      for (const { year, games } of editions) {
        const files = readdirSync(folder(year));
        for (const name of ['edition', ...games.map((game) => game.slug)]) {
          if (!files.includes(`${name}.jpg`)) this.error(`${folder(year)}/${name}.jpg is missing. Chats show it for the link.`);
        }
        for (const file of files) this.emitFile({ type: 'asset', fileName: `previews/${year}/${file}`, source: readFileSync(`${folder(year)}/${file}`) });
      }
    },
  };
}
