import { defineConfig } from 'vite';
import { readdirSync, existsSync } from 'node:fs';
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

export default defineConfig({
  base,
  plugins: [credit],
  build: {
    target: 'es2022',
    // three/webgpu alone is ~900 kB raw (~255 kB gzip). Budget: 300 kB gzip per page (checked by QA).
    chunkSizeWarningLimit: 1200,
    rollupOptions: { input },
  },
});
