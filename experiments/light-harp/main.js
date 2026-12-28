import { Color, Scene, OrthographicCamera, Mesh, PlaneGeometry, MeshBasicNodeMaterial } from 'three/webgpu';
import gsap from 'gsap';
import { flags, lab, makeRandom, setReady } from '../../src/lab/hooks.js';
import { boot } from '../../src/lab/renderer.js';
import { startLoop } from '../../src/lab/clock.js';
import { mountChrome, showNoGL } from '../../src/lab/chrome.js';
import { createSound } from '../../src/lab/sound.js';
import { createCursor } from '../../src/lab/cursor.js';
import { voices, guards, noteHz } from './sound.js';
import { createLight } from './light.js';
import { ANGLES, makeStrings, layoutStrings, locate, countFor, pluck, stepStrings } from './strings.js';
import poster from './thumb.webp';
import './style.css';

const COLOURS = {
  cobalt: { bg: '#05060A', deep: '#060F5C', body: '#2446FF', pale: '#86A4FF', leak: '#FF5A2A', hot: '#EEF3FF' },
  ember: { bg: '#080605', deep: '#7A1F05', body: '#FF6A1A', pale: '#FFB98A', leak: '#1F6F9E', hot: '#FFF3E8' },
  violet: { bg: '#07050B', deep: '#3A0A86', body: '#8A35FF', pale: '#CFA0FF', leak: '#FF7A3D', hot: '#F6EBFF' },
  jade: { bg: '#040807', deep: '#04483F', body: '#0FA982', pale: '#8FE8C8', leak: '#5B4BFF', hot: '#ECFFF7' },
};
const query = new URLSearchParams(location.search);
const choice = { colour: COLOURS[query.get('colour')] ? query.get('colour') : 'cobalt', angle: ANGLES[query.get('angle')] ? query.get('angle') : 'lean' };
const DT = 1 / 240;
const RETRIGGER = 0.07; // seconds before the same string can be plucked again
const LEAN = 0.0036; // strings lean this far toward a nearby hand (screen heights)

mountChrome({ title: 'Light Harp' });
const stage = document.getElementById('stage');
const harp = document.getElementById('harp');
const words = document.getElementById('words');
const cta = document.getElementById('play');
const reduced = flags.reducedMotion;

const created = await boot(stage, (el) => showNoGL(el, { poster }));
if (!created) document.documentElement.classList.add('no-harp');
else {
  const { renderer, backend } = created;
  const { U, C, colorNode } = createLight(COLOURS[choice.colour]);
  const scene = new Scene();
  scene.add(new Mesh(new PlaneGeometry(2, 2), new MeshBasicNodeMaterial({ colorNode })));
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sound = createSound({ voices, guards, accent: '#8FABFF', maxVoices: 12 });

  let strings = [];
  let simT = 0;
  let chosen = -1; // the string picked with the keyboard
  // The camera drifts very slowly, eases in at the start, and leans a little toward the hand.
  const cam = { zoom: 1.16, look: 0 };
  let view = null;
  const aim = () => {
    const t = reduced ? 0 : simT;
    const turn = reduced ? 0 : 0.022 * Math.sin(t * 0.13) + cam.look * 0.03;
    const zoom = reduced ? 1 : 1 + (cam.zoom - 1) * Math.exp(-t * 1.5) + 0.018 * Math.sin(t * 0.17);
    view = layoutStrings(strings, U.aspect.value, ANGLES[choice.angle], { turn, zoom });
  };
  const layout = () => {
    const h = innerHeight;
    const aspect = innerWidth / h;
    const n = countFor(aspect, ANGLES[choice.angle]);
    if (n !== strings.length) {
      strings = makeStrings(n);
      auto = [];
      chosen = Math.min(chosen, n - 1);
      harp.setAttribute('aria-label', `Light harp, ${n} strings. Left and right arrows choose a string, Space plucks it, Shift with an arrow strums.`);
    }
    U.aspect.value = aspect;
    U.count.value = n;
    aim();
    U.bar.value = Math.max(0.001, document.querySelector('.lab-bar').offsetHeight / h);
    U.px.value = 1 / (h * renderer.getPixelRatio());
    U.grain.value = Math.max(1, renderer.getPixelRatio());
    // offset* ignores the entrance transform, so the quiet zone never moves.
    const w = words.offsetWidth;
    const y = words.parentElement.offsetTop + words.offsetTop;
    U.quiet.value.set((words.offsetLeft + w / 2) / h, 1 - (y + words.offsetHeight / 2) / h, w / 2 / h, words.offsetHeight / 2 / h);
  };

  // --- Time ---
  let rnd;
  let auto = []; // plucks still to come: { t, i, p, d }
  let nextHum = 0;
  let recent = [];
  const queue = (list) => (auto = [...auto, ...list].sort((a, b) => a.t - b.t));
  const mid = () => (strings.length - 1) / 2;
  const strumAll = (t, gap = 0.032, d = 0.03) => queue(strings.map((_, i) => ({ t: t + i * gap, i, p: 0.45, d })));

  const G = { reveal: 0 };
  const intro = gsap.timeline({ paused: true });
  intro
    .fromTo(G, { reveal: 0 }, { reveal: 1, duration: 1.7, ease: 'power2.inOut' }, 0.05)
    .fromTo(words.children, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.2 }, 0.9);

  // The idle demo: a point of light strums across, for people who haven't found out yet.
  const GHOST = { first: matchMedia('(pointer: coarse)').matches ? 4.5 : 6.5, every: 20, times: 3, span: 2.8 };
  let touched = false;
  const ghostAt = (t) => {
    const k = Math.floor((t - GHOST.first) / GHOST.every);
    const g = (t - GHOST.first - k * GHOST.every) / GHOST.span;
    if (reduced || touched || t < GHOST.first || k >= GHOST.times || g > 1) return null;
    const a = U.aspect.value;
    const reach = Math.min(0.62, a * 0.36);
    const e = g * g * (3 - 2 * g);
    return { x: a / 2 - reach + 2 * reach * e, y: 0.8 + 0.03 * Math.sin(g * 6.3), t: t * 1000, glow: Math.sin(Math.PI * g) ** 0.6 };
  };
  let ghost = null;

  const reset = () => {
    simT = 0;
    rnd = makeRandom(4);
    strings = makeStrings(strings.length);
    cam.look = 0;
    aim();
    auto = [];
    recent = [];
    ghost = null;
    nextHum = 3.2;
    if (!reduced) strumAll(1.05, 0.7 / strings.length, 0.03);
  };

  // --- Playing ---
  // A pluck also wakes its neighbours and the same note an octave away, softly.
  const ring = (s, p, d) => {
    pluck(s, p, d, simT);
    for (const [k, share] of [[1, 0.1], [2, 0.05], [5, 0.12]]) for (const m of [strings[s.i - k], strings[s.i + k]]) if (m) m.energy = Math.min(1, m.energy + share);
    recent = recent.filter((t) => simT - t < 0.35);
    recent.push(simT);
    sound.play('pluck', { t: simT, f: noteHz(s.i, strings.length), hard: Math.min(1, Math.abs(d) * 22), x: s.u, tuned: true, gain: 1 / Math.sqrt(1 + 0.45 * (recent.length - 1)) });
  };
  // Whenever a hand's path crosses a string, it rings: faster = harder.
  const strum = (a, b) => {
    const dt = Math.max(0.004, (b.t - a.t) / 1000);
    const hits = [];
    for (const s of strings) {
      const u = locate(s, a.x, a.y);
      const v = locate(s, b.x, b.y);
      if (u.d === 0 || Math.sign(u.d) === Math.sign(v.d) || simT - s.last < RETRIGGER) continue;
      const k = u.d / (u.d - v.d);
      const p = u.p + (v.p - u.p) * k;
      if (p < 0 || p > 1) continue;
      const speed = Math.abs(v.d - u.d) / dt; // screen heights per second
      hits.push({ k, s, p, d: Math.sign(v.d - u.d) * Math.min(0.05, 0.012 + speed * 0.012) });
    }
    hits.sort((m, n) => m.k - n.k).forEach((h) => ring(h.s, h.p, h.d));
  };

  // --- Frame ---
  let hand = null; // a hovering mouse: strings lean toward it
  function frame(time) {
    if (time < simT - 1e-6) reset();
    intro.time(reduced ? intro.duration() : Math.min(time, intro.duration()));
    while (simT + DT <= time + 1e-9) {
      simT += DT;
      cam.look += ((hand ? (hand.x / U.aspect.value) * 2 - 1 : 0) - cam.look) * (1 - Math.exp(-1.6 * DT));
      aim();
      while (auto.length && auto[0].t <= simT) {
        const e = auto.shift();
        ring(strings[e.i], e.p, e.d);
      }
      if (!reduced && simT > nextHum) {
        // The harp hums to itself: a faint bead climbs one string.
        const s = strings[Math.floor(rnd() * strings.length)];
        if (s.energy < 0.1) Object.assign(s, { pulse: 0, age: 0, spark: 0.22 });
        nextHum = simT + 1.6 + rnd() * 1.6;
      }
      const g = ghostAt(simT);
      if (g && ghost) strum(ghost, g);
      ghost = g;
      const near = g ?? hand;
      const k = 1 - Math.exp(-10 * DT);
      for (const s of strings) {
        const q = near ? locate(s, near.x, near.y) : null;
        const reach = q && q.p < 1.05 ? Math.max(0, 1 - Math.abs(q.d) / 0.1) : 0;
        s.near += (reach - s.near) * k;
        s.lean += (Math.sign(q?.d ?? 0) * reach * (1 - reach) * 4 * LEAN - s.lean) * k;
      }
      stepStrings(strings, DT);
    }

    const open = reduced ? 1 : G.reveal;
    const now = reduced ? 6 : simT;
    U.time.value = now;
    U.from.value.set(view.vp[0], view.vp[1], view.first, view.step);
    const a = U.aspect.value;
    U.key.value.set(a * (0.66 + 0.07 * Math.sin(now * 0.16)), 0.66 + 0.07 * Math.sin(now * 0.21 + 1), 1.12 + 0.08 * Math.sin(now * 0.33), Math.min(1, open * 1.6));
    const still = reduced ? 0 : 1; // reduced motion: strings light up but don't move
    strings.forEach((s, i) => {
      const x = s.k + 0.5; // blade position, 0 in the middle
      const lift = Math.min(1, Math.max(0, open * 1.9 - 0.9 * Math.min(1, Math.abs(x) / 5))); // opens from the middle out
      U.line.array[i].set(s.from[0], s.from[1], s.dir[0], s.dir[1]);
      U.body.array[i].set(s.len, (s.sway + s.lean) * still, s.shine, Math.hypot(...s.env) * still);
      const amount = 1.14 * Math.exp(-((x / 1.95) ** 2)) + 0.05 + 0.08 * Math.sin(now * 0.31 + i * 1.7) * Math.exp(-((x / 4) ** 2)) + s.near * 0.12 + (i === chosen ? 0.35 : 0);
      U.fill.array[i].set(0.15 * Math.sin(now * 0.21 + i * 0.9) - x * 0.07 - (1 - lift) * 0.7, (0.4 * Math.exp(-((x / 3.4) ** 2)) + 0.17) * (0.4 + 0.6 * lift), amount * lift, i * 2.1);
      U.beat.array[i].set(s.pulse, s.age * 0.95, Math.exp(-s.age * 2.8) * s.spark * still, s.near);
    });
    U.ghost.value.set(ghost?.x ?? 0, ghost?.y ?? 0, ghost?.glow ?? 0);
    const c = strings[chosen];
    if (c) {
      const X = (y) => c.from[0] + (c.dir[0] / c.dir[1]) * (y - c.from[1]);
      const Y = (px) => c.from[1] + (c.dir[1] / c.dir[0]) * (px - c.from[0]);
      const a = U.aspect.value;
      const x = Math.min(a - 0.05, Math.max(0.05, X(0.12)));
      U.mark.value.set(x, x === X(0.12) ? 0.12 : Y(x), 1);
    } else U.mark.value.z = 0;
    renderer.render(scene, camera);
  }

  // --- Hands ---
  const at = (e) => ({ x: e.clientX / innerHeight, y: 1 - e.clientY / innerHeight, t: e.timeStamp });
  const hands = new Map();
  const play = () => {
    touched = true;
    chosen = -1;
  };
  // On window, so strumming works right across the words and the button.
  addEventListener('pointermove', (e) => {
    if (lab.paused) return;
    const q = at(e);
    const last = hands.get(e.pointerId);
    if (last && last.x === q.x && last.y === q.y) return; // browsers send one empty move after loading
    const busy = document.documentElement.classList.contains('lab-open') || e.target.closest?.('.lab-bar');
    if (last && !busy) {
      if (Math.hypot(q.x - last.x, q.y - last.y) > 0.002) touched = true;
      strum(last, q);
      if (e.pointerType === 'mouse') hand = q;
    }
    hands.set(e.pointerId, q);
  });
  harp.addEventListener('pointerdown', (e) => {
    if (lab.paused || e.button > 0) return;
    const q = at(e);
    play();
    hands.set(e.pointerId, q);
    const under = strings.map((s) => ({ s, ...locate(s, q.x, q.y) })).filter((m) => m.d >= 0).pop();
    if (under) ring(under.s, under.p, 0.04);
  });
  const lift = (e) => {
    if (e.pointerType !== 'mouse') hands.delete(e.pointerId);
  };
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);
  document.documentElement.addEventListener('pointerleave', () => {
    hands.clear();
    hand = null;
  });

  cta.addEventListener('click', () => {
    if (lab.paused) document.querySelector('.lab-pause')?.click();
    const fresh = sound.offer(); // the click is the permission browsers want
    play();
    auto = [];
    strumAll(simT + (fresh ? 0.15 : 0.02), 0.042, 0.036);
  });
  harp.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || lab.paused) return;
    const n = strings.length;
    const from = chosen < 0 ? mid() : chosen;
    const dir = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (dir) {
      touched = true;
      if (e.shiftKey) {
        const list = [];
        for (let i = from, k = 0; i >= 0 && i < n; i += dir, k++) list.push({ t: simT + k * 0.032, i, p: 0.45, d: 0.034 * dir });
        auto = list; // a new strum replaces the one still playing
        chosen = dir < 0 ? 0 : n - 1;
      } else chosen = chosen < 0 ? from : Math.min(n - 1, Math.max(0, chosen + dir));
    } else if (e.key === 'Home' || e.key === 'End') chosen = e.key === 'Home' ? 0 : n - 1;
    else if (e.key === ' ' || e.key === 'Enter') {
      touched = true;
      chosen = from;
      if (!e.repeat) ring(strings[from], 0.45, 0.04);
    } else return;
    e.preventDefault();
  });
  harp.addEventListener('focus', () => {
    if (harp.matches(':focus-visible') && chosen < 0) chosen = mid();
  });
  harp.addEventListener('blur', () => (chosen = -1));

  // A plectrum of light: it stretches with speed, and gathers when you hold still.
  createCursor({
    area: harp,
    className: 'pick',
    html: '<i class="halo"></i><i class="core"></i>',
    update(el, s) {
      const quick = Math.min(1, s.speed / 1800);
      const calm = Math.min(1, Math.max(0, s.still - 0.2) / 0.6);
      const turn = Math.atan2(s.vy, s.vx).toFixed(3);
      el.children[0].style.transform = `translate(-50%, -50%) rotate(${turn}rad) scale(${(1 + quick * 1.2 + s.squash * 0.3).toFixed(3)}, ${(1 - quick * 0.35 + s.squash * 0.3).toFixed(3)})`;
      el.children[0].style.opacity = (0.5 + calm * 0.4).toFixed(3);
      el.children[1].style.transform = `translate(-50%, -50%) rotate(${turn}rad) scale(${(1 + quick * 1.5 - s.squash * 0.3).toFixed(3)}, ${(1 - quick * 0.3 - s.squash * 0.3).toFixed(3)})`;
    },
  });

  // --- Choices in the Theory panel ---
  const paint = (now) => {
    const P = COLOURS[choice.colour];
    for (const [name, hex] of Object.entries(P)) {
      const to = new Color(hex);
      if (now) C[name].value.copy(to);
      else gsap.to(C[name].value, { r: to.r, g: to.g, b: to.b, duration: 0.6, ease: 'power2.inOut', overwrite: true });
    }
    document.documentElement.style.setProperty('--harp', P.body);
    document.documentElement.style.setProperty('--harp-ring', P.leak);
  };
  for (const input of document.querySelectorAll('#lab-theory .choices input')) {
    input.checked = choice[input.name] === input.value;
    input.addEventListener('change', () => {
      choice[input.name] = input.value;
      if (input.name === 'colour') paint(reduced || flags.freeze);
      else layout();
    });
  }
  paint(true);

  layout();
  reset();
  addEventListener('resize', layout);
  document.fonts.ready.then(layout);

  lab.strum = (d = 0.034, gap = 0.032) => ((auto = []), strumAll(simT, gap, d));
  lab.pluck = (i, d = 0.04, p = 0.45) => ring(strings[i], p, d);
  lab.strings = () => strings.map((s) => ({ last: s.last, energy: s.energy, env: s.env[0], x: s.from[0] + (s.dir[0] / s.dir[1]) * (0.5 - s.from[1]) })); // x where it crosses mid-height
  lab.harp = () => ({ ...choice, chosen, touched, ghost: !!ghost, queued: auto.length });
  await startLoop(renderer, frame);
  setReady(backend);
}
