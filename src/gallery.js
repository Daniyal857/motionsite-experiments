import './lab/lab.css';
import './gallery.css';
import { holidayFlag } from './lab/season.js';

// Posters: experiments/<slug>/card.webp or thumb.webp, bundled by Vite (hashed URLs).
const thumbs = import.meta.glob('/experiments/*/{card,card-holiday,thumb}.webp', { eager: true, query: '?url', import: 'default' });

// The gallery manifest is every experiments/<slug>/meta.json, newest first.
const metas = Object.values(import.meta.glob('/experiments/*/meta.json', { eager: true, import: 'default' }))
  .sort((a, b) => b.date.localeCompare(a.date));

export const manifest = metas;
const BASE = import.meta.env.BASE_URL; // '/' on Vercel/dev, '/motionsite-experiments/' on GitHub Pages
window.__labManifest = metas.map((m) => ({ slug: m.slug, path: `${BASE}experiments/${m.slug}/` }));

// Tag colour families (docs/design/lab-visual-language.md §4); max 4 tags per card.
const FAMILY = {
  gsap: 'motion', scroll: 'motion', animation: 'motion',
  webgpu: 'gpu', tsl: 'gpu', wgsl: 'gpu', compute: 'gpu',
  shader: 'theory', theory: 'theory', maths: 'theory', sdf: 'theory',
};

const holiday = holidayFlag(new URLSearchParams(location.search));
const grid = document.getElementById('grid');
for (const m of metas) {
  const li = document.createElement('li');
  li.className = 'card';
  li.innerHTML = `
    <a href="${BASE}experiments/${m.slug}/">
      <div class="card-thumb" aria-hidden="true"></div>
      <div class="card-body">
        <h2></h2>
        <p></p>
        <ul class="tags"></ul>
      </div>
    </a>`;
  li.querySelector('h2').textContent = m.title;
  li.querySelector('p').textContent = m.summary;
  const tags = li.querySelector('.tags');
  for (const t of m.tags.slice(0, 4)) {
    const tag = document.createElement('li');
    tag.textContent = t;
    tag.dataset.family = FAMILY[t] ?? '';
    tags.append(tag);
  }
  // Thumbnail: a static poster if the experiment has one, else a generated gradient.
  const thumb = li.querySelector('.card-thumb');
  // card.webp (small, for the grid) if present, else the full poster.
  // In season, card-holiday.webp wins where an experiment has one.
  const poster = (holiday && thumbs[`/experiments/${m.slug}/card-holiday.webp`]) || (thumbs[`/experiments/${m.slug}/card.webp`] ?? thumbs[`/experiments/${m.slug}/thumb.webp`]);
  if (poster) thumb.style.backgroundImage = `url(${poster})`;
  grid.append(li);
}
document.documentElement.dataset.labReady = '1';
