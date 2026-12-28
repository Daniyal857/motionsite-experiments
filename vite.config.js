import { defineConfig } from 'vite';
import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Every folder in experiments/ with an index.html becomes its own page.
const root = import.meta.dirname;
const input = { main: resolve(root, 'index.html') };
for (const slug of readdirSync(resolve(root, 'experiments'))) {
  const page = resolve(root, 'experiments', slug, 'index.html');
  if (existsSync(page)) input[slug] = page;
}

// GitHub Pages serves the site under /motionsite-experiments/; Vercel and local dev at /.
const base = process.env.BASE_PATH ?? '/';

// Credit on every page (author meta), injected at build time.
const credit = {
  name: 'credit',
  transformIndexHtml: (html) =>
    html.replace('</head>', '    <meta name="author" content="Daniyal Khan" />\n  </head>'),
};

// The loader runs before the bundle, so it lives in the page itself (src/lab/loader.js).
const loader = {
  name: 'loader',
  transformIndexHtml(html, ctx) {
    const slug = ctx.path.match(/experiments\/([^/]+)\//)?.[1];
    if (!slug) return html;
    const code = readFileSync(resolve(root, 'src/lab/loader.js'), 'utf8')
      .replace(/^\s*\/\/.*\n/gm, '')
      .replace(/\n\s*/g, '\n')
      .replace("'SLUG'", () => JSON.stringify(slug));
    return html.replace(/<body[^>]*>/, (b) => `${b}\n    <script>${code}</script>`);
  },
};

// Link previews (X, Teams, Slack…): they need absolute URLs, so they always point at the public site.
const SITE = 'https://daniyal857.github.io/motionsite-experiments/';
const linkPreview = {
  name: 'link-preview',
  transformIndexHtml(html, ctx) {
    const slug = ctx.path.match(/experiments\/([^/]+)\//)?.[1] ?? '';
    const pic = `og/${slug || 'gallery'}.jpg`;
    if (!existsSync(resolve(root, 'public', pic))) return html;
    const title = html.match(/<title>(.*?)<\/title>/)[1].replace(' · Motionsite Experiments', ' by Daniyal Khan');
    const text = html.match(/<meta name="description" content="(.*?)"/)?.[1] ?? '';
    const tags = [
      ['property', 'og:url', SITE + (slug && `experiments/${slug}/`)],
      ['property', 'og:image', SITE + pic],
      ['property', 'og:image:width', '1200'],
      ['property', 'og:image:height', '630'],
      ['property', 'og:image:alt', title],
      ['name', 'twitter:card', 'summary_large_image'],
    ];
    if (slug) tags.unshift(['property', 'og:title', title], ['property', 'og:description', text], ['property', 'og:type', 'website']);
    return html.replace('</head>', tags.map(([k, n, v]) => `    <meta ${k}="${n}" content="${v}" />\n`).join('') + '  </head>');
  },
};

export default defineConfig({
  base,
  plugins: [credit, loader, linkPreview],
  build: {
    target: 'es2022',
    // three/webgpu alone is ~900 kB raw (~255 kB gzip). Budget: 300 kB gzip per page (checked by QA).
    chunkSizeWarningLimit: 1200,
    rollupOptions: { input },
  },
});
