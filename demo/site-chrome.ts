import type { Plugin } from 'vite';

const SITE = 'https://sweetamp.com/';

const TABS = {
  Demos: [['video/', 'Every option'], ['live/', 'Live'], ['playlist/', 'Playlist']],
  Reference: [['manifest/', 'Manifest'], ['analytics/', 'Analytics and xAPI']],
} as const;

/**
 * What a link to the page shows when shared, and what search engines read. The
 * addresses are absolute because those that fetch the image do not resolve them.
 */
function metaFor(html: string, page: string): string {
  const title = /<title>(.*?)<\/title>/.exec(html)![1]!;
  const description = /<meta name="description" content="(.*?)">/.exec(html)![1]!;
  const app = {
    '@context': 'https://schema.org', '@type': 'SoftwareSourceCode', name: 'SweetAmp', description, url: SITE,
    codeRepository: 'https://github.com/Yurujai/sweetamp', programmingLanguage: 'TypeScript',
    license: 'https://www.apache.org/licenses/LICENSE-2.0',
  };
  return `<link rel="canonical" href="${SITE}${page}">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="SweetAmp">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${SITE}${page}">
<meta property="og:image" content="${SITE}share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The SweetAmp player with a film on the left and notes about the shot on the right">
<meta name="twitter:card" content="summary_large_image">${page ? '' : `
<script type="application/ld+json">${JSON.stringify(app)}</script>`}`;
}

/**
 * The header and footer every page shares, in place of `<!-- header -->` and
 * `<!-- footer -->`, its metadata, and the site map.
 */
export function siteChrome(): Plugin {
  return {
    name: 'site-chrome',
    generateBundle() {
      const pages = ['', ...Object.values(TABS).flatMap((list) => list.map(([href]) => href))];
      this.emitFile({
        type: 'asset', fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((page) => `  <url><loc>${SITE}${page}</loc></url>`).join('\n')}
</urlset>
`,
      });
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, { path }) {
        const page = path.replace(/^\/|index\.html$/g, '');
        const up = page ? '../' : './';
        const [name, tabs] = Object.entries(TABS).find(([, list]) => list.some(([href]) => href === page)) ?? [];
        const header = `
<header class="top">
  <a class="brand" href="${up}"><img src="/favicon.svg" width="32" height="32" alt="">SweetAmp</a>
  <nav aria-label="Main">
    <a href="${page ? up : ''}#demos"${name === 'Demos' ? ' class="here"' : ''}>Demos</a>
    <a href="${up}manifest/"${name === 'Reference' ? ' class="here"' : ''}>Reference</a>
    <a href="https://github.com/Yurujai/sweetamp">GitHub</a>
  </nav>
</header>${tabs ? `
<nav class="tabs" aria-label="${name}">
  ${tabs.map(([href, label]) => `<a href="${up}${href}"${href === page ? ' aria-current="page"' : ''}>${label}</a>`).join('\n  ')}
</nav>` : ''}`;
        const footer = `
<footer>
  <p>
    Apache-2.0 · First versions, the API may still change ·
    <a href="https://github.com/Yurujai/sweetamp#readme">Documentation</a> ·
    <a href="${up}bench/">Test bench</a>
  </p>
  <p>
    Film: <a href="https://durian.blender.org/">Sintel</a>, © Blender Foundation,
    <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>, shortened. The shot notes are ours.
  </p>
</footer>`;
        return html.replace('<!-- header -->', header).replace('<!-- footer -->', footer)
          .replace('</head>', () => `${metaFor(html, page)}\n</head>`);
      },
    },
  };
}
