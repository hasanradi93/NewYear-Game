import { brand, siteUrl } from '../../shared/configuration/brand.ts';

export interface PageMeta {
  title: string;
  description: string;
  /** Path after the site address, such as "2027/" or "2027/<game>/". */
  path: string;
  /** Path of the preview picture after the site address. */
  image: string;
  imageAlt: string;
  /** Set on pages that should not appear in search results. */
  hidden?: boolean;
}

const escape = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Title, description and the picture that WhatsApp and Instagram show for a link. */
export function renderMeta(page: PageMeta): string {
  const url = siteUrl + page.path;
  const image = siteUrl + page.image;
  const lines = [
    `<title>${escape(page.title)}</title>`,
    `<meta name="description" content="${escape(page.description)}">`,
    `<link rel="canonical" href="${url}">`,
    `<meta name="author" content="${brand.author}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${brand.studio}">`,
    `<meta property="og:title" content="${escape(page.title)}">`,
    `<meta property="og:description" content="${escape(page.description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${image}">`,
    '<meta property="og:image:type" content="image/jpeg">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${escape(page.imageAlt)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
  ];
  if (page.hidden) lines.push('<meta name="robots" content="noindex, nofollow">');
  return lines.join('\n    ');
}
