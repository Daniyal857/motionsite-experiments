import { DataTexture, LinearFilter, OrthographicCamera, RGBAFormat, Scene, UnsignedByteType } from 'three/webgpu';
import { flags, lab, makeRandom, setReady } from '../../src/lab/hooks.js';
import { boot } from '../../src/lab/renderer.js';
import { startLoop } from '../../src/lab/clock.js';
import { mountChrome, showNoGL } from '../../src/lab/chrome.js';
import { createSound } from '../../src/lab/sound.js';
import { carve } from './letters.js';
import { createLife } from './life.js';
import { createGarden, TILT } from './garden.js';
import { voices, guards, noteOf } from './sound.js';
import poster from './thumb.webp';
import './style.css';

const DT = 1 / 60;
const MAX = 12;
const REST = 0.56; // how far the garden grows by itself; flowers need a hand
const COS = Math.cos(TILT);
const tidy = (s) => [...(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N}\p{M} !?&.'-]/gu, '').replace(/\s+/g, ' ')].slice(0, MAX).join('');

mountChrome({ title: 'Overgrown' });
const stage = document.getElementById('stage');
const plot = document.getElementById('plot');
const field = document.getElementById('word');
const title = document.getElementById('grown');
const reduced = flags.reducedMotion;
let word = tidy(new URLSearchParams(location.search).get('word')).trim() || 'Grow';
field.value = word;

const created = await boot(stage, (el) => showNoGL(el, { poster }));
if (!created) document.documentElement.classList.add('no-garden');
else {
  const { renderer, backend } = created;
  const sound = createSound({ voices, guards, accent: '#B5D84A', maxVoices: 9 });
  const map = () => {
    const t = new DataTexture(new Uint8Array(4), 1, 1, RGBAFormat, UnsignedByteType);
    t.minFilter = t.magFilter = LinearFilter;
    return t;
  };
  const shapeMap = map();
  const lifeMap = map();
  const small = Math.min(innerWidth, innerHeight) < 500;
  const garden = createGarden({ shape: shapeMap, life: lifeMap, blades: small ? 13000 : 26000, flowers: small ? 170 : 300 });
  const { U } = garden;
  const life = createLife();
  const scene = new Scene();
  scene.add(garden.plane, garden.grassMesh, garden.flowerMesh);
  const camera = new OrthographicCamera(-1, 1, 0.5, -0.5, 0, 12);
  camera.position.set(0, -5 * Math.sin(TILT), 5 * COS);
  camera.lookAt(0, 0, 0);

  let aspect = 1;
  let view = null;
  let flowers = [];
  let extent = { left: -0.5, right: 0.5, y: 0 };
  let simT = 0;
  let born = 0; // when this word was planted
  let full = null; // time the "Bloom" sweep began

  await document.fonts.load('800 100px Inter').catch(() => {});

  const plantWord = () => {
    const place = { y: aspect < 1 ? 0.17 : 0.1, width: aspect * (aspect < 1 ? 0.82 : 0.76), height: aspect < 1 ? 0.24 : 0.42 };
    const carved = carve(word, view, place);
    shapeMap.dispose();
    shapeMap.image = { data: carved.data, width: carved.w, height: carved.h };
    shapeMap.needsUpdate = true;
    life.resize(view, carved);
    lifeMap.dispose();
    lifeMap.image = { data: life.data, width: life.cols, height: life.rows };
    flowers = garden.sow(carved, makeRandom(9), view);
    let left = 9;
    let right = -9;
    for (let x = -view.wide / 2; x < view.wide / 2; x += 0.01) for (let y = -0.2; y < 0.45; y += 0.02) if (carved.at(x, y) > 0) [left, right] = [Math.min(left, x), Math.max(right, x)];
    extent = { left, right, y: place.y, tall: carved.size };
    title.textContent = word;
    full = null;
    born = simT;
    if (reduced) life.fill(REST);
  };
  const layout = () => {
    aspect = innerWidth / innerHeight;
    view = { wide: aspect * 1.04, tall: 1.06 / COS + 0.1 };
    camera.left = -aspect / 2;
    camera.right = aspect / 2;
    camera.updateProjectionMatrix();
    garden.plane.scale.set(view.wide, view.tall, 1);
    U.view.value.set(view.wide, view.tall, 0, 0);
    plantWord();
  };

  // --- Hands ---
  const hands = new Map();
  let marker = null;
  const spot = { x: 0, y: 0, on: 0 };
  // From the screen to the face of the letters.
  const at = (e) => ({ x: e.clientX / innerHeight - aspect / 2, y: (0.5 - e.clientY / innerHeight) / COS - 0.06 * Math.tan(TILT) });

  const sweep = (age, span, radius, amount, top) => {
    const e = age / span;
    if (e < 0 || e > 1.02) return;
    const x = extent.left - 0.05 + (extent.right - extent.left + 0.1) * e;
    const y = extent.y + Math.sin(e * 17) * extent.tall * 0.26;
    life.plant({ x, y }, { x, y }, radius, amount, top);
  };
  function step() {
    simT += DT;
    const age = simT - born;
    if (!reduced) {
      // The garden arrives by itself: two passes, left to right.
      sweep(age - 0.25, 2.1, 0.16 + extent.tall * 0.2, 0.06, REST);
      sweep(age - 0.9, 2.3, 0.2 + extent.tall * 0.25, 0.05, REST);
    }
    if (full !== null) sweep(simT - full, 1.6, 0.22 + extent.tall * 0.3, 0.075, 1);
    let on = null;
    for (const h of hands.values()) {
      if (h.fresh > 0 || h.down) {
        life.plant(h.from, h, h.down ? 0.1 : 0.085, h.down ? 0.07 : 0.05, 1);
        on = h;
      }
      h.fresh -= DT;
      h.from = { x: h.x, y: h.y };
    }
    if (marker?.on > 0) {
      life.plant(marker, marker, 0.11, 0.07, 1);
      marker.on -= DT;
      on = marker;
    }
    if (on) {
      Object.assign(spot, { x: on.x, y: on.y });
      if (life.at(on.x, on.y) > 0.3) sound.play('rustle', { t: simT, x: (on.x / aspect) * 2 });
    }
    spot.on += ((on && !reduced ? 1 : 0) - spot.on) * (1 - Math.exp(-(on ? 12 : 3.5) * DT));
    life.step(DT);
    for (const f of flowers) {
      if (!f.open && life.at(f.x, f.y) > f.at) {
        f.open = true;
        sound.play('bloom', { t: simT, f: noteOf((f.x - extent.left) / Math.max(0.1, extent.right - extent.left)), x: (f.x / aspect) * 2, tuned: true });
      }
    }
  }
  const reset = () => {
    simT = 0;
    plantWord();
    spot.on = 0;
  };
  function frame(time) {
    if (time < simT - 1e-6) reset();
    while (simT + DT <= time + 1e-9) step();
    U.time.value = reduced ? 3 : simT;
    U.wind.value = reduced ? 0 : 1;
    U.fade.value = reduced ? 1 : Math.min(1, simT / 0.5);
    U.hand.value.set(spot.x, spot.y, spot.on);
    life.write();
    lifeMap.needsUpdate = true;
    renderer.render(scene, camera);
  }

  addEventListener('pointermove', (e) => {
    const q = at(e);
    const h = hands.get(e.pointerId);
    if (!h) {
      if (e.pointerType === 'mouse') hands.set(e.pointerId, { ...q, from: q, fresh: 0, down: false });
      return;
    }
    if (lab.paused || (h.x === q.x && h.y === q.y)) return;
    if (document.documentElement.classList.contains('lab-open') || e.target.closest?.('.lab-bar, .tools')) return Object.assign(h, q, { from: q });
    Object.assign(h, q, { fresh: 0.1 });
    marker = null;
  });
  plot.addEventListener('pointerdown', (e) => {
    if (lab.paused || e.button > 0) return;
    field.blur();
    const q = at(e);
    hands.set(e.pointerId, { ...q, from: q, fresh: 0.15, down: true });
    marker = null;
  });
  const lift = (e) => {
    const h = hands.get(e.pointerId);
    if (!h) return;
    h.down = false;
    if (e.pointerType !== 'mouse') hands.delete(e.pointerId);
  };
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);
  document.documentElement.addEventListener('pointerleave', () => hands.clear());

  plot.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || lab.paused) return;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!d && e.key !== ' ' && e.key !== 'Enter') return;
    marker ??= { x: extent.left, y: extent.y, on: 0 };
    if (d) {
      marker.x = Math.min(aspect / 2, Math.max(-aspect / 2, marker.x + d[0] * 0.05));
      marker.y = Math.min(0.45, Math.max(-0.45, marker.y + d[1] * 0.05));
    }
    marker.on = 0.35;
    e.preventDefault();
  });

  // --- The word ---
  let wait;
  const takeWord = () => {
    clearTimeout(wait);
    const next = tidy(field.value).trim();
    if (!next || next === word) return;
    word = next;
    const url = new URL(location.href);
    url.searchParams.set('word', word);
    history.replaceState(null, '', url);
    plantWord();
  };
  field.addEventListener('input', () => {
    clearTimeout(wait);
    wait = setTimeout(takeWord, 260);
  });
  field.addEventListener('focus', () => field.select());
  const bloomAll = () => {
    // Already in full bloom? Fold the flowers back first, so the button always answers.
    if (flowers.length && flowers.filter((f) => f.open).length > flowers.length * 0.9) {
      life.fill(REST);
      for (const f of flowers) f.open = false;
    }
    full = simT;
    if (reduced) life.fill(1);
  };
  document.getElementById('tools').addEventListener('submit', (e) => {
    e.preventDefault();
    field.blur();
    if (lab.paused) document.querySelector('.lab-pause')?.click();
    takeWord(); // Enter right after typing: plant the new word first, then bloom it
    sound.offer();
    bloomAll();
  });

  layout();
  let later;
  addEventListener('resize', () => {
    // A phone's keyboard changes the height: don't replant for that.
    if (document.activeElement === field) return;
    clearTimeout(later);
    later = setTimeout(layout, 140);
  });

  lab.plant = (x, y, r = 0.1) => life.plant({ x, y }, { x, y }, r, 1, 1);
  lab.bloom = bloomAll;
  lab.garden = () => ({ word, life: life.amount(), open: flowers.filter((f) => f.open).length, flowers: flowers.length, marker, extent });
  lab.lifeAt = (x, y) => life.at(x, y);
  await startLoop(renderer, frame);
  setReady(backend);
}
