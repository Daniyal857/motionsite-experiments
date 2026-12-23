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

export default defineConfig({
  build: {
    target: 'es2022',
    // three/webgpu alone is ~900 kB raw (~255 kB gzip). Budget: 300 kB gzip per page (checked by QA).
    chunkSizeWarningLimit: 1200,
    rollupOptions: { input },
  },
});
