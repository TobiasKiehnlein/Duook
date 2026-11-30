import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// The website at duook.org: a handful of static pages in Duook's own colours and type.
// `<!-- @header -->` and `<!-- @footer -->` in a page are replaced by site/_header.html and site/_footer.html,
// and the link to the page's own section is marked as current.
const here = import.meta.dirname;
const partials = () => ({
  name: 'duook:partials',
  transformIndexHtml: {
    order: 'pre' as const,
    handler(html: string, ctx: { path: string }) {
      const section = ctx.path.replace(/index\.html$/, '');
      return html
        .replace(/<!--\s*@(\w+)\s*-->/g, (_, name) => readFileSync(resolve(here, `_${name}.html`), 'utf8'))
        .replace(`<a href="${section}">`, `<a href="${section}" aria-current="page">`);
    },
  },
});

export default defineConfig({
  root: here,
  publicDir: resolve(here, '../public'), // the app's screenshots and icon
  plugins: [partials()],
  build: {
    outDir: resolve(here, '../dist-site'),
    emptyOutDir: true,
    rollupOptions: { input: ['index.html', 'features/index.html', 'setup/index.html', 'how-it-works/index.html', '404.html'].map(page => resolve(here, page)) },
  },
});
