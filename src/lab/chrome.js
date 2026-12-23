import './lab.css';
import { flags } from './hooks.js';

/**
 * Standard experiment chrome: back link, title, theory drawer (filled from the
 * experiment's README rendered into <template id="theory">), reduced-motion note.
 */
export function mountChrome({ title }) {
  const bar = document.createElement('header');
  bar.className = 'lab-bar';
  bar.innerHTML = `
    <a class="lab-back" href="/">← Gallery</a>
    <h1 class="lab-title"></h1>
    <button class="lab-theory-btn" aria-expanded="false" aria-controls="lab-theory">Theory</button>`;
  bar.querySelector('.lab-title').textContent = title;
  document.body.prepend(bar);

  const tpl = document.getElementById('theory');
  const drawer = document.createElement('aside');
  drawer.id = 'lab-theory';
  drawer.className = 'lab-theory';
  drawer.hidden = true;
  if (tpl) drawer.append(tpl.content.cloneNode(true));
  document.body.append(drawer);

  const btn = bar.querySelector('.lab-theory-btn');
  btn.addEventListener('click', () => {
    drawer.hidden = !drawer.hidden;
    btn.setAttribute('aria-expanded', String(!drawer.hidden));
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !drawer.hidden) btn.click();
  });

  if (flags.reducedMotion) {
    const note = document.createElement('p');
    note.className = 'lab-note';
    note.textContent = 'Reduced motion is on: animation is slowed or paused.';
    document.body.append(note);
  }
}

/** Graceful message when neither WebGPU nor WebGL 2 is available. */
export function showNoGL(stage) {
  const box = document.createElement('div');
  box.className = 'lab-nogl';
  box.setAttribute('role', 'status');
  box.innerHTML = `
    <h2>This experiment needs WebGPU or WebGL 2</h2>
    <p>Your browser has graphics acceleration turned off or unsupported.
    Try a recent Chrome, Edge, Firefox or Safari with hardware acceleration enabled.
    The theory write-up is still available from the “Theory” button.</p>`;
  stage.append(box);
  document.documentElement.dataset.labNogl = '1';
}
