import { CanvasTexture, DataTexture, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicNodeMaterial, NoColorSpace, OrthographicCamera, PlaneGeometry, RenderTarget, RGBAFormat, Scene, UnsignedByteType } from 'three/webgpu';
import gsap from 'gsap';
import { flags, lab, makeRandom, setReady } from '../../src/lab/hooks.js';
import { boot } from '../../src/lab/renderer.js';
import { startLoop } from '../../src/lab/clock.js';
import { mountChrome, showNoGL } from '../../src/lab/chrome.js';
import { createSound } from '../../src/lab/sound.js';
import { createCursor } from '../../src/lab/cursor.js';
import { createPace } from '../../src/lab/pace.js';
import { drawFerns } from './ferns.js';
import { createGlass } from './glass.js';
import { createLight, LAMPS, DROPS, FLAKES } from './light.js';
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
const handed = !!document.querySelector('.lab-loader'); // the loader is on screen: start lit, it fades into us

const created = await boot(stage, (el) => showNoGL(el, { poster }));
if (!created) document.documentElement.classList.add('no-ice');
else {
  const { renderer, backend } = created;
  const sound = createSound({ voices, guards, accent: '#FFC68A', maxVoices: 9 });
  const glass = createGlass();
  // Fine enough for this soft picture; more pixels would only cost frames.
  if (!flags.freeze && renderer.getPixelRatio() > 1.5) {
    renderer.setPixelRatio(1.5);
    renderer.setSize(innerWidth, innerHeight);
  }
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

  const { U, outsideNode, windowNode, lamps: lights, shine, walker: figure, drops, flakes: chips } = createLight({ outside: outside.texture, ferns: fernMap, glass: glassMap });
  const street = quad(new MeshBasicNodeMaterial({ colorNode: outsideNode }));
  const window_ = quad(new MeshBasicNodeMaterial({ colorNode: windowNode }));
  street.add(lights, shine, figure);
  window_.add(drops, chips);
  const fill = (mesh, list, put) => {
    const { place, extra } = mesh.geometry.attributes;
    list.forEach((d, i) => put(d, i, place, extra));
    mesh.geometry.instanceCount = list.length;
    mesh.visible = list.length > 0;
    place.needsUpdate = extra.needsUpdate = true;
  };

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
    outside.setSize(Math.round(420 * Math.min(2, aspect)), 420); // it is out of focus anyway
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
      l.soft = soft;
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
  let breath = null; // { t, x, y, big }
  let car = null; // { t, dir }
  let nextCar = 7;
  let walker = null; // { t, dir }
  let nextWalk = 3.5;
  let flakes = [];
  let ring = null; // { t, x, y }
  let idle = 0;
  let doodle = null; // the one smile we draw to show that fog can be written on
  let smiled = false;
  let thaw = 0;
  let brush = 0;
  let ghost = null;
  const intro = gsap.timeline({ paused: true });
  intro.fromTo(words.children, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.14 }, 0.95);
  const reset = () => {
    simT = 0;
    rnd = makeRandom(5);
    breath = null;
    thaw = brush = 0;
    car = walker = ring = doodle = null;
    flakes = [];
    nextCar = 7;
    nextWalk = 3.5;
    idle = 0;
    smiled = false;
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

  const CROSS = 5.2; // seconds a car takes to pass
  const callCar = (dir) => {
    if (car) return false;
    car = { t: simT, dir };
    sound.play('car', { t: simT, x: -dir * 0.6 });
    return true;
  };
  const exhale = (x, y) => {
    const big = breath || simT - lastBreath < 7;
    lastBreath = simT;
    breath = { t: simT, x, y, big };
    touched = true;
    sound.play('breath', { t: simT });
  };
  let lastBreath = -99;
  const knock = (x, y) => {
    ring = { t: simT, x, y };
    const fell = glass.crack({ x, y }, 0.13);
    sound.play('knock', { t: simT, x: (x / aspect) * 2 - 1 });
    const n = reduced ? 0 : Math.min(FLAKES, Math.round(fell / 9));
    for (let k = 0; k < n && flakes.length < FLAKES; k++) {
      const a = rnd() * 6.283;
      const r = Math.sqrt(rnd()) * 0.11;
      flakes.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, v: rnd() * 0.12 - 0.05, drift: Math.cos(a) * 0.05, turn: rnd() * 6.283, spin: (rnd() - 0.5) * 9, size: 0.008 + rnd() ** 2 * 0.017 });
    }
    if (n > 3) sound.play('powder', { t: simT });
  };

  function step() {
    simT += DT;
    const clear = reduced ? 1 : Math.min(1, Math.max(0, (simT - 0.7) / 0.5));
    // Frost races in at first, then takes its time.
    const speed = simT < 1.1 && !reduced ? 1.75 : 0.085;
    let on = null;
    let stroke = 0; // how fast a finger writes in the fog, 0 … 1
    for (const h of hands.values()) {
      if (h.x === h.from.x && h.y === h.from.y) h.held += DT;
      else h.held = Math.max(0, h.held - DT * 3);
      if (h.fresh > 0 || h.down) {
        if (glass.fogAt(h.x, h.y) > 0.14 || h.writing > 0) {
          // In fog a fingertip writes; the warmth of the whole hand would spoil the line.
          h.writing = glass.fogAt(h.x, h.y) > 0.14 ? 0.25 : h.writing - DT;
          glass.rub(h.from, h, 0.0135);
          if (!reduced && rnd() < Math.hypot(h.x - h.from.x, h.y - h.from.y) * 26) glass.bead(h.x + (rnd() - 0.5) * 0.012, h.y - 0.011 - rnd() * 0.004, 0.0016 + rnd() ** 2 * 0.0048, rnd);
          stroke = Math.max(stroke, Math.min(1, Math.hypot(h.x - h.from.x, h.y - h.from.y) / DT / 0.9));
        } else glass.warm(h.from, h, 0.08 + Math.min(0.08, h.held * 0.06) + (h.down ? 0.02 : 0), h.down ? 1.6 : 1.4);
        on = h;
      }
      // Hold still for a moment and you breathe on that spot.
      if (h.down && h.held > 0.65 && !h.breathed && glass.fogAt(h.x, h.y) < 0.14) {
        h.breathed = true;
        exhale(h.x, h.y);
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
      // In, out, melt, afterglow.
      const age = simT - breath.t;
      const size = breath.big ? 1.25 : 1;
      if (age > 0.4 && age < 1.5) glass.mist(breath, (0.2 + 0.56 * (1 - Math.exp(-(age - 0.4) * 2.6))) * size, 0.03);
      if (age > 0.85 && age < 2.3) glass.thaw(breath, (0.12 + 0.4 * (1 - Math.exp(-(age - 0.85) * 2.1))) * size, 0.95);
      if (age > 2.6) {
        if (!smiled && !reduced) {
          smiled = true;
          doodle = { t: simT + 0.3, x: aspect < 1 ? aspect * 0.5 : aspect * 0.5 + 0.27, y: 0.23, last: null, stroke: -1 };
        }
        breath = null;
      }
    }
    if (doodle && simT > doodle.t) {
      // Two eyes and a smile, drawn by nobody.
      const e = (simT - doodle.t) / 1.5;
      const stroke = e < 0.16 ? 0 : e < 0.32 ? 1 : 2;
      const u = stroke === 2 ? (e - 0.38) / 0.62 : ((e % 0.16) / 0.16);
      if (e > 1) doodle = null;
      else if (u >= 0) {
        const q = stroke < 2 ? { x: doodle.x + (stroke ? 0.026 : -0.026), y: doodle.y + 0.03 - u * 0.022 } : { x: doodle.x - Math.cos(Math.PI * u) * 0.055, y: doodle.y - 0.018 - Math.sin(Math.PI * u) * 0.036 };
        glass.rub(doodle.stroke === stroke ? doodle.last : q, q, 0.011);
        doodle.stroke = stroke;
        doodle.last = q;
      }
    }
    // The street has a life of its own.
    idle = on || breath ? 0 : idle + DT;
    if (!reduced) {
      if (!car && simT > nextCar) callCar(rnd() < 0.5 ? 1 : -1);
      if (car && simT - car.t > CROSS) {
        car = null;
        nextCar = simT + 22 + rnd() * 16;
      }
      if (!walker && simT > nextWalk) walker = { t: simT, dir: rnd() < 0.5 ? 1 : -1 };
      if (walker && simT - walker.t > 15) {
        walker = null;
        nextWalk = simT + 20 + rnd() * 25;
      }
    }
    for (const f of flakes) {
      f.v += 0.95 * DT;
      f.y -= f.v * DT;
      f.x += f.drift * DT;
      f.turn += f.spin * DT;
    }
    flakes = flakes.filter((f) => f.y > -0.06);
    if (ring && simT - ring.t > 1) ring = null;
    if (on) Object.assign(spot, { x: on.x, y: on.y });
    spot.warm += ((on ? 1 : 0) - spot.warm) * (1 - Math.exp(-(on ? 9 : 2.4) * DT));
    look += (((on ?? { x: aspect / 2 }).x / aspect) * 2 - 1 - look) * (1 - Math.exp(-1.2 * DT));

    const { melted, x } = glass.step(DT, speed, clear, rnd, reduced);
    const pan = (x / aspect) * 2 - 1;
    // Melting is a warm hush, like a slow breath: louder and a little brighter the more gives way.
    thaw += (Math.min(1, melted / 9) - thaw) * (1 - Math.exp(-(melted > 0.3 ? 5 : 2.2) * DT));
    if (thaw > 0.03 && simT > 2) sound.loop('melt', { gain: 0.085 * thaw, f: 320 + 220 * thaw, q: 0.45 });
    // Writing in fog: one long brush of air with a low warm note far beneath it, rising and sinking with the
    // finger. No beginnings and ends, so it never scratches.
    brush += (stroke - brush) * (1 - Math.exp(-(stroke > brush ? 3.2 : 1.5) * DT));
    if (brush > 0.02 && simT > 2) {
      sound.loop('brush', { gain: 0.075 * brush, f: 240 + 170 * brush, q: 0.35 });
      sound.loop('under', { gain: 0.035 * brush, f: 146.8, tone: true });
    }
    if (glass.drops.some((d) => d.v > 0.2) && rnd() < DT * 0.55) sound.play('drip', { t: simT, x: pan, gain: 0.55 });
  }

  const pace = createPace(renderer, (ratio) => {
    U.px.value = 1 / (innerHeight * ratio);
    U.grain.value = Math.max(1, ratio);
  });

  let drawn = 0;
  function frame(time) {
    pace();
    if (time < simT - 1e-6) reset();
    intro.time(reduced ? intro.duration() : Math.min(time, intro.duration()));
    while (simT + DT <= time + 1e-9) step();
    const now = reduced ? 4 : simT;
    U.time.value = now;
    U.look.value = reduced ? 0 : look;
    U.seed.value = reduced ? 0 : Math.floor(simT * 24) % 97;
    const carAge = car ? (simT - car.t) / CROSS : 0;
    const ease = (e) => e * e * (3 - 2 * e);
    const carOn = car ? ease(Math.min(1, carAge * 5)) * ease(Math.min(1, (1 - carAge) * 5)) : 0; // rises and falls over a second: never a flash
    U.car.value.set(car ? aspect / 2 + car.dir * (carAge - 0.5) * (aspect + 0.5) : 0, 0.215, car?.dir ?? 1, carOn);
    const walkAge = walker ? (simT - walker.t) / 15 : 0;
    figure.visible = !!walker;
    U.walk.value.set(walker ? aspect / 2 + walker.dir * (walkAge - 0.5) * (aspect + 0.3) : -1, simT * 5.4, walker ? 1 : 0);
    U.sky.value = reduced ? 0 : ease(Math.min(1, Math.max(0, (idle - 40) / 12)));
    const breathAge = breath ? simT - breath.t : 9;
    U.dim.value = breathAge < 0.9 && !reduced ? 1 - 0.14 * Math.sin((Math.PI * breathAge) / 0.9) : 1;
    const ringAge = ring ? simT - ring.t : 9;
    U.ring.value.set(ring?.x ?? 0, ring?.y ?? 0, ringAge, ring && !reduced ? Math.max(0, 1 - ringAge * 1.6) : 0);
    U.fade.value = reduced || handed ? 1 : Math.min(1, simT / 0.35);
    fill(lights, lamps, (l, i, place, extra) => {
      const drift = reduced ? 0 : Math.sin(now * 0.05 + l.beat) * 0.012 * (1 + l.near * 2) - look * 0.035 * (0.3 + l.near);
      place.setXYZW(i, l.x + drift, l.y, l.r, l.b * (0.88 + 0.12 * Math.sin(now * (0.5 + (i % 5) * 0.17) + l.beat)));
      extra.setXYZW(i, ...l.tone, l.soft);
    });
    fill(drops, glass.drops.slice(0, DROPS), (d, i, place, extra) => (place.setXYZW(i, d.x, d.y, d.r, d.v), extra.setXYZW(i, d.seed, (d.gulp ?? 0) * Math.sin(simT * 34), 0, 0)));
    fill(chips, flakes, (f, i, place, extra) => (place.setXYZW(i, f.x, f.y, f.turn, f.size), extra.setXYZW(i, i, 0, 0, 0)));
    U.hand.value.set(spot.x, spot.y, spot.warm);
    glass.write();
    glassMap.needsUpdate = true;
    // The street is soft and slow: every other frame is enough.
    if (flags.freeze || drawn++ % 2 === 0) {
      renderer.setRenderTarget(outside);
      renderer.render(street, camera);
      renderer.setRenderTarget(null);
    }
    renderer.render(window_, camera);
  }

  const at = (e) => ({ x: e.clientX / innerHeight, y: 1 - e.clientY / innerHeight });
  addEventListener('pointermove', (e) => {
    const q = at(e);
    const h = hands.get(e.pointerId);
    if (!h) {
      // Also a finger that landed on the button and then slid onto the glass.
      hands.set(e.pointerId, { ...q, from: q, held: 0, fresh: 0, down: false });
      return;
    }
    if (lab.paused || (h.x === q.x && h.y === q.y)) return;
    if (document.documentElement.classList.contains('lab-open') || e.target.closest?.('.lab-bar')) return Object.assign(h, q, { from: q });
    // A quick sweep along the bottom of the window hails a car.
    if (q.y < 0.22 && Math.abs(q.x - (h.runX ?? q.x)) > aspect * 0.34) {
      callCar(Math.sign(q.x - h.runX));
      h.runX = q.x;
    } else if (q.y >= 0.22 || simT - (h.runT ?? -9) > 0.6) Object.assign(h, { runX: q.x, runT: simT });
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
    // Two quick taps in one place are a knock.
    if (tap && e.timeStamp - tap.t < 380 && Math.hypot(q.x - tap.x, q.y - tap.y) < 0.06) {
      knock(q.x, q.y);
      tap = null;
    } else tap = { ...q, t: e.timeStamp };
  });
  let tap = null;
  const lift = (e) => {
    const h = hands.get(e.pointerId);
    if (!h) return;
    h.down = false;
    if (e.pointerType !== 'mouse') hands.delete(e.pointerId);
  };
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);
  document.documentElement.addEventListener('pointerleave', () => hands.clear());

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
    } else if (e.key === 'k' || e.key === 'K') {
      if (!e.repeat) knock(marker.x, marker.y);
    } else return;
    touched = true;
    e.preventDefault();
  });

  // The words shape the ice, so measure them in their real font; never wait long for it.
  await Promise.race([document.fonts.load('600 48px Inter').catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
  // A warm fingertip. Hold it still and its warmth gathers; press and it knocks.
  createCursor({
    area: pane,
    className: 'finger',
    html: '<i class="heat"></i><i class="tip"></i><i class="beat"></i>',
    update(el, s) {
      const gather = Math.min(1, Math.max(0, s.still - 0.12) / 1.1);
      const lean = Math.min(1, s.speed / 1600);
      const turn = Math.atan2(s.vy, s.vx);
      el.children[0].style.transform = `translate(-50%, -50%) scale(${(0.42 + gather * 0.58 + (reduced ? 0 : Math.sin(s.t * 3.2) * 0.02)).toFixed(3)})`;
      el.children[0].style.opacity = (0.4 + gather * 0.45).toFixed(3);
      el.children[1].style.transform = `translate(-50%, -50%) rotate(${turn.toFixed(3)}rad) scale(${(1 + lean * 0.9 - s.squash * 0.25).toFixed(3)}, ${(1 - lean * 0.32 - s.squash * 0.25).toFixed(3)})`;
    },
  });
  pane.addEventListener('pointerdown', () => {
    const b = document.querySelector('.finger .beat');
    if (!b || reduced) return;
    b.classList.remove('go');
    void b.offsetWidth; // restart the ripple
    b.classList.add('go');
  });

  layout();
  reset();
  let wait;
  addEventListener('resize', () => {
    clearTimeout(wait);
    wait = setTimeout(layout, 120);
  });

  lab.melt = (x, y, r = 0.1) => glass.warm({ x, y }, { x, y }, r, 1.5);
  lab.breathe = () => exhale(aspect / 2, 0.5);
  lab.knock = knock;
  lab.car = (dir = 1) => callCar(dir);
  lab.fog = (x, y) => (x === undefined ? glass.fogged() : glass.fogAt(x, y));
  lab.wait = (s) => (idle = s);
  lab.ice = (x, y) => (x === undefined ? glass.amount() : glass.at(x, y));
  lab.window = () => ({ drops: glass.drops.length, running: glass.drops.filter((d) => d.v > 0.03).length, largest: Math.max(0, ...glass.drops.map((d) => d.r)), flakes: flakes.length, car: !!car, touched, marker, words: { ...U.quiet.value } });
  await startLoop(renderer, frame);
  setReady(backend);
}
