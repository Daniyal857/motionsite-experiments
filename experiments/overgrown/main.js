import { DataTexture, HalfFloatType, LinearFilter, OrthographicCamera, RenderTarget, RGBAFormat, Scene, UnsignedByteType } from 'three/webgpu';
import { flags, lab, makeRandom, setReady } from '../../src/lab/hooks.js';
import { boot } from '../../src/lab/renderer.js';
import { startLoop } from '../../src/lab/clock.js';
import { mountChrome, showNoGL } from '../../src/lab/chrome.js';
import { createSound } from '../../src/lab/sound.js';
import { createCursor } from '../../src/lab/cursor.js';
import { createPace } from '../../src/lab/pace.js';
import { carve } from './letters.js';
import { createLife } from './life.js';
import { createGarden, IVY, TILT } from './garden.js';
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
const handed = !!document.querySelector('.lab-loader'); // the loader is on screen: start lit, it fades into us
const lead = document.getElementById('lead');
const foot = document.getElementById('foot');
let word = tidy(new URLSearchParams(location.search).get('word')).trim() || 'Grow';
field.value = word;
title.textContent = word;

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
  const picture = () => new RenderTarget(4, 4, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
  const relief = picture();
  const light = picture();
  const small = Math.min(innerWidth, innerHeight) < 500;
  const garden = createGarden({ shape: shapeMap, life: lifeMap, relief: relief.texture, lightMap: light.texture, blades: small ? 15000 : 32000, flowers: small ? 180 : 320, drops: small ? 150 : 340 });
  // Sharp enough for leaves this small; more pixels would only cost frames.
  if (!flags.freeze && renderer.getPixelRatio() > 1.5) {
    renderer.setPixelRatio(1.5);
    renderer.setSize(innerWidth, innerHeight);
  }
  const { U } = garden;
  const life = createLife();
  const scene = new Scene();
  scene.add(garden.plane, garden.mossMesh, garden.flowerMesh, garden.butterfly, garden.front, ...garden.shower);
  const passes = [[relief, garden.reliefPass], [light, garden.lightPass]].map(([target, mesh]) => {
    const s = new Scene();
    s.add(mesh);
    return [target, s];
  });
  const camera = new OrthographicCamera(-1, 1, 0.5, -0.5, 0, 12);
  camera.position.set(0, -5 * Math.sin(TILT), 5 * COS);
  camera.lookAt(0, 0, 0);

  let aspect = 1;
  let view = null;
  let drawn = 0; // frames since the layout
  let flowers = [];
  let extent = { left: -0.5, right: 0.5, y: 0 };
  let simT = 0;
  let born = 0; // when this word was planted
  // The weather: null → { t, x, y, let: null | time it was let go, short }.
  let rain = null;
  let wave = null; // the bloom spreading after rain: { t, x, y }
  let wet = 0;
  let soak = 0; // the wall itself: wets in seconds, dries slowly
  let breeze = 0;
  let gold = 1;
  let look = 0;
  let fly = null; // the butterfly: { x, y, z, turn, to, t, rest }
  let nextFly = 4.5;
  let rnd = makeRandom(31);

  await document.fonts.load('800 100px Inter').catch(() => {});

  const plantWord = () => {
    const place = { y: aspect < 1 ? 0.1 : innerHeight < 480 ? 0.06 : 0.05, width: aspect * (aspect < 1 ? 0.82 : 0.72), height: aspect < 1 ? 0.24 : 0.4 };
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
    rain = wave = null;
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
    relief.setSize(Math.round((900 * view.wide) / view.tall), 900);
    light.setSize(Math.round((600 * view.wide) / view.tall), 600);
    drawn = 0;
    U.aspect.value = aspect;
    // Keep leaf shadows off the words on the wall.
    const calm = (el, u) => {
      const r = el.getBoundingClientRect();
      u.set((r.left + r.width / 2) / innerHeight - aspect / 2, (0.5 - (r.top + r.height / 2) / innerHeight) / COS, r.width / 2 / innerHeight + 0.01, r.height / 2 / innerHeight / COS + 0.012);
    };
    calm(lead, U.calm.value);
    calm(foot, U.calm2.value);
    const keep = (el, u) => {
      const r = el.getBoundingClientRect();
      u.set((r.left + r.width / 2) / innerHeight, 1 - (r.top + r.height / 2) / innerHeight, r.width / 2 / innerHeight, r.height / 2 / innerHeight);
    };
    keep(foot, U.free.value);
    keep(lead, U.free2.value);
    // Two branches reach into the corners, close to the lens: leaves in pairs along each stem.
    const leaf = makeRandom(17);
    const wideness = Math.min(1, 0.42 + aspect * 0.36);
    for (let i = 0; i < IVY; i++) {
      const low = i < 8;
      const k = low ? i / 7 : (i - 8) / 4;
      const side = i % 2 ? 1 : -1;
      const x = low ? -0.05 + k * 0.33 * wideness : aspect + 0.05 - k * 0.27 * wideness;
      // On a phone the lower corner belongs to the words, and the upper branch stays above them.
      const y = low ? (aspect < 1 ? -9 : 0.02 + k * 0.15) : (aspect < 1 ? 1.03 : 1.0) - k * 0.11;
      const along = low ? 0.42 : Math.PI + 0.38;
      U.ivy.array[i].set(x, y, along + side * (0.55 + leaf() * 0.35), (0.19 + leaf() * 0.09) * wideness);
    }
    plantWord();
  };

  // --- Hands ---
  const hands = new Map();
  let marker = null;
  const spot = { x: 0, y: 0, on: 0 };
  // From the screen to the face of the letters.
  const at = (e) => ({ x: e.clientX / innerHeight - aspect / 2, y: (0.5 - e.clientY / innerHeight) / COS - 0.05 * Math.tan(TILT) });

  const sweep = (age, span, radius, amount, top) => {
    const e = age / span;
    if (e < 0 || e > 1.02) return;
    const x = extent.left - 0.05 + (extent.right - extent.left + 0.1) * e;
    const y = extent.y + Math.sin(e * 17) * extent.tall * 0.26;
    life.plant({ x, y }, { x, y }, radius, amount, top);
  };
  const overWord = (q) => q.x > extent.left - 0.06 && q.x < extent.right + 0.06 && Math.abs(q.y - extent.y) < extent.tall * 0.37 + 0.04;
  const startRain = (x, y, hand = null) => {
    if (reduced) return;
    rain = { t: simT, x, y, hand, pressed: !!hand?.down, id: [...hands].find(([, h]) => h === hand)?.[0], over: 0 };
    wave = null;
    sound.play('thunder', { t: simT });
  };
  const stopRain = () => {
    rain.over = simT;
    wave = { t: simT, x: rain.x, y: rain.y };
    sound.play('sun', { t: simT });
    if (fly) fly.rest = 0;
    else nextFly = Math.min(nextFly, simT + 0.6);
  };
  // The butterfly drifts in, sits on an open flower for a while, and leaves when a hand comes near.
  const flutter = () => {
    if (reduced) return;
    if (!fly) {
      if (simT < nextFly) return;
      const side = rnd() < 0.5 ? -1 : 1;
      fly = { x: (side * aspect) / 2 + side * 0.08, y: 0.1 + rnd() * 0.3, z: 0.2, turn: 0, to: null, rest: 0, visits: 1 + Math.floor(rnd() * 3), beat: 0 };
    }
    const hand = [...hands.values()].find((h) => Math.hypot(h.x - fly.x, h.y - fly.y) < 0.1);
    if (fly.rest > 0 && !hand) {
      fly.rest -= DT;
      fly.beat += DT * 2.4;
      return;
    }
    if (hand) [fly.rest, fly.to] = [0, null];
    if (!fly.to) {
      const open = flowers.filter((f) => f.open);
      if (fly.visits-- > 0 && open.length) fly.to = open[Math.floor(rnd() * open.length)];
      else [fly.to, fly.leaving] = [{ x: (fly.x > 0 ? 1 : -1) * (aspect / 2 + 0.15), y: 0.55 }, true];
    }
    const dx = fly.to.x - fly.x;
    const dy = fly.to.y - fly.y;
    const far = Math.hypot(dx, dy);
    const v = Math.min(0.42, 0.1 + far * 0.9);
    fly.x += ((dx / (far || 1)) * v + Math.sin(simT * 7.3) * 0.09 * Math.min(1, far * 4)) * DT;
    fly.y += ((dy / (far || 1)) * v + Math.cos(simT * 5.1) * 0.11 * Math.min(1, far * 4)) * DT;
    fly.z += ((far < 0.06 && !fly.leaving ? 0.1 : 0.2) - fly.z) * (1 - Math.exp(-4 * DT));
    fly.turn += (Math.atan2(-dx, Math.max(0.05, Math.abs(dy) + 0.05)) * 0.7 - fly.turn) * (1 - Math.exp(-5 * DT));
    fly.beat += DT * 26;
    if (far < 0.012) {
      if (fly.leaving) {
        fly = null;
        nextFly = simT + 16 + rnd() * 18;
      } else [fly.rest, fly.to] = [3 + rnd() * 4, null];
    }
  };

  function step() {
    simT += DT;
    const age = simT - born;
    if (!reduced) {
      // The garden arrives by itself once the sun has reached the letters: two passes, left to right.
      sweep(age - 1.15, 2.1, 0.16 + extent.tall * 0.2, 0.06, REST);
      sweep(age - 1.8, 2.3, 0.2 + extent.tall * 0.25, 0.05, REST);
    }
    let on = null;
    let pull = 0; // how fast the hand moves, screen heights a second
    for (const h of hands.values()) {
      pull = Math.max(pull, Math.hypot(h.x - h.from.x, h.y - h.from.y) / DT);
      if (h.fresh > 0 || h.down) {
        life.plant(h.from, h, h.down ? 0.1 : 0.085, h.down ? 0.07 : 0.05, 1);
        on = h;
      }
      const moved = Math.hypot(h.x - h.from.x, h.y - h.from.y) > 0.0015;
      h.held = moved ? 0 : (h.held ?? 0) + DT;
      // Hold still over the word and a cloud comes. Move on, or let go, and the sun returns.
      // A resting mouse gets one shower, which passes; it must travel before the next. Pressing keeps it raining.
      if (h.spent && (h.down || Math.hypot(h.x - h.spent.x, h.y - h.spent.y) > 0.25) && simT - h.spent.t > (h.down ? 0.5 : 5)) h.spent = null;
      if (h.held > (h.down ? 0.55 : 1.1) && !rain && !wave && !h.spent && overWord(h)) {
        startRain(h.x, h.y, h);
        h.spent = { x: h.x, y: h.y, t: simT };
      }
      if (rain?.hand === h && !rain.over && (moved || (rain.pressed ? !h.down : simT - rain.t > 3.2))) stopRain();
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
    }
    // A hand through the leaves is only air: a low, slow breeze that follows how fast it moves.
    const swift = on && life.at(on.x, on.y) > 0.3 ? Math.min(1, pull * 1.1) : 0;
    breeze += (swift - breeze) * (1 - Math.exp(-(swift > breeze ? 2.2 : 1.1) * DT));
    if (breeze > 0.03) sound.loop('breeze', { gain: 0.085 * breeze, f: 300 + 160 * breeze, q: 0.4 });
    if (rain && !rain.over && !hands.has(rain.id) && rain.hand) stopRain(); // the hand left the window
    if (rain && !rain.hand && !rain.over && simT - rain.t > 1.5) stopRain();
    wet += ((rain && !rain.over ? 1 : 0) - wet) * (1 - Math.exp(-(rain && !rain.over ? 3.4 : 1.6) * DT));
    soak += rain && !rain.over ? DT * wet * 0.34 : -DT * 0.13;
    soak = Math.min(1, Math.max(0, soak));
    const wantGold = rain && !rain.over ? 0.5 : wave && simT - wave.t < 2.6 ? 1.16 : 1;
    gold += (wantGold - gold) * (1 - Math.exp(-(wantGold < 1 ? 3.2 : 2.2) * DT));
    if (wet > 0.05 && rain && !rain.over) sound.loop('rain', { gain: 0.16 * wet, f: 2300, q: 0.35 });
    if (rain?.over && simT - rain.over > 0.5) rain = null;
    if (wave) {
      // Everything opens, outward from where you held.
      const r = (simT - wave.t) * 0.95;
      const steps = 14;
      for (let k = 0; k < steps; k++) {
        const a = (k / steps) * 6.2832 + simT * 3;
        const q = { x: wave.x + Math.cos(a) * r, y: wave.y + Math.sin(a) * r };
        life.plant(q, q, 0.09 + r * 0.3, 0.16, 1);
      }
      if (r < 0.2) life.plant(wave, wave, 0.2, 0.2, 1);
      if (r > aspect + 0.6) {
        life.fill(1);
        wave = null;
      }
    }
    look += (((on ?? { x: 0 }).x / aspect) * 2 - look) * (1 - Math.exp(-1.4 * DT));
    flutter();
    spot.on += ((on && !reduced ? 1 : 0) - spot.on) * (1 - Math.exp(-(on ? 12 : 3.5) * DT));
    life.step(DT);
    for (const f of flowers) {
      if (rain && !rain.over && wet > 0.6) f.open = false; // folded: each will ring again when it opens
      else if (!f.open && life.at(f.x, f.y) > f.at && (!wave || Math.hypot(f.x - wave.x, f.y - wave.y) < (simT - wave.t) * 0.95)) {
        f.open = true;
        sound.play('bloom', { t: simT, f: noteOf((f.x - extent.left) / Math.max(0.1, extent.right - extent.left)), x: (f.x / aspect) * 2, tuned: true });
      }
    }
  }
  const reset = () => {
    simT = 0;
    rnd = makeRandom(31);
    fly = null;
    nextFly = 4.5;
    wet = look = soak = breeze = 0;
    gold = 1;
    plantWord();
    spot.on = 0;
  };
  const pace = createPace(renderer);
  function frame(time) {
    pace();
    if (time < simT - 1e-6) reset();
    while (simT + DT <= time + 1e-9) step();
    U.time.value = reduced ? 3 : simT;
    U.wind.value = reduced ? 0 : 0.55 + 0.75 * Math.max(0, Math.sin(simT * 0.53)) ** 3 + wet * 0.5; // calm, then a gust
    // Opening shot: out of focus, the sun swings round, the lens finds the letters.
    const ease = (v) => 1 - (1 - Math.min(1, Math.max(0, v))) ** 3;
    const rise = reduced ? 1 : ease((simT - 0.35) / 1.5);
    const az = 2.55 - 0.62 * (1 - rise) + (reduced ? 0 : 0.03 * Math.sin(simT * 0.05));
    const up = 0.12 + 0.33 * rise;
    const flat = Math.sqrt(1 - up * up);
    U.sun.value.set(Math.cos(az) * flat, Math.sin(az) * flat, up);
    U.fade.value = reduced || handed ? 1 : Math.min(1, simT / 0.4);
    const blur = reduced ? 0 : 14 * (1 - ease((simT - 0.25) / 0.95));
    renderer.domElement.style.filter = blur > 0.15 ? `blur(${blur.toFixed(1)}px)` : '';
    for (const [el, at] of [[lead, 0.9], [foot, 1.5]]) {
      const e = reduced ? 1 : ease((simT - at) / 0.8);
      el.style.opacity = e;
      el.style.transform = `translateY(${((1 - e) * 12).toFixed(1)}px)`;
    }
    U.gold.value = gold;
    U.rain.value = wet;
    U.soak.value = soak;
    for (const m of garden.shower) m.visible = wet > 0.01;
    U.look.value = reduced ? 0 : look;
    U.wave.value.set(wave?.x ?? 0, wave?.y ?? 0, wave ? (simT - wave.t) * 0.95 : 0, 0);
    U.hand.value.set(spot.x, spot.y, spot.on);
    garden.butterfly.visible = !!fly;
    if (fly) {
      U.fly.value.set(fly.x, fly.y - 0.1, fly.turn, fly.z);
      U.beat.value = 0.62 + 0.62 * Math.sin(fly.beat);
    }
    life.write();
    lifeMap.needsUpdate = true;
    // The relief and its light change slowly: they take turns, one a frame.
    passes.forEach(([target, s], i) => {
      if (!flags.freeze && drawn > 1 && drawn % 2 !== i) return;
      renderer.setRenderTarget(target);
      renderer.render(s, camera);
    });
    renderer.setRenderTarget(null);
    drawn++;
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
  // The button brings the same weather as a held hand: a short shower, then everything opens.
  const bloomAll = () => {
    if (reduced) return life.fill(1);
    if (!rain) startRain((extent.left + extent.right) / 2, extent.y);
  };
  document.getElementById('tools').addEventListener('submit', (e) => {
    e.preventDefault();
    field.blur();
    if (lab.paused) document.querySelector('.lab-pause')?.click();
    takeWord(); // Enter right after typing: plant the new word first, then bloom it
    sound.offer();
    bloomAll();
  });

  // A seed. Its hairs lean against the wind of your hand; hold still and it settles into the moss.
  createCursor({
    area: plot,
    className: 'seed',
    html: `<svg viewBox="-24 -34 48 48" width="48" height="48"><g class="hairs" stroke="#fffdf2" stroke-width="1.5" stroke-linecap="round" fill="none"><path d="M0-3V-17M0-17l-11-8M0-17l-6-11.500M0-17V-31M0-17l6-11.500M0-17l11-8"/><g fill="#fffdf2" stroke="none"><circle cx="-11" cy="-25" r="1.600"/><circle cx="-6" cy="-28.500" r="1.600"/><circle cy="-31" r="1.600"/><circle cx="6" cy="-28.500" r="1.600"/><circle cx="11" cy="-25" r="1.600"/></g></g><ellipse class="grain" rx="2.900" ry="4.200" fill="#5E3F1C" stroke="#fffdf2" stroke-width="1"/></svg><i class="ring"></i>`,
    update(el, s, dt) {
      const want = Math.max(-0.9, Math.min(0.9, -s.vx / 900));
      s.lean = (s.lean ?? 0) + ((s.leanV = ((s.leanV ?? 0) + (want - (s.lean ?? 0)) * 150 * dt) * Math.exp(-11 * dt)) * dt || 0);
      const settle = Math.min(1, Math.max(0, s.still - 0.15) / 0.95);
      el.children[0].style.transform = `translate(-24px, ${(-34 + settle * 3 + s.squash * 3).toFixed(2)}px)`;
      el.querySelector('.hairs').style.transform = `rotate(${(s.lean + (reduced ? 0 : Math.sin(s.t * 2.1) * 0.05)).toFixed(3)}rad) scale(${(1 + s.squash * 0.16 - settle * 0.1).toFixed(3)})`;
      el.children[1].style.transform = `translate(-50%, -50%) scale(${(0.3 + settle * 0.7).toFixed(3)})`;
      el.children[1].style.opacity = (settle * 0.9).toFixed(3);
    },
  });

  layout();
  let later;
  let laidOut = innerWidth;
  const refit = () => {
    laidOut = innerWidth;
    layout();
  };
  addEventListener('resize', () => {
    clearTimeout(later);
    // A phone's keyboard changes only the height: don't replant for that. Turning the phone changes the width.
    later = setTimeout(() => (document.activeElement !== field || innerWidth !== laidOut) && refit(), 140);
  });
  field.addEventListener('blur', () => setTimeout(() => Math.abs(innerWidth / innerHeight - aspect) > 0.01 && refit(), 350));

  lab.plant = (x, y, r = 0.1) => life.plant({ x, y }, { x, y }, r, 1, 1);
  lab.bloom = bloomAll;
  lab.rain = (on = true) => (on ? startRain((extent.left + extent.right) / 2, extent.y, null) : rain && stopRain());
  lab.garden = () => ({ word, rain: +wet.toFixed(3), soak: +soak.toFixed(3), raining: !!rain && !rain.over, butterfly: !!fly, life: life.amount(), open: flowers.filter((f) => f.open).length, flowers: flowers.length, marker, extent });
  lab.lifeAt = (x, y) => life.at(x, y);
  await startLoop(renderer, frame);
  setReady(backend);
}
