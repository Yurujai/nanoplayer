import type { Plugin } from 'vite';

const TABS = {
  Demos: [['video/', 'Every option'], ['live/', 'Live'], ['playlist/', 'Playlist']],
  Reference: [['manifest/', 'Manifest'], ['analytics/', 'Analytics and xAPI']],
} as const;

/** The header and footer every page shares, in place of `<!-- header -->` and `<!-- footer -->`. */
export function siteChrome(): Plugin {
  return {
    name: 'site-chrome',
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
        return html.replace('<!-- header -->', header).replace('<!-- footer -->', footer);
      },
    },
  };
}
