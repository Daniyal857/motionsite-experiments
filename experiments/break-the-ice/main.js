import { CanvasTexture, DataTexture, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicNodeMaterial, NoColorSpace, OrthographicCamera, PlaneGeometry, RenderTarget, RGBAFormat, Scene, UnsignedByteType } from 'three/webgpu';
import gsap from 'gsap';
import { flags, lab, makeRandom, setReady } from '../../src/lab/hooks.js';
import { boot } from '../../src/lab/renderer.js';
import { startLoop } from '../../src/lab/clock.js';
import { mountChrome, showNoGL } from '../../src/lab/chrome.js';
import { createSound } from '../../src/lab/sound.js';
import { drawFerns } from './ferns.js';
import { createGlass } from './glass.js';
import { createLight, LAMPS, DROPS } from './light.js';
import { voices, guards } from './sound.js';
import poster from './thumb.webp';
import './style.css';

const DT = 1 / 60;
const TONES = [[1, 0.5, 0.14], [1, 0.62, 0.24], [1, 0.42, 0.1], [1, 0.74, 0.4], [1, 0.55, 0.18], [1, 0.2, 0.1], [0.4, 0.62, 1]];

mountChrome({ title: 'Break the Ice' });
const stage = document.getElementById('stage');
const pane = document.getElementById('pane');
const words = document.getElementById('words');
const reduced = flags.reducedMotion;

const created = await boot(stage, (el) => showNoGL(el, { poster }));
if (!created) document.documentElement.classList.add('no-ice');
else {
  const { renderer, backend } = created;
  const sound = createSound({ voices, guards, accent: '#FFC68A', maxVoices: 9 });
  const glass = createGlass();
  const quad = (material) => {
    const s = new Scene();
    s.add(new Mesh(new PlaneGeometry(2, 2), material));
    return s;
  };
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const outside = new RenderTarget(960, 600, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, depthBuffer: false });
  const fernMap = new CanvasTexture(document.createElement('canvas'));
  fernMap.colorSpace = NoColorSpace;
  const glassMap = new DataTexture(new Uint8Array(4), 1, 1, RGBAFormat, UnsignedByteType);
  glassMap.minFilter = glassMap.magFilter = LinearFilter;

  const { U, outsideNode, windowNode } = createLight({ outside: outside.texture, ferns: fernMap, glass: glassMap });
  const street = quad(new MeshBasicNodeMaterial({ colorNode: outsideNode }));
  const window_ = quad(new MeshBasicNodeMaterial({ colorNode: windowNode }));

  // --- Layout ---
  let aspect = 1;
  let lamps = [];
  const layout = () => {
    const h = innerHeight;
    aspect = innerWidth / h;
    const box = (el) => {
      const r = el.getBoundingClientRect();
      const y = gsap.getProperty(el, 'y') || 0; // ignore the entrance movement
      return { x: (r.left + r.width / 2) / h, y: 1 - (r.top - y + r.height / 2) / h, w: r.width / 2 / h, h: r.height / 2 / h };
    };
    const parts = [...words.children].map(box);
    glass.resize(aspect, parts.map((b) => ({ ...b, h: b.h * 0.8 })));
    const text = parts.slice(0, 2); // the button brings its own background
    const top = Math.max(...text.map((b) => b.y + b.h));
    const low = Math.min(...text.map((b) => b.y - b.h));
    U.quiet.value.set(aspect / 2, (top + low) / 2, Math.max(...text.map((b) => b.w)) + 0.02, (top - low) / 2 + 0.02);

    const rnd = makeRandom(11);
    fernMap.dispose();
    fernMap.image = drawFerns(aspect, rnd);
    fernMap.needsUpdate = true;
    glassMap.dispose();
    glassMap.image = { data: glass.data, width: glass.cols, height: glass.rows };
    outside.setSize(Math.round(600 * Math.min(2, aspect)), 600);
    // Lamps line a street that runs away to the right: small and high far off, big and low close by.
    const pick = makeRandom(23);
    const STREET = 28;
    lamps = Array.from({ length: LAMPS }, (_, i) => {
      if (i >= STREET) {
        // Windows of tall buildings, climbing into the dark.
        const tall = pick();
        return { x: aspect * (0.03 + 0.94 * pick()), y: 0.56 + 0.4 * tall, r: 0.007 + 0.02 * pick() ** 2, b: 0.55 + 0.75 * pick(), near: 0, tone: TONES[Math.floor(pick() * 5)], beat: pick() * 6.3 };
      }
      const near = (i / STREET) ** 1.6;
      const tone = TONES[Math.floor(pick() * TONES.length)];
      return { x: aspect * (0.04 + 0.92 * pick()), y: 0.5 - 0.22 * near + (pick() - 0.5) * (0.14 + near * 0.62), r: 0.008 + near * 0.075 * (0.5 + pick() * 0.7), b: (1.7 - near * 1.35) * (0.45 + pick() * 0.7), near, tone, beat: pick() * 6.3 };
    });
    const Q = U.quiet.value;
    lamps.forEach((l, i) => {
      const off = Math.hypot(Math.max(0, Math.abs(l.x - Q.x) - Q.z), Math.max(0, Math.abs(l.y - Q.y) - Q.w));
      const soft = Math.max(0, 1 - off / 0.14);
      U.tones.array[i].set(...l.tone, soft);
      l.r *= 1 + soft * 0.5;
      l.b *= 1 - soft * 0.78; // dim at the source, so the brightness cap never flattens them
    });
    U.aspect.value = aspect;
    U.px.value = 1 / (h * renderer.getPixelRatio());
    U.grain.value = Math.max(1, renderer.getPixelRatio());
    U.bar.value = Math.max(0.001, document.querySelector('.lab-bar').offsetHeight / h);
    // A new window starts frozen, as it would be by now.
    if (simT > 0.6 || reduced) glass.fill();
  };

  // --- Time ---
  let simT = 0;
  let rnd = makeRandom(5);
  let breath = null; // { t, x, y }
  let quietFor = 0;
  let ghost = null;
  const intro = gsap.timeline({ paused: true });
  intro.fromTo(words.children, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.14 }, 0.95);
  const reset = () => {
    simT = 0;
    rnd = makeRandom(5);
    breath = null;
    quietFor = 0;
    ghost = null;
    look = 0;
    spot.warm = 0;
    glass.reset();
    if (reduced) glass.fill();
  };

  // --- Hands ---
  const hands = new Map(); // id → { x, y, from, down, held }
  const spot = { x: 0, y: 0, warm: 0 };
  let marker = null; // keyboard hand
  let look = 0;
  let touched = false;

  function step() {
    simT += DT;
    const clear = reduced ? 1 : Math.min(1, Math.max(0, (simT - 0.7) / 0.5));
    // Frost races in at first, then takes its time.
    const speed = simT < 1.1 && !reduced ? 1.75 : 0.085;
    let on = null;
    for (const h of hands.values()) {
      if (h.x === h.from.x && h.y === h.from.y) h.held += DT;
      else h.held = Math.max(0, h.held - DT * 3);
      if (h.fresh > 0 || h.down) {
        glass.warm(h.from, h, 0.08 + Math.min(0.08, h.held * 0.06) + (h.down ? 0.02 : 0), h.down ? 1.6 : 1.4);
        on = h;
      }
      h.fresh -= DT;
      h.from = { x: h.x, y: h.y };
    }
    // The opening shows what to do: an unseen hand wipes once, low on the left.
    const w = (simT - 1.55) / 0.75;
    if (!reduced && !touched && w > 0 && w < 1) {
      const e = w * w * (3 - 2 * w);
      const q = { x: aspect * (0.08 + 0.3 * e), y: 0.1 + 0.2 * e + Math.sin(e * 6) * 0.03 };
      glass.warm(ghost ?? q, q, 0.085, 1.5);
      ghost = q;
      on = q;
    } else ghost = null;
    if (marker?.warm > 0) {
      glass.warm(marker, marker, 0.085, 1.4);
      marker.warm -= DT;
      on = marker;
    }
    if (breath) {
      const age = simT - breath.t;
      const r = 0.12 + 0.5 * (1 - Math.exp(-age * 2.2));
      if (age > 0.3 && age < 1.5) glass.warm(breath, breath, r, 0.95);
      else if (age <= 0.3) { /* the fog is still settling */ }
      else breath = null;
    }
    if (on) Object.assign(spot, { x: on.x, y: on.y });
    spot.warm += ((on ? 1 : 0) - spot.warm) * (1 - Math.exp(-(on ? 9 : 2.4) * DT));
    look += (((on ?? { x: aspect / 2 }).x / aspect) * 2 - 1 - look) * (1 - Math.exp(-1.2 * DT));

    const { melted, x } = glass.step(DT, speed, clear, rnd, reduced);
    const pan = (x / aspect) * 2 - 1;
    if (melted > 1.2 && simT > 2) sound.play('crack', { t: simT, x: pan, hard: Math.min(1, melted / 14) });
    if (melted > 0.4) quietFor = 0;
    else quietFor += DT;
    if (simT > 3 && quietFor > 0.8 && quietFor < 11 && rnd() < DT * 1.1) sound.play('freeze', { t: simT, x: rnd() * 2 - 1, gain: 0.6 });
    if (glass.drops.some((d) => d.v > 0.2) && rnd() < DT * 0.8) sound.play('drip', { t: simT, x: pan, gain: 0.55 });
  }

  function frame(time) {
    if (time < simT - 1e-6) reset();
    intro.time(reduced ? intro.duration() : Math.min(time, intro.duration()));
    while (simT + DT <= time + 1e-9) step();
    const now = reduced ? 4 : simT;
    U.time.value = now;
    U.look.value = reduced ? 0 : look;
    const fogAge = breath && !reduced ? simT - breath.t : 9;
    U.fog.value.set(breath?.x ?? 0, breath?.y ?? 0, Math.min(1, fogAge / 0.22) * Math.max(0, 1 - Math.max(0, fogAge - 0.35) / 0.8));
    U.fade.value = reduced ? 1 : Math.min(1, simT / 0.35);
    lamps.forEach((l, i) => {
      const drift = reduced ? 0 : Math.sin(now * 0.05 + l.beat) * 0.012 * (1 + l.near * 2) - look * 0.035 * (0.3 + l.near);
      U.lamps.array[i].set(l.x + drift, l.y, l.r, l.b * (0.88 + 0.12 * Math.sin(now * (0.5 + (i % 5) * 0.17) + l.beat)));
    });
    glass.drops.forEach((d, i) => i < DROPS && U.drops.array[i].set(d.x, d.y, d.r, d.v));
    U.count.value = Math.min(DROPS, glass.drops.length);
    U.hand.value.set(spot.x, spot.y, spot.warm);
    glass.write();
    glassMap.needsUpdate = true;
    renderer.setRenderTarget(outside);
    renderer.render(street, camera);
    renderer.setRenderTarget(null);
    renderer.render(window_, camera);
  }

  const at = (e) => ({ x: e.clientX / innerHeight, y: 1 - e.clientY / innerHeight });
  addEventListener('pointermove', (e) => {
    const q = at(e);
    const h = hands.get(e.pointerId);
    if (!h) {
      if (e.pointerType === 'mouse') hands.set(e.pointerId, { ...q, from: q, held: 0, fresh: 0, down: false });
      return;
    }
    if (lab.paused || (h.x === q.x && h.y === q.y)) return;
    if (document.documentElement.classList.contains('lab-open') || e.target.closest?.('.lab-bar')) return Object.assign(h, q, { from: q });
    Object.assign(h, q, { fresh: 0.12 });
    touched = true;
    marker = null;
  });
  pane.addEventListener('pointerdown', (e) => {
    if (lab.paused || e.button > 0) return;
    const q = at(e);
    hands.set(e.pointerId, { ...q, from: q, held: 0, fresh: 0.12, down: true });
    touched = true;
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

  const exhale = (x, y) => {
    breath = { t: simT, x, y };
    touched = true;
    sound.play('breath', { t: simT });
  };
  document.getElementById('breathe').addEventListener('click', () => {
    if (lab.paused) document.querySelector('.lab-pause')?.click();
    sound.offer();
    exhale(aspect / 2, 0.5);
  });
  pane.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || lab.paused) return;
    marker ??= { x: aspect / 2, y: 0.8, warm: 0 };
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (d) {
      marker.x = Math.min(aspect - 0.03, Math.max(0.03, marker.x + d[0] * 0.05));
      marker.y = Math.min(0.92, Math.max(0.03, marker.y + d[1] * 0.05));
      marker.warm = 0.3;
    } else if (e.key === ' ' || e.key === 'Enter') {
      if (!e.repeat) exhale(marker.x, marker.y);
    } else return;
    touched = true;
    e.preventDefault();
  });

  // The words shape the ice, so measure them in their real font; never wait long for it.
  await Promise.race([document.fonts.load('600 48px Inter').catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
  layout();
  reset();
  let wait;
  addEventListener('resize', () => {
    clearTimeout(wait);
    wait = setTimeout(layout, 120);
  });

  lab.melt = (x, y, r = 0.1) => glass.warm({ x, y }, { x, y }, r, 1.5);
  lab.breathe = () => exhale(aspect / 2, 0.5);
  lab.ice = (x, y) => (x === undefined ? glass.amount() : glass.at(x, y));
  lab.window = () => ({ drops: glass.drops.length, touched, marker, words: { ...U.quiet.value } });
  await startLoop(renderer, frame);
  setReady(backend);
}
