/** Every name, credit and address that identifies the project lives here. */
export const brand = {
  author: 'Hassan Radi',
  signature: 'Made with love by Hassan Radi',
  studio: 'RAZOV.tech Solutions',
  hosting: {
    /** The address in use today. */
    pages: { origin: 'https://hasanradi93.github.io', basePath: '/NewYear-Game/' },
    /** Turn `active` on only after razov.tech is owned and its DNS is ready. */
    customDomain: { origin: 'https://razov.tech', basePath: '/', active: false },
  },
} as const;

const { pages, customDomain } = brand.hosting;
const site = customDomain.active ? customDomain : pages;

export const siteOrigin: string = site.origin;
export const siteBasePath: string = site.basePath;
export const siteUrl: string = site.origin + site.basePath;
