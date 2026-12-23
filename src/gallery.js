import './lab/lab.css';
import './gallery.css';

// The gallery manifest is every experiments/<slug>/meta.json, newest first.
const metas = Object.values(import.meta.glob('/experiments/*/meta.json', { eager: true, import: 'default' }))
  .sort((a, b) => b.date.localeCompare(a.date));

export const manifest = metas;
window.__labManifest = metas.map((m) => ({ slug: m.slug, path: `/experiments/${m.slug}/` }));

const grid = document.getElementById('grid');
for (const m of metas) {
  const li = document.createElement('li');
  li.className = 'card';
  li.innerHTML = `
    <a href="/experiments/${m.slug}/">
      <div class="card-thumb" aria-hidden="true"></div>
      <h2></h2>
      <p></p>
      <ul class="tags"></ul>
    </a>`;
  li.querySelector('h2').textContent = m.title;
  li.querySelector('p').textContent = m.summary;
  const tags = li.querySelector('.tags');
  for (const t of m.tags) {
    const tag = document.createElement('li');
    tag.textContent = t;
    tags.append(tag);
  }
  // Thumbnail: a static poster if the experiment has one, else a generated gradient.
  const thumb = li.querySelector('.card-thumb');
  if (m.thumb) thumb.style.backgroundImage = `url(/experiments/${m.slug}/${m.thumb})`;
  grid.append(li);
}
document.documentElement.dataset.labReady = '1';
