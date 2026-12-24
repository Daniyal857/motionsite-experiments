import {
  Scene, PerspectiveCamera, Vector2, Vector3, Quaternion, Matrix4, Plane, Raycaster, Mesh, SphereGeometry, CircleGeometry, Color, Group, ConeGeometry, BoxGeometry, Shape, ShapeGeometry, RingGeometry, DoubleSide,
} from 'three/webgpu';
import gsap from 'gsap';
import { flags, lab, makeRandom, setReady } from '../../src/lab/hooks.js';
import { boot } from '../../src/lab/renderer.js';
import { startLoop } from '../../src/lab/clock.js';
import { mountChrome, showNoGL } from '../../src/lab/chrome.js';
import { Spring } from '../../src/lab/spring.js';
import { buildWorld, paper, deg, buildSticker, stickerSlots, STICKERS } from './world.js';
import { createCutout } from './cutout.js';
import { MOTION, TONES, COLORS, ID } from './palette.js';
import plainPosterUrl from './thumb.webp';
import holidayPosterUrl from './thumb-holiday.webp';
import { createSound } from '../../src/lab/sound.js';
import { voices, guards } from './sound.js';
import './style.css';

mountChrome({ title: 'Mind the snail' });
const stage = document.getElementById('stage');
const caption = document.getElementById('caption');
const hint = document.getElementById('hint');
const pokeBtn = document.getElementById('poke');
const dropBtn = document.getElementById('drop');
const reduced = flags.reducedMotion;
if ('ontouchstart' in window) hint.textContent = '(tap the leaf for a dew drop)';
if (flags.freeze) hint.style.transition = 'none'; // CSS fades run on real time; keep frozen frames exact

const created = await boot(stage, (el) => showNoGL(el, { poster: flags.holiday ? holidayPosterUrl : plainPosterUrl }));
if (created) {
  const { renderer, backend } = created;
  const scene = new Scene();
  const { world, far, leaf, gus, bunting } = buildWorld();
  scene.add(world);

  const camera = new PerspectiveCamera(28, innerWidth / innerHeight, 0.1, 60);
  const CAM = new Vector3(0.4, 1.9, 8.5);
  const LOOK = new Vector3(-0.4, 0.45, 0); // leaf sits at ~55–70 % of the height, caption below
  let START_X = 1.3; // Gus starts in the right third (≈ 62 % of the width on desktop)
  let CREEP = MOTION.creep.range;
  const layout = () => {
    const aspect = innerWidth / innerHeight;
    camera.aspect = aspect;
    camera.fov = 28;
    if (innerWidth < 640) {
      // Phone (B2): Gus starts at 50 % width and his ~3.2-unit bbox spans 72 % of the frame.
      START_X = 0.6;
      CREEP = 0.6;
      const dist = 3.2 / 0.72 / (2 * Math.tan(14 * deg) * aspect);
      LOOK.set(START_X - 0.6, 0.45, 0);
      CAM.set(LOOK.x + 0.4, 1.9 + dist * 0.12, dist);
    } else {
      START_X = 1.3;
      CREEP = MOTION.creep.range;
      LOOK.set(-0.4, 0.45, 0);
      CAM.set(0.4, 1.9, 8.5);
    }
    camera.updateProjectionMatrix();
  };
  layout();
  addEventListener('resize', layout);

  const post = createCutout(renderer, scene, camera);
  const dpr = renderer.getPixelRatio();
  post.U.px.value = dpr;

  // --- pools for dynamic paper pieces -----------------------------------------------
  const dropMat = paper(TONES.drop, ID.drop);
  const drops = Array.from({ length: 28 }, () => { // rain: falling drops + up to 14 beads
    const m = new Mesh(new SphereGeometry(1, 20, 14), dropMat);
    m.visible = false;
    leaf.add(m);
    return m;
  });
  // Food: a paper strawberry (cone + leaf cap) and a lettuce leaf (a wavy flattened disc).
  const makeFood = (kind) => {
    const g = new Group();
    if (kind === 'strawberry') {
      // A rounded, tapered berry (T1): sphere r 0.10 scaled (1, 1.15, 0.85), narrowing to the tip.
      const geo = new SphereGeometry(0.1, 24, 16);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const k = y < 0 ? 1 + (y / 0.1) * 0.45 : 1; // taper the lower half
        pos.setXYZ(i, pos.getX(i) * k, y * 1.15, pos.getZ(i) * k * 0.85);
      }
      geo.computeVertexNormals();
      const berry = new Mesh(geo, paper(['#B8323A', '#E0473E', '#F07A6E'], ID.drop));
      berry.position.y = 0.115;
      g.add(berry);
      const seedMat = paper('#F6D36B', ID.drop + 0.01);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 1.6 - 0.8;
        const yy = -0.05 + (k % 3) * 0.045;
        const seed = new Mesh(new SphereGeometry(0.009, 6, 4), seedMat);
        seed.position.set(Math.sin(a) * 0.07, 0.115 + yy, Math.cos(a) * 0.06 + 0.012);
        g.add(seed);
      }
      const calyxMat = paper(['#4A7D3B', '#5E9A4A', '#7DB866'], ID.drop + 0.02);
      for (let k = 0; k < 5; k++) {
        const leafy = new Mesh(new SphereGeometry(1, 8, 6), calyxMat);
        leafy.scale.set(0.045, 0.008, 0.016);
        const a = (k / 5) * Math.PI * 2;
        leafy.position.set(Math.cos(a) * 0.035, 0.232, Math.sin(a) * 0.035);
        leafy.rotation.y = -a;
        g.add(leafy);
      }
    } else {
      // A scalloped lettuce leaf (T2): light #D3EC9A with a vein, lifted 0.02 so it casts its own shadow.
      const shape = new Shape();
      const N = 40;
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const r = 1 + 0.08 * Math.sin(a * 9);
        const x = Math.cos(a) * 0.15 * r;
        const y = Math.sin(a) * 0.1 * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      // Tilted ~50° toward the camera so it reads as a leaf, not a sliver, from the low eye line.
      const tilt = new Group();
      tilt.rotation.x = -Math.PI / 2 + 0.9;
      tilt.position.y = 0.085;
      const leafy = new Mesh(new ShapeGeometry(shape), paper('#D3EC9A', ID.drop, { side: DoubleSide }));
      const vein = new Mesh(new BoxGeometry(0.2, 0.012, 0.004), paper('#8DB678', ID.drop + 0.01));
      vein.position.z = 0.003;
      tilt.add(leafy, vein);
      g.add(tilt);
    }
    g.visible = false;
    leaf.add(g);
    return g;
  };
  const foodMeshes = { strawberry: [0, 1, 2].map(() => makeFood('strawberry')), lettuce: [0, 1, 2].map(() => makeFood('lettuce')) };
  const crumbMats = { strawberry: paper('#E0473E', ID.drop), lettuce: paper('#D3EC9A', ID.drop) };
  const crumbMeshes = Array.from({ length: 30 }, () => {
    const m = new Mesh(new SphereGeometry(0.014, 6, 4), crumbMats.strawberry);
    m.visible = false;
    leaf.add(m);
    return m;
  });
  // The rain cloud: a paper cutout of overlapping flattened blobs.
  const cloud = new Group();
  const cloudMat = paper(TONES.cloud, ID.bubble);
  [[0, 0, 0.55], [-0.5, -0.08, 0.4], [0.5, -0.06, 0.42], [-0.2, 0.18, 0.38], [0.25, 0.16, 0.36]].forEach(([x, y, r]) => {
    const b = new Mesh(new SphereGeometry(r, 18, 10), cloudMat);
    b.scale.z = 0.35;
    b.position.set(x, y, 0);
    cloud.add(b);
  });
  const belly = new Mesh(new SphereGeometry(1, 18, 8), paper('#DCE3EA', ID.bubble + 0.01));
  belly.scale.set(0.9, 0.12, 0.2);
  belly.position.set(0, -0.22, 0.05);
  cloud.add(belly);
  cloud.visible = false;
  leaf.add(cloud);

  const bubbleMat = paper('#FFFFFF', ID.bubble);
  const bubbleMeshes = Array.from({ length: 6 }, () => {
    const m = new Mesh(new SphereGeometry(1, 16, 10), bubbleMat);
    m.visible = false;
    leaf.add(m);
    return m;
  });
  // Slime trail: flat discs pre-blended with the leaf colour (they keep the leaf's ID).
  const leafBase = new Color(TONES.leaf[1]);
  const trailMats = Array.from({ length: 8 }, (_, i) => {
    const c = leafBase.clone().lerp(new Color(COLORS.trail), 0.35 * (1 - i / 8));
    return paper(`#${c.getHexString()}`, ID.leaf);
  });
  const trailMeshes = Array.from({ length: 90 }, () => {
    const m = new Mesh(new CircleGeometry(0.09, 14), trailMats[0]);
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    leaf.add(m);
    return m;
  });

  // Shell stickers: one group per sticker on the shell, holding all four kinds (one visible).
  const stickerMeshes = Array.from({ length: 10 }, () => {
    const g = new Group();
    const kinds = STICKERS.map((k) => buildSticker(k));
    kinds.forEach((k) => g.add(k));
    g.visible = false;
    gus.shellPivot.add(g);
    return { g, kinds };
  });
  // Puddle drums: a flat dome each, and two ripple rings.
  const puddleMat = paper(['#8FC7D0', '#8FC7D0', '#BFE3E8'], ID.leaf + 0.06);
  const ringMat = paper('#FFF8EC', ID.leaf + 0.08);
  const puddleMeshes = MOTION.puddle.r.map(() => {
    const g = new Group();
    const dome = new Mesh(new SphereGeometry(1, 28, 10), puddleMat);
    const rings = [0, 1].map(() => new Mesh(new RingGeometry(innerWidth < 640 ? 0.86 : 0.93, 1, 48), ringMat));
    for (const r of rings) (r.rotation.x = -Math.PI / 2), (r.position.y = 0.012), g.add(r);
    g.add(dome);
    g.visible = false;
    leaf.add(g);
    return { g, dome, rings };
  });

  // Decorations last between visits. Read once, never under ?freeze, and never fed back into the physics.
  const STORE = 'gus.stickers';
  const loadStickers = () => {
    if (flags.freeze) return [];
    try {
      const seen = new Set();
      return JSON.parse(localStorage.getItem(STORE) ?? '[]')
        .filter((s) => Number.isInteger(s?.slot) && s.slot >= 0 && s.slot < stickerSlots.length && !seen.has(s.slot) && seen.add(s.slot))
        .map((s) => ({ slot: s.slot, kind: STICKERS.includes(s.kind) ? s.kind : 'leaf', at: -10, peelAt: null }));
    } catch {
      return [];
    }
  };
  const saveStickers = () => {
    if (flags.freeze) return;
    try {
      localStorage.setItem(STORE, JSON.stringify(st.stickers.filter((s) => s.peelAt === null).map(({ slot, kind }) => ({ slot, kind }))));
    } catch {
      /* storage blocked: the stickers last for this page */
    }
  };

  // --- simulation state (everything mutable lives here; reset() rebuilds it) ----------
  const M = MOTION;
  const sound = createSound({ voices, guards, accent: '#F2C14E' });
  const panX = (x) => (x + 0.5) / 4; // leaf x → stereo position
  const stalkSpring = (i) => (reduced ? M.stalkReduced : M.stalk[i]);
  function initState() {
    const rnd = makeRandom(7);
    return {
      t: 0,
      rnd,
      x: START_X,
      lastInput: 0,
      pointer: { has: false, inside: false, ndc: new Vector2(), css: new Vector2(), leftAt: -1e9, exit: new Vector3() },
      hover: false,
      cam: { x: new Spring(M.parallax), y: new Spring(M.parallax) },
      head: { yaw: new Spring(M.head), pitch: new Spring(M.head) },
      stalks: gus.stalks.map((s, k) => ({
        ax: [0, 1, 2].map((i) => new Spring(stalkSpring(i))),
        az: [0, 1, 2].map((i) => new Spring(stalkSpring(i))),
        len: new Spring(M.length),
        p: new Vector2(),
        v: new Vector2(),
        prev: null,
        prevVel: new Vector3(),
        target: new Vector3(-3, 1.5, 2),
        k,
      })),
      rock: new Spring({ zeta: M.poke.rock.zeta, omega: M.poke.rock.omega }),
      dip: new Spring({ zeta: 0.3, omega: 12 }),
      poke: null, // { t0, count, hide }
      pokes: [],
      drops: [], // { x, z, y, vy, vx, r, contacts, bead, born, drinking }
      foods: [], // { id, kind, x, z, y, vy, born, landed, bites, nextBite, eatenAt }
      crumbs: [], // { x, y, z, vx, vy, vz, born }
      rain: null, // { t0, until, nextDrop }
      foodCount: 0,
      trail: [],
      lastTrailX: START_X,
      bubbles: [],
      nextBubble: 0,
      blinks: [],
      nextBlink: reduced ? 4 : 3.2,
      focus: { key: 'cursor', since: 0, prev: 'cursor', delay: 1 },
      lookAround: null, // { t0, targets: [Vector3] }
      wiggleAt: -1,
      wakeAt: -1,
      asleep: false,
      stickers: loadStickers(), // { slot, kind, at, peelAt }
      admire: null, // { t0, slot, sigh }
      proudAt: -1,
      sighed: false,
      puddles: [], // { x, z, r, i, born, hits: [t], demoAt }
      drum: { last: -1e9, taps: [], bobAt: -1, focus: 0 },
      dance: null, // { t0, beat }
    };
  }
  let st = initState();
  camera.position.copy(CAM);
  camera.lookAt(LOOK);
  camera.updateMatrixWorld();

  // Intro: "placing the cutouts" (GSAP, seeked from sim time; skipped under reduced motion).
  const I = { far: 1.2, shadow: 3, leafRot: -4, shellY: 1.5, sq: 1, wob: 0, ext: 0, curlL: 1, curlR: 1, pop: 0.6 };
  const intro = gsap.timeline({ paused: true });
  intro
    .fromTo(I, { far: 1.2, shadow: 3 }, { far: 0, shadow: 1, duration: 0.74, ease: 'power3.out' }, 0.1)
    .fromTo(I, { leafRot: -4 }, { leafRot: 0, duration: 0.6, ease: 'back.out(1.3)' }, 0.45)
    .fromTo(I, { shellY: 1.5 }, { shellY: 0, duration: 0.45, ease: 'power2.in' }, 0.9)
    .fromTo(I, { sq: 0.9 }, { sq: 1, duration: 0.22, ease: 'elastic.out(1, 0.6)' }, 1.35)
    .fromTo(I, { wob: 0 }, { wob: 1, duration: 0.4, ease: 'none' }, 1.5)
    .fromTo(I, { ext: 0 }, { ext: 1, duration: 0.55, ease: 'power2.out' }, 1.9)
    .fromTo(I, { curlL: 1 }, { curlL: 0, duration: 0.32, ease: 'back.out(1.8)' }, 2.3)
    .fromTo(I, { curlR: 1 }, { curlR: 0, duration: 0.32, ease: 'back.out(1.8)' }, 2.45)
    .fromTo(I, { pop: 0.6 }, { pop: 1, duration: 0.18, ease: 'back.out(2.5)' }, 2.6)
    .fromTo(caption, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' }, 2.7);
  if (reduced) intro.progress(1);

  const E = (n) => gsap.parseEase(n);
  const e2in = E('power2.in');
  const e3in = E('power3.in');
  const e1out = E('power1.out');
  const back14 = E('back.out(1.4)');
  const back2 = E('back.out(2)');
  const sine = E('sine.inOut');
  const clamp01 = (v) => Math.min(1, Math.max(0, v));

  // --- helpers ---------------------------------------------------------------------------
  const ray = new Raycaster();
  const gazePlane = new Plane(new Vector3(0, 0, -1), 4.5); // z = 4.5: Gus looks out of the page (B1)
  const leafPlane = new Plane(new Vector3(0, 1, 0), 0);
  const tmp = new Vector3();
  const tmp2 = new Vector3();
  const q = new Quaternion();
  const m4 = new Matrix4();
  const scratchC = new Vector3();
  const scratchA = new Vector3();
  const scratchH = new Vector3();
  const scratchD = new Vector3();
  const scratch2 = new Vector2();

  const cursorPoint = (out) => {
    ray.setFromCamera(st.pointer.ndc, camera);
    return ray.ray.intersectPlane(gazePlane, out) ?? out.set(-2, 1.5, 4.5);
  };
  const mood = () => {
    const idle = st.t - st.lastInput;
    if (reduced) return idle > M.mood.drowsy ? 'drowsy' : 'awake';
    if (idle > M.mood.asleep || (!st.pointer.inside && st.pointer.has && st.t - st.pointer.leftAt > 10 && idle > 10))
      return idle > M.mood.asleep ? 'asleep' : 'drowsy';
    if (idle > M.mood.drowsy) return 'drowsy';
    return 'awake';
  };
  const setFocus = (key) => {
    if (st.focus.key === key) return;
    st.focus = { key, since: st.t, prev: st.focus.key, delay: 0.8 + st.rnd() * 0.7 };
  };
  const interestPoint = (key, out) => {
    if (key === 'cursor') return cursorPoint(out);
    if (key === 'exit') return out.copy(st.pointer.exit);
    if (key === 'look' && st.lookAround) {
      const i = Math.min(st.lookAround.targets.length - 1, Math.floor((st.t - st.lookAround.t0) / 1.1));
      return out.copy(st.lookAround.targets[i]);
    }
    if (key.startsWith('drop')) {
      const d = st.drops.find((dd) => dd.id === key);
      if (d) return leaf.localToWorld(out.set(d.x, d.y, d.z));
    }
    if (key.startsWith('food')) {
      const f = st.foods.find((ff) => ff.id === key);
      if (f) return leaf.localToWorld(out.set(f.x, f.y + 0.1, f.z));
    }
    if (key.startsWith('puddle')) {
      const p = st.puddles[Number(key.slice(6))];
      if (p) return leaf.localToWorld(out.set(p.x, 0.05, p.z));
    }
    if (key === 'bubble' && st.bubbles.length) {
      const b = st.bubbles[st.bubbles.length - 1];
      return leaf.localToWorld(out.set(b.x, b.y, b.z));
    }
    // Default: daydream toward the caption (a fixed point under reduced motion).
    if (reduced) return out.set(-2.2, 0.9, 4.5);
    return out.set(-2.2 + Math.sin(st.t * 0.4) * 0.6, 0.9 + Math.sin(st.t * 0.27) * 0.4, 4.5);
  };

  function blinkAt(t) {
    let v = 0;
    for (let i = st.blinks.length - 1; i >= 0; i--) {
      const e = t - st.blinks[i];
      if (e < 0) continue;
      if (e > 0.4) break;
      if (e < M.blink.in) v = Math.max(v, e2in(e / M.blink.in));
      else if (e < M.blink.in + M.blink.out) v = Math.max(v, 1 - back2((e - M.blink.in) / M.blink.out));
    }
    return Math.max(0, v);
  }

  // Poke timeline (seconds since poke) → extension and stalk-length overrides.
  function pokeState(t) {
    const P = st.poke;
    if (!P) return { ext: 1, len: [1, 1], peek: false, pitch: 0 };
    const e = t - P.t0;
    if (reduced) {
      const out = e < 0.15 ? 1 - e / 0.15 : e < 1.35 ? 0 : clamp01((e - 1.35) / 0.2);
      return { ext: out, len: [out, out], peek: false, pitch: 0 };
    }
    const lenIn = e < M.poke.stalksIn ? 1 - 0.95 * e3in(e / M.poke.stalksIn) : 0.05;
    const extIn = e < 0.06 ? 1 : e < 0.28 ? 1 - e2in((e - 0.06) / M.poke.bodyIn) : 0;
    const out0 = 0.28 + P.hide;
    if (e < out0) return { ext: extIn, len: [lenIn, lenIn], peek: false };
    const pe = e - out0;
    // Peek: head to 40 % (300 ms); left stalk to 0.6× and looks around; then all out (450 ms).
    // The whole body emerges as one chain (B3): extension 0 → 0.45 over 300 ms, then all out.
    const head = pe < 0.3 ? 0.45 * e1out(pe / 0.3) : pe < 1.0 ? 0.45 : 0.45 + 0.55 * back14(clamp01((pe - 1.0) / 0.45));
    const lenL = pe < 0.3 ? 0.05 : pe < 1.0 ? 0.6 : 0.6 + 0.4 * back14(clamp01((pe - 1.0) / 0.45));
    const lenR = pe < 1.0 ? 0.05 : 0.05 + 0.95 * back14(clamp01((pe - 1.0) / 0.45));
    if (pe > 1.6) st.poke = null;
    const pitch = pe < 1.0 ? -20 * deg * (1 - clamp01(pe / 1.0)) : 0; // head rises from −20° to rest
    return { ext: head, len: [lenL, lenR], peek: pe > 0.3 && pe < 1.0, pitch };
  }

  const bead = (id, x, z, t) => ({ id, x, z, y: 0.07, vx: 0, vy: 0, r: 0.07, bead: true, born: t, contacts: 2, drinking: null });

  // --- one fixed sub-step ----------------------------------------------------------------
  const FRONT = new Vector3(0, 0, 1);
  const DT = 1 / 240;
  function sub(t) {
    st.t = t;
    // Poke → the shell slams down 280 ms in: rock impulse, leaf dip, squash.
    if (st.pendingImpacts?.length && t >= st.pendingImpacts[0]) {
      st.pendingImpacts.shift();
      st.rock.velocity += M.poke.rock.v0;
      st.dip.velocity -= 1;
      st.squashUntil = t + 0.08;
      sound.play('thup', { t, x: panX(st.x) });
    }
    if (!reduced) intro.time(Math.min(t, intro.duration()));
    const md = mood();

    // Blink schedule (mood-dependent interval), generated ahead.
    while (st.nextBlink < t + 5) {
      const mul = md === 'drowsy' ? 2 : st.pokes.some((p) => t - p < 4) ? 0.6 : 1;
      st.nextBlink += (M.blink.every + (st.rnd() * 2 - 1) * M.blink.jitter) * mul;
      if (!st.drops.some((d) => !d.bead)) st.blinks.push(st.nextBlink);
    }

    // Focus: newest thing of interest. Drops win, then the exit edge, then look-around, then cursor.
    const falling = st.drops.find((d) => !d.bead || t - d.born < 1.2);
    const nearestBead = st.drops.filter((d) => d.bead && !d.drinking).sort((a, b) => Math.abs(a.x - st.x) - Math.abs(b.x - st.x))[0];
    const food = st.foods.find((f) => !f.eatenAt);
    if (falling) setFocus(falling.id);
    else if (t - st.drum.last < 1.5) setFocus(`puddle${st.drum.focus}`);
    else if (food && t - food.born < 6) setFocus(food.id);
    else if (st.pointer.has && !st.pointer.inside && t - st.pointer.leftAt < 1.0) setFocus('exit');
    else if (st.lookAround && t - st.lookAround.t0 < 3.3) setFocus('look');
    else if (st.bubbles.length && md === 'asleep') setFocus('bubble');
    else if (st.pointer.has && st.pointer.inside) setFocus('cursor');
    else setFocus('idle');

    // Bored: look around once at 8 s idle.
    const idle = t - st.lastInput;
    if (!reduced && idle > M.mood.lookAround && idle < M.mood.lookAround + DT * 1.5 && !(st.lookAround && t - st.lookAround.t0 < 1)) {
      st.lookAround = {
        t0: t,
        targets: [0, 1, 2].map(() => new Vector3(-2.5 + st.rnd() * 3, 0.6 + st.rnd() * 1.8, 4.5)),
      };
    }

    // Head turn toward the focus.
    interestPoint(st.focus.key, tmp);
    const headWorld = gus.head.getWorldPosition(tmp2);
    const d = scratchD.copy(tmp).sub(headWorld);
    st.head.yaw.target = Math.max(-M.head.yaw, Math.min(M.head.yaw, Math.atan2(d.z, -d.x) / deg)) * deg;
    st.head.pitch.target = Math.max(M.head.pitchMin, Math.min(M.head.pitchMax, Math.atan2(d.y, Math.hypot(d.x, d.z)) / deg)) * deg;
    st.head.yaw.step(DT);
    st.head.pitch.step(DT);

    // Extension: intro × poke × sleep.
    const ps = pokeState(t);
    if (ps.peek && !st.wasPeeking) sound.play('rustle', { t, x: panX(st.x) });
    st.wasPeeking = ps.peek;
    let sleepExt = 1;
    if (md === 'asleep' && !reduced) {
      if (!st.asleep) (st.asleep = true), (st.sleepAt = t);
      sleepExt = 1 - sine(clamp01((t - st.sleepAt) / 1.4));
    } else if (st.asleep) {
      st.asleep = false;
      st.wakeAt = t;
      st.blinks.push(t + 0.9, t + 1.15); // grumpy double flinch
    }
    const wake = st.wakeAt > 0 ? clamp01((t - st.wakeAt) / 0.5) : 1;
    const ext = (reduced ? 1 : I.ext) * ps.ext * Math.min(sleepExt, st.wakeAt > 0 && t - st.wakeAt < 0.5 ? wake : 1);
    st.ext = ext;

    // Shell rock and leaf dip springs.
    st.rock.step(DT);
    st.dip.step(DT);

    // Creep toward the cursor's x (or a bead), slowly.
    if (!reduced && md === 'awake' && !st.poke && I.ext > 0.99 && !admiring(t) && t - st.drum.last > M.puddle.watch) {
      let tx = null;
      let speed = M.creep.speed;
      // The mouth (head tip) sits 1.6 left of Gus's root, so park the root 1.65 right of the target.
      if (food && food.landed) (tx = food.x + 1.65), (speed = M.feed.race); // "racing", at snail speed
      else if (nearestBead) (tx = nearestBead.x + 1.6), (speed = M.creep.toDrop);
      else if (st.pointer.has && st.pointer.inside && st.zone !== 'close') {
        ray.setFromCamera(st.pointer.ndc, camera);
        if (ray.ray.intersectPlane(leafPlane, tmp2)) (tx = tmp2.x + 1.2), (speed = st.zone === 'near' ? M.creep.near : M.creep.speed);
      }
      if (tx !== null) {
        tx = Math.max(START_X - CREEP, Math.min(START_X + CREEP, tx));
        const dx = tx - st.x;
        st.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * DT);
        if (speed === M.feed.race && Math.abs(dx) > 0.05 && t >= (st.nextShuffle ?? 0)) {
          st.nextShuffle = t + 0.25;
          sound.play('shuffle', { t, x: panX(st.x) });
        }
      }
    }
    // Trail: drop a disc every 0.12 units moved.
    if (!reduced && Math.abs(st.x - st.lastTrailX) > 0.12) {
      st.trail.push({ x: st.x - 0.4, born: t });
      st.lastTrailX = st.x;
      if (st.trail.length > trailMeshes.length) st.trail.shift();
    }
    while (st.trail.length && t - st.trail[0].born > 12) st.trail.shift();

    // Pose the rig so the stalk maths below sees current transforms.
    poseRig(t, ps, md);

    // Stalks: per-eye targets (split attention), CCD-lite bend share, per-segment springs.
    const look = admiring(t) ? stickerPoint(st.admire.slot, lookPoint) : null;
    const sway = danceAt(t) * 14 * deg;
    const blinkL = blinkAt(t);
    const blinkR = blinkAt(t - M.blink.lag);
    gus.stalks.forEach((S, k) => {
      const ss = st.stalks[k];
      const key = k === 0 || t - st.focus.since > st.focus.delay ? st.focus.key : st.focus.prev;
      interestPoint(key, ss.target);
      if (ps.peek && k === 0) {
        // Peeking: the left eye looks around at 2 targets, 350 ms apart.
        const pe = t - (st.poke ? st.poke.t0 + 0.28 + st.poke.hide : 0);
        ss.target.set(pe < 0.65 ? -2.6 : 0.5, 1.6, 4.5);
      }
      // Direction from the stalk root to its target, in the head's frame.
      S.root.updateWorldMatrix(true, false);
      const rootW = tmp2.setFromMatrixPosition(S.root.matrixWorld);
      q.setFromRotationMatrix(m4.extractRotation(gus.head.matrixWorld)).invert();
      const dir = tmp.copy(ss.target).sub(rootW).normalize().applyQuaternion(q);
      const restAx = (k === 0 ? 14 : -22) * deg; // right stalk leans back so both eyes read side-on
      const restAz = (k === 0 ? 18 : -18) * deg;
      // The stalk bends only partway (55 %) toward the target and the eyeball aims the rest,
      // so stalks stay mostly upright like a real snail's.
      const BEND = 0.55;
      let ax = restAx + BEND * (Math.atan2(-dir.x, dir.y) - restAx);
      let az = restAz + BEND * (Math.atan2(dir.z, dir.y) - restAz);
      ax = Math.max(-35 * deg, Math.min(50 * deg, ax));
      az = Math.max(-45 * deg, Math.min(45 * deg, az));
      const g = (md === 'drowsy' ? 3 : 1) * 1.5 * 2 * deg; // gravity bias toward drooping forward
      ax += g;
      const curl = (k === 0 ? I.curlL : I.curlR) * (reduced ? 0 : 1);
      for (let i = 0; i < 3; i++) {
        const share = M.share[i];
        let tax = restAx / 3 + share * (ax - restAx) + curl * 70 * deg;
        let taz = restAz / 3 + share * (az - restAz) + (k === 0 ? 8 * deg : 0);
        if (md === 'drowsy' && i === 2) tax += 25 * deg;
        if (look) {
          // Admiring: both stalks fold right back over the shell.
          tax = M.sticker.bend[i] * deg * (st.admire.sigh ? 0.56 : 1);
          taz = (k === 0 ? 6 : -4) * deg;
        }
        ss.ax[i].target = tax - sway;
        ss.az[i].target = taz;
        if (reduced && (look || st.wasAdmiring)) ss.ax[i].snap(), ss.az[i].snap(); // a cut, not a swing
        ss.ax[i].step(DT);
        ss.az[i].step(DT);
      }
      if (look) ss.target.copy(look);
      // Length: zone × hover × blink × poke × leave-stretch × extension.
      let len = 1;
      if (st.zone === 'near') len = 1.2;
      if (st.zone === 'close') len = 0.65;
      if (st.hover && k === 0) len = 0.4;
      if (st.pointer.has && !st.pointer.inside) {
        const since = t - st.pointer.leftAt;
        len = since < 1.5 ? 1.3 : 0.9;
      }
      len *= 1 - M.blink.depth * (k === 0 ? blinkL : blinkR);
      len *= ps.len[k];
      if (st.biteAt && t - st.biteAt < 0.25) len *= 0.92; // stalks bob with each bite
      if (t - st.drum.bobAt < 0.12) len *= 0.8; // … and with each drum hit
      if (look) len = st.admire.sigh && t - st.admire.t0 > 0.8 ? 0.8 : 1.1;
      len *= Math.max(0.05, ext);
      ss.len.target = len;
      ss.len.step(DT);
    });
    st.wasAdmiring = !!look;
    applyStalks();

    // Loose pupils: mass in a disc, gravity + the stalk tip's acceleration as a pseudo-force.
    gus.stalks.forEach((S, k) => {
      const ss = st.stalks[k];
      // Each eye aims from its own position (vergence), blended 30 % toward the camera so the
      // pupils face the viewer instead of turning edge-on (B1).
      S.eye.updateWorldMatrix(true, false);
      const eyePos = tmp.setFromMatrixPosition(S.eye.matrixWorld);
      const toT = tmp2.copy(ss.target).sub(eyePos).normalize();
      const toC = scratchC.copy(camera.position).sub(eyePos).normalize();
      toT.lerp(toC, 0.3).normalize();
      S.eye.lookAt(eyePos.add(toT));
      if (reduced) return ss.p.set(0, 0);
      S.eye.updateWorldMatrix(true, false);
      const c = tmp.setFromMatrixPosition(S.eye.matrixWorld);
      const acc = scratchA.set(0, 0, 0);
      if (ss.prev) {
        const vel = tmp2.copy(c).sub(ss.prev).divideScalar(DT);
        acc.copy(vel).sub(ss.prevVel).divideScalar(DT);
        ss.prevVel.copy(vel);
      } else ss.prev = new Vector3();
      ss.prev.copy(c);
      const P = M.pupil;
      acc.multiplyScalar(-P.inherit);
      if (acc.length() > 30) acc.setLength(30);
      acc.y -= P.gravity;
      q.setFromRotationMatrix(m4.extractRotation(S.eye.matrixWorld)).invert();
      acc.applyQuaternion(q);
      const w = P.omega;
      ss.v.x += (-w * w * ss.p.x - 2 * P.zeta * w * ss.v.x + acc.x) * DT;
      ss.v.y += (-w * w * ss.p.y - 2 * P.zeta * w * ss.v.y + acc.y) * DT;
      ss.p.addScaledVector(ss.v, DT);
      const r = ss.p.length();
      if (r > S.maxOffset) {
        const n = scratch2.copy(ss.p).divideScalar(r);
        ss.p.copy(n).multiplyScalar(S.maxOffset);
        const vn = ss.v.dot(n);
        if (vn > 0) ss.v.addScaledVector(n, -(1 + P.restitution) * vn);
      }
    });

    // Dew drops: fall, squash, bounce, split into beads, slide, get drunk.
    const headTip = gus.head.getWorldPosition(scratchH);
    leaf.worldToLocal(headTip);
    headTip.x -= 0.35;
    for (let i = st.drops.length - 1; i >= 0; i--) {
      const dr = st.drops[i];
      if (!dr.bead) {
        dr.vy -= M.drop.gravity * DT;
        dr.y += dr.vy * DT;
        if (dr.y <= dr.r) {
          dr.y = dr.r;
          dr.contacts++;
          dr.squashAt = t;
          const split = !dr.rain && dr.contacts >= 2;
          sound.play(dr.rain ? 'drip' : split ? 'split' : 'plink', { t, x: panX(dr.x) });
          st.dip.velocity -= 0.5;
          if (dr.contacts >= (dr.rain ? 1 : 2)) {
            // Split into 3 beads.
            st.drops.splice(i, 1);
            (dr.rain ? [0] : [-0.4, 0, 0.4]).forEach((vx, j) =>
              st.drops.push({ id: `${dr.id}.${j}`, x: dr.x, z: dr.z + (j - 1) * 0.08, y: 0.07, vx, vy: 0, r: 0.07, bead: true, born: dr.born, contacts: 2, drinking: null }),
            );
            continue;
          }
          dr.vy = -dr.vy * M.drop.restitution;
        }
      } else {
        const s = Math.sign(dr.vx);
        dr.vx -= s * Math.min(Math.abs(dr.vx), M.drop.friction * DT * 0.5);
        dr.x += dr.vx * DT;
        // Drink only once Gus has had time to look and creep over (≥ 1.2 s after the split).
        if (!dr.drinking && !reduced && t - dr.born > 1.2 && Math.abs(dr.x - headTip.x) < 0.25 && Math.abs(dr.z - headTip.z) < 0.5 && ext > 0.9) {
          dr.drinking = t;
          sound.play('sip', { t, x: panX(dr.x) });
          st.wiggleAt = t + M.drop.drink;
        }
        // Beads last until drunk, or 12 s (3 s under reduced motion).
        const gone = (dr.drinking && t - dr.drinking > M.drop.drink) || t - dr.born > (reduced ? 3 : 12);
        if (gone) st.drops.splice(i, 1);
      }
    }
    const beads = st.drops.filter((d) => d.bead);
    if (beads.length > (st.rain ? M.rain.maxBeads : M.drop.maxBeads)) st.drops.splice(st.drops.indexOf(beads[0]), 1);

    // Rain shower: Gus hides for the whole shower, then peeks out and drinks from the puddles.
    if (st.rain) {
      const R = st.rain;
      if (t < R.until && t >= R.nextDrop) {
        R.nextDrop = t + 1 / M.rain.rate;
        if (reduced) {
          if (st.drops.length < 9) st.drops.push(bead(`rain${Math.round(t * 100)}`, st.x - 1.2 - st.rnd() * 3, (st.rnd() - 0.5) * 1.2, t));
        } else {
          st.drops.push({ id: `rain${Math.round(t * 1000)}`, x: R.cx - 0.9 + st.rnd() * 1.8, z: (st.rnd() - 0.5) * 1.2, y: 1.5, vy: -1.2, vx: 0, r: 0.08, bead: false, born: t, contacts: 0, drinking: null, rain: true });
        }
      }
      if (t > R.until + 1.2) {
        st.rain = null;
        formPuddles(t);
      }
    }
    stepToys(t, md);

    // Food: falls, settles, and gets nibbled in 5 bites once Gus's head reaches it.
    for (let i = st.foods.length - 1; i >= 0; i--) {
      const f = st.foods[i];
      if (!f.landed) {
        f.vy -= M.drop.gravity * DT;
        f.y += f.vy * DT;
        if (f.y <= 0) {
          f.y = 0;
          if (Math.abs(f.vy) < 0.6) (f.landed = true), (f.vy = 0);
          else (f.vy = -f.vy * 0.25), (st.dip.velocity -= 0.4);
        }
      } else if (!f.eatenAt) {
        const near = Math.abs(f.x - headTip.x) < 0.3 && ext > 0.9 && !st.poke;
        if (near && t >= f.nextBite) {
          f.bites++;
          f.nextBite = t + M.feed.biteEvery;
          st.biteAt = t;
          sound.play('crunch', { t, kind: f.kind, x: panX(f.x) });
          // Crumbs fly forward and out (away from Gus's head), coloured like the food.
          if (!reduced) for (let k = 0; k < 3; k++) st.crumbs.push({ kind: f.kind, x: f.x - 0.05, y: 0.08, z: f.z, vx: -0.2 - st.rnd() * 0.5, vy: 0.5 + st.rnd() * 0.4, vz: (st.rnd() - 0.5) * 0.7, born: t });
          if (f.bites >= M.feed.bites) (f.eatenAt = t), (st.wiggleAt = t + 0.1);
        }
      } else if (t - f.eatenAt > 0.3) st.foods.splice(i, 1);
    }
    for (let i = st.crumbs.length - 1; i >= 0; i--) {
      const c = st.crumbs[i];
      c.vy -= M.drop.gravity * DT;
      c.x += c.vx * DT;
      c.y = Math.max(0.01, c.y + c.vy * DT);
      c.z += c.vz * DT;
      if (c.y <= 0.011) (c.vx *= 0.9), (c.vz *= 0.9);
      if (t - c.born > 2.5) st.crumbs.splice(i, 1);
    }

    // Sleep bubbles.
    if (md === 'asleep' && !reduced && t >= st.nextBubble) {
      st.bubbles.push({ x: st.x - 0.55, y: 0.45, z: 0.3, born: t });
      st.nextBubble = t + 2.2;
      if (st.bubbles.length > bubbleMeshes.length) st.bubbles.shift();
    }
    for (const b of st.bubbles) b.y = 0.45 + (t - b.born) * 0.35;
    const popped = st.bubbles.filter((b) => b.y >= 0.45 + 0.8);
    if (popped.length) {
      st.bubbles = st.bubbles.filter((b) => !popped.includes(b));
      sound.play('pip', { t, x: panX(st.x) });
    }
    if (md === 'asleep' && !reduced && t >= (st.nextBreath ?? 0)) {
      st.nextBreath = t + 3.2;
      sound.play('breath', { t, x: panX(st.x) });
    }

    // Camera parallax spring.
    st.cam.x.target = reduced || !st.pointer.has ? 0 : st.pointer.ndc.x * M.parallax.x;
    st.cam.y.target = reduced || !st.pointer.has ? 0 : st.pointer.ndc.y * M.parallax.y;
    st.cam.x.step(DT);
    st.cam.y.step(DT);
    poseCamera(); // the next sub-step's raycasts and eye aim must see this camera
  }

  // --- stickers and puddles ----------------------------------------------------------------
  const lookPoint = new Vector3();
  const stickerPoint = (slot, out) => {
    gus.shellPivot.updateWorldMatrix(true, false);
    return gus.shellPivot.localToWorld(out.copy(stickerSlots[slot].pos));
  };
  const admiring = (t) => !!st.admire && t >= st.admire.t0 && t < st.admire.t0 + 0.5 + M.sticker.admire;
  // −1…1 swing of the dance: four beats in the visitor's own tempo.
  const danceAt = (t) => {
    const d = st.dance;
    if (!d || reduced || t < d.t0 || t > d.t0 + d.beat * 4) return 0;
    return Math.sin((Math.PI * (t - d.t0)) / d.beat);
  };

  function formPuddles(t) {
    // The rain gathers into five puddles along the front of the leaf; two beads stay for Gus to drink.
    const beads = st.drops.filter((d) => d.bead && String(d.id).startsWith('rain')).sort((a, b) => b.born - a.born);
    st.drops = st.drops.filter((d) => !beads.includes(d) || beads.indexOf(d) < 2);
    const phone = innerWidth < 640;
    const step = phone ? 0.78 : 0.95;
    const mid = phone ? LOOK.x : LOOK.x - 0.4;
    st.puddles = M.puddle.r.map((r, i) => ({ i, r, x: mid + (i - 2) * step, z: M.puddle.z, born: t, hits: [], demoAt: t + 0.8 + i * 0.25 }));
  }
  function hitPuddle(i, t, demo = false) {
    const p = st.puddles[i];
    if (!p) return;
    p.hits = [...p.hits.slice(-1), t];
    sound.play('note', { t, x: panX(p.x), f: M.puddle.hz[i] });
    if (demo) return;
    const D = st.drum;
    D.last = D.bobAt = t;
    D.focus = i;
    D.taps = [...D.taps.slice(-3), t];
    if (D.taps.length < 4 || (st.dance && t < st.dance.t0 + st.dance.beat * 4 + 3)) return;
    const gaps = [1, 2, 3].map((k) => D.taps[k] - D.taps[k - 1]);
    const lo = Math.min(...gaps);
    const hi = Math.max(...gaps);
    if (lo >= 0.2 && hi <= 0.9 && hi <= lo * 1.2) {
      const beat = (gaps[0] + gaps[1] + gaps[2]) / 3;
      st.dance = { t0: t + beat * 0.5, beat };
      st.blinks.push(t + beat * 4.8);
      st.blinks.sort((a, b) => a - b);
      D.taps = [];
    }
  }

  function stepToys(t, md) {
    for (const p of st.puddles) if (p.demoAt && t >= p.demoAt) (p.demoAt = 0), hitPuddle(p.i, t, true);
    if (st.puddles.length && t - st.puddles[0].born > M.puddle.life + 2) st.puddles = [];
    if (st.admire && t > st.admire.t0 + 0.5 + M.sticker.admire) {
      if (!reduced && !st.admire.sigh) st.rock.velocity += 1.1; // happy rock
      const live = st.stickers.filter((s) => s.peelAt === null);
      if (st.admire.full && live.length === stickerSlots.length) {
        st.proudAt = t;
        sound.play('proud', { t, x: panX(st.x) });
        if (!reduced) st.rock.velocity += 1.1;
      }
      st.admire = null;
    }
    if (st.stickers.some((s) => s.peelAt !== null && t > s.peelAt + M.sticker.peel)) st.stickers = st.stickers.filter((s) => s.peelAt === null || t <= s.peelAt + M.sticker.peel);
    // Left alone with a bare shell, he looks back at it and sighs, once; the Stickers button wiggles.
    if (!st.sighed && md === 'awake' && t - st.lastInput > 14 && !st.poke && !st.rain && !st.stickers.length && st.ext > 0.99) {
      st.sighed = true;
      st.admire = { t0: t, slot: 0, sigh: true };
    }
  }

  function poseCamera() {
    camera.position.set(CAM.x + st.cam.x.value, CAM.y + st.cam.y.value, CAM.z);
    camera.lookAt(LOOK);
    camera.updateMatrixWorld();
  }

  function poseRig(t, ps, md) {
    const root = gus.root;
    root.position.set(st.x, 0, 0);
    const ext = st.ext ?? 1;
    // Foot shrinks toward the shell as Gus retracts.
    const fx = 0.05 + 0.95 * ext;
    gus.foot.scale.set(fx, 1, 1);
    gus.foot.position.x = 0.15 * (1 - fx);
    gus.foot.visible = gus.head.visible = ext > 0.04; // fully inside the shell
    // The head base rides on the foot's front (one chain, never detached): x = 0.15 − 1.4·fx.
    gus.head.position.set(0.15 - 1.4 * fx, 0.36 + (0.2 - 0.36) * ext, 0);
    gus.head.scale.setScalar(0.25 + 0.75 * ext);
    const bite = st.biteAt && t - st.biteAt < 0.25 ? Math.sin(((t - st.biteAt) / 0.25) * Math.PI) : 0;
    gus.head.rotation.set(0, st.head.yaw.value * ext, -st.head.pitch.value * ext - (ps.pitch ?? 0) - bite * 12 * deg);
    // Shell: intro drop + squash, breathing, rock, intro wobble, happy wiggle, close-zone lean.
    const breathe = reduced ? 0 : Math.sin((2 * Math.PI * t) / 3.2);
    const wob = I.wob > 0 && I.wob < 1 ? 5 * deg * Math.sin(I.wob * Math.PI * 4) * (1 - I.wob) : 0;
    const wig = st.wiggleAt > 0 && t > st.wiggleAt && t < st.wiggleAt + 0.3 ? 3 * deg * Math.sin(((t - st.wiggleAt) / 0.3) * Math.PI * 4) : 0;
    const lean = st.zone === 'close' ? -4 * deg : 0;
    const sh = gus.shellPivot;
    sh.position.y = 0.06 + (reduced ? 0 : I.shellY);
    sh.rotation.z = st.rock.value + wob + wig + lean + danceAt(t) * 6 * deg;
    sh.scale.set(1, (reduced ? 1 : I.sq) * (1 + 0.015 * breathe) * (st.squashUntil > t ? 0.94 : 1), 1);
    // Leaf: intro rotation settle + impact dip.
    leaf.rotation.z = (reduced ? 0 : I.leafRot) * deg;
    leaf.position.y = st.dip.value * 0.08;
    for (const f of far) f.position.y = f.userData.baseY + (reduced ? 0 : I.far);
  }

  function applyStalks() {
    gus.stalks.forEach((S, k) => {
      const ss = st.stalks[k];
      const L = Math.max(0.05, ss.len.value);
      for (let i = 0; i < 3; i++) {
        const seg = S.segs[i];
        seg.group.rotation.set(ss.az[i].value, 0, ss.ax[i].value);
        // Length scales only this segment's mesh and its joint (no nested scale → round eyes).
        seg.mesh.scale.set(1, L, 1);
        seg.mesh.position.y = (S.segLen * L) / 2;
        seg.next.position.y = S.segLen * L;
      }
      S.eye.scale.setScalar((reduced ? 1 : I.pop) * Math.min(1, ss.len.value * 3));
      S.pupil.position.x = ss.p.x;
      S.pupil.position.y = ss.p.y;
    });
  }

  // --- per-frame -------------------------------------------------------------------------
  let simT = 0;
  let shadowUser = 1;
  function frame(time) {
    if (time < simT - 1e-6) reset();
    while (simT + DT <= time + 1e-9) {
      simT += DT;
      sub(simT);
    }
    // Zones (screen-space distance from the cursor to the eyes' midpoint).
    if (st.pointer.has && st.pointer.inside) {
      const a = gus.stalks[0].eye.getWorldPosition(new Vector3());
      const b = gus.stalks[1].eye.getWorldPosition(new Vector3());
      const mid = a.add(b).multiplyScalar(0.5).project(camera);
      const sx = ((mid.x + 1) / 2) * innerWidth;
      const sy = ((1 - mid.y) / 2) * innerHeight;
      const dd = Math.hypot(sx - st.pointer.css.x, sy - st.pointer.css.y) / innerHeight;
      st.zone = dd <= 0.22 ? 'close' : dd <= 0.55 ? 'near' : 'far';
    } else st.zone = 'far';

    poseCamera();

    // Holiday bunting sways gently (a function of sim time; still under reduced motion).
    bunting.flags.forEach((f) => (f.rotation.z = reduced ? 0 : Math.sin(simT * 1.3 + f.userData.phase) * 0.08));

    // Sync pooled meshes.
    drops.forEach((m, i) => {
      const d = st.drops[i];
      m.visible = !!d;
      if (!d) return;
      const squash = d.squashAt && simT - d.squashAt < 0.06 ? [1.25, 0.6] : d.bead ? [1, 0.8] : [1, 1.15];
      const shrink = d.drinking ? 1 - clamp01((simT - d.drinking) / M.drop.drink) : 1;
      const fade = reduced ? clamp01((simT - d.born) / 0.2) : 1;
      m.position.set(d.x, d.y, d.z);
      m.scale.set(d.r * squash[0] * shrink * fade, d.r * squash[1] * shrink * fade, d.r * squash[0] * shrink * fade);
    });
    // Food, crumbs, cloud.
    for (const kind of ['strawberry', 'lettuce']) {
      const list = st.foods.filter((f) => f.kind === kind);
      foodMeshes[kind].forEach((m, i) => {
        const f = list[i];
        m.visible = !!f;
        if (!f) return;
        const left = 1 - f.bites / M.feed.bites;
        const pop = f.eatenAt ? Math.max(0, 1 - (simT - f.eatenAt) / 0.3) : 1;
        const fade = reduced ? clamp01((simT - f.born) / 0.25) : 1;
        m.position.set(f.x, f.y, f.z);
        m.scale.setScalar(1.4 * (0.35 + 0.65 * left) * pop * fade);
      });
    }
    crumbMeshes.forEach((m, i) => {
      const c = st.crumbs[i];
      m.visible = !!c;
      if (c) m.position.set(c.x, c.y, c.z), (m.material = crumbMats[c.kind] ?? crumbMats.strawberry);
    });
    if (st.rain) {
      const e = simT - st.rain.t0;
      const out = simT - st.rain.until;
      cloud.visible = true;
      const y = reduced ? 1.7 : 3.0 - 1.3 * clamp01(e / 0.6) + 1.4 * clamp01(out / 1.0); // settles at 1.70, clear of the top bar
      cloud.position.set(st.rain.cx, y, 0.2);
    } else cloud.visible = false;

    bubbleMeshes.forEach((m, i) => {
      const b = st.bubbles[i];
      m.visible = !!b;
      if (!b) return;
      const k = clamp01((b.y - 0.45) / 0.8);
      m.position.set(b.x, b.y, b.z);
      m.scale.setScalar(0.04 + 0.05 * k);
    });
    trailMeshes.forEach((m, i) => {
      const tr = st.trail[i];
      m.visible = !!tr;
      if (!tr) return;
      m.position.set(tr.x, 0.012, 0.05);
      m.material = trailMats[Math.min(7, Math.floor(((simT - tr.born) / 12) * 8))];
    });

    // Stickers: press on (scale 1.25 → 1), bob when the shell is full, curl off when peeled.
    const proud = simT - st.proudAt;
    stickerMeshes.forEach(({ g, kinds }, i) => {
      const s = st.stickers[i];
      g.visible = !!s;
      if (!s) return;
      kinds.forEach((k, j) => (k.visible = STICKERS[j] === s.kind));
      const slot = stickerSlots[s.slot];
      const e = clamp01((simT - s.at) / M.sticker.press);
      const off = s.peelAt === null ? 0 : clamp01((simT - s.peelAt) / M.sticker.peel);
      const bob = st.proudAt > 0 && !reduced ? Math.sin(Math.PI * clamp01((proud - i * 0.06) / 0.3)) * 0.18 : 0;
      g.position.copy(slot.pos).addScaledVector(slot.n, reduced ? 0 : off * 0.35 + 0.1 * (1 - e));
      g.quaternion.setFromUnitVectors(FRONT, slot.n);
      if (s.kind === 'stripe') g.rotateZ(slot.along + Math.PI / 2 - 0.31); // follows the spiral
      else g.rotateZ((s.slot % 3) * 0.3 - 0.3); // hand-placed
      if (off && !reduced) g.rotateX(-off * 2.1);
      g.scale.setScalar(Math.max(0.001, reduced ? Math.min(1, e * 1.2) * (1 - off) : (1.25 - 0.25 * back2(e) + bob) * (1 - off * 0.6)));
    });
    gus.sheen.value = st.proudAt > 0 && proud < 0.6 ? (reduced ? 0 : -1.2 + (proud / 0.6) * 2.4) : -9;
    if (!flags.freeze) stickersBtn.classList.toggle('wiggle', !!st.admire?.sigh);

    // Puddles and their ripples.
    puddleMeshes.forEach(({ g, dome, rings }, i) => {
      const p = st.puddles[i];
      g.visible = !!p;
      if (!p) return;
      const age = simT - p.born;
      const size = p.r * (reduced ? 1 : back2(clamp01(age / 0.8))) * (1 - clamp01((age - M.puddle.life) / 2));
      const hit = p.hits.at(-1);
      const squash = !reduced && hit !== undefined && simT - hit < 0.16 ? 0.7 + 0.3 * ((simT - hit) / 0.16) : 1;
      g.position.set(p.x, 0, p.z);
      dome.scale.set(Math.max(0.001, size), Math.max(0.001, size * 0.34 * squash), Math.max(0.001, size));
      rings.forEach((m, j) => {
        const e = hit === undefined ? 1 : (simT - hit - (reduced ? 0 : j * 0.12)) / (reduced ? 0.3 : M.puddle.rings);
        m.visible = e >= 0 && e < 1;
        if (m.visible) m.scale.setScalar(p.r + (reduced ? 0.12 * (j + 1) : 0.3 * e1out(e)));
      });
    });
    puddleGroup.hidden = !st.puddles.length;

    // Cutout uniforms: boil seed at 8 fps (off under reduced motion), intro shadow offset.
    post.U.seed.value = reduced ? 0 : Math.floor(simT * 8);
    const so = (reduced ? 1 : I.shadow) * shadowUser;
    post.U.shadowOffset.value.set(6 * so, 8 * so);

    rainBtn.disabled = !!st.rain;
    hint.classList.toggle('show', st.pokes.length === 0 && !st.drops.length && simT > 6 && !st.hadDrop);
    post.pipeline.render();
  }

  function reset() {
    simT = 0;
    st = initState();
    poseCamera();
    if (!reduced) intro.time(0);
  }

  // --- input ------------------------------------------------------------------------------
  const canvas = renderer.domElement;
  const touchInput = () => (st.lastInput = simT);
  const updatePointer = (e) => {
    // Browsers send a phantom pointermove (no movement) after load or layout: nobody is there.
    // (Touch is excluded: some browsers report 0 movement for real finger moves.)
    if (e.type === 'pointermove' && e.pointerType !== 'touch' && !e.movementX && !e.movementY && (!st.pointer.has || (e.clientX === st.pointer.css.x && e.clientY === st.pointer.css.y))) return;
    const p = st.pointer;
    p.has = true;
    p.inside = true;
    p.css.set(e.clientX, e.clientY);
    p.ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    touchInput();
  };
  addEventListener('pointermove', (e) => {
    updatePointer(e);
    ray.setFromCamera(st.pointer.ndc, camera);
    const hit = ray.intersectObject(gus.root, true).length > 0;
    st.hover = hit;
    canvas.style.cursor = hit ? 'pointer' : 'default';
  });
  document.documentElement.addEventListener('pointerleave', () => {
    const p = st.pointer;
    p.inside = false;
    p.leftAt = simT;
    // Exit point: the last cursor position pushed out to the gaze plane's edge.
    cursorPoint(p.exit);
    p.exit.multiplyScalar(1.6);
  });

  const live = document.getElementById('live');
  const say = (msg) => (live.textContent = msg);
  const poke = () => {
    touchInput();
    say('Gus hides in his shell.');
    sound.play('snap', { t: simT, x: panX(st.x) });
    const P = st.poke;
    st.pokes.push(simT);
    st.pokes = st.pokes.filter((x) => simT - x < 6);
    const sulk = st.pokes.length >= 5;
    const hide = sulk ? 4 : M.poke.hide + (st.rnd() * 2 - 1) * M.poke.hideJitter;
    if (P && simT - P.t0 < 0.28 + P.hide) {
      // Poke during the hide: reset the timer, smaller rock.
      P.hide = simT - P.t0 - 0.28 + hide;
      if (!reduced) st.rock.velocity += M.poke.rock.v0Again;
      return;
    }
    st.poke = { t0: simT, hide };
    if (!reduced) {
      // The rock and dip happen 280 ms in: schedule via a tiny delay in sim time.
      const at = simT + 0.28;
      st.pendingImpacts = [...(st.pendingImpacts ?? []), at];
    }
  };
  const dropAt = (x, z) => {
    touchInput();
    say('A dew drop falls on the leaf.');
    st.hadDrop = true;
    const id = `drop${st.dropCount = (st.dropCount ?? 0) + 1}`;
    if (reduced) {
      [-0.12, 0, 0.12].forEach((dx, j) =>
        st.drops.push({ id: `${id}.${j}`, x: x + dx, z, y: 0.07, vx: 0, vy: 0, r: 0.07, bead: true, born: simT, contacts: 2, drinking: null }),
      );
      return;
    }
    st.drops.push({ id, x, z, y: 1.6, vy: 0, vx: 0, r: 0.12, bead: false, born: simT, contacts: 0, drinking: null });
  };

  canvas.addEventListener('pointerdown', (e) => {
    updatePointer(e);
    ray.setFromCamera(st.pointer.ndc, camera);
    if (held) {
      // A sticker in hand: the shell takes it; anywhere else puts the tray away.
      const spot = ray.intersectObject(gus.shell, false)[0];
      return spot ? tapShell(spot.point) : closeTray();
    }
    closeTray();
    const drum = armed ? -1 : puddleAt(e.clientX, e.clientY);
    if (drum >= 0) return tapPuddle(drum);
    if (ray.intersectObject(gus.root, true).length) {
      const on = stickerAt(e.clientX, e.clientY);
      return on ? startPeel(on, e) : poke();
    }
    if (ray.ray.intersectPlane(leafPlane, tmp)) {
      leaf.worldToLocal(tmp);
      if (armed) {
        feedAt(armed, tmp.x);
        armed = null;
        document.querySelectorAll('.toys button[data-food]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
        canvas.style.cursor = 'default';
        return;
      }
      dropAt(Math.max(-5.5, Math.min(5.5, tmp.x)), Math.max(-0.9, Math.min(0.9, tmp.z)));
    }
  });
  const feedAt = (kind, x) => {
    touchInput();
    if (st.foods.filter((f) => !f.eatenAt).length >= M.feed.max) return say('Gus is full for now.');
    const id = `food${++st.foodCount}`;
    const px = reduced ? st.x - 1.65 : Math.max(-5.5, Math.min(5.5, x));
    st.foods.push({ id, kind, x: px, z: 0.15, y: reduced ? 0 : 1.6, vy: 0, born: simT, landed: reduced, bites: 0, nextBite: 0, eatenAt: 0 });
    say(kind === 'strawberry' ? 'A strawberry drops onto the leaf.' : 'A lettuce leaf drops onto the leaf.');
  };
  const rain = () => {
    touchInput();
    if (st.rain) return;
    st.rain = { t0: simT, until: simT + M.rain.duration, nextDrop: simT + 0.6, cx: st.x - 1.4 };
    // Gus hides for the whole shower (reuses the poke hide), then peeks out.
    st.poke = { t0: simT, hide: M.rain.duration + 0.4 };
    say('It starts to rain. Gus hides in his shell.');
    sound.play('rain', { t: simT, seconds: M.rain.duration });
  };
  let armed = null;

  // Stickers.
  const $ = (id) => document.getElementById(id);
  const stickersBtn = $('stickers');
  const tray = $('tray');
  const heldEl = $('held');
  const peelRing = $('peel-ring');
  const radios = [...tray.querySelectorAll('[role="radio"]')];
  let held = null;
  const toScreen = (v) => {
    v.project(camera);
    return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
  };
  const hold = (kind) => {
    held = kind;
    radios.forEach((r) => r.setAttribute('aria-checked', String(r.dataset.sticker === kind)));
    heldEl.hidden = !kind;
    if (kind) heldEl.innerHTML = radios.find((r) => r.dataset.sticker === kind).innerHTML;
  };
  const closeTray = (focus = false) => {
    if (tray.hidden) return;
    tray.hidden = true;
    hold(null);
    stickersBtn.setAttribute('aria-expanded', 'false');
    if (focus) stickersBtn.focus();
  };
  const liveStickers = () => st.stickers.filter((s) => s.peelAt === null);
  const name = (kind) => kind[0].toUpperCase() + kind.slice(1);
  const stick = (kind, slot) => {
    touchInput();
    st.sighed = true;
    let live = liveStickers();
    if (slot === undefined) slot = stickerSlots.findIndex((_, i) => !live.some((s) => s.slot === i));
    if (slot < 0) slot = live[0].slot; // full: the oldest makes room
    const old = live.find((s) => s.slot === slot);
    if (old) old.peelAt = simT;
    st.stickers.push({ slot, kind, at: simT, peelAt: null });
    live = liveStickers();
    // If he is hiding from a poke (not from rain), he pops out early to look.
    const P = st.poke;
    if (P && !st.rain) P.hide = Math.min(P.hide, Math.max(0, simT - P.t0 - 0.28));
    st.admire = { t0: simT + (P ? 1.5 : 0.1), slot, full: !old && live.length === stickerSlots.length };
    if (!reduced) st.rock.velocity += 0.5;
    sound.play('stick', { t: simT, x: panX(st.x) });
    say(`${name(kind)} sticker added. ${live.length} of ${stickerSlots.length}.`);
    saveStickers();
  };
  const tapShell = (point) => {
    if (!held) return poke();
    // The free spot nearest to the tap (or the oldest sticker's spot when the shell is full).
    const live = liveStickers();
    let best;
    let d = Infinity;
    stickerSlots.forEach((_, i) => {
      if (live.some((s) => s.slot === i)) return;
      const e = point ? stickerPoint(i, tmp2).distanceTo(point) : i;
      if (e < d) (d = e), (best = i);
    });
    stick(held, best);
  };
  const peel = (s) => {
    if (!s || s.peelAt !== null) return;
    touchInput();
    s.peelAt = simT;
    if (st.admire?.slot === s.slot) st.admire = null;
    st.blinks.push(simT + 0.05);
    st.blinks.sort((a, b) => a - b);
    sound.play('peel', { t: simT, x: panX(st.x) });
    say(`${name(s.kind)} sticker peeled off. ${liveStickers().length} of ${stickerSlots.length}.`);
    saveStickers();
  };
  const stickerAt = (x, y) =>
    st.ext > 0 &&
    liveStickers()
      .map((s) => ({ s, p: toScreen(stickerPoint(s.slot, tmp2)) }))
      .map(({ s, p }) => ({ s, p, d: Math.hypot(p[0] - x, p[1] - y) }))
      .filter((o) => o.d < 22)
      .sort((a, b) => a.d - b.d)[0];
  // Press and hold a sticker to peel it; a short tap is an ordinary poke.
  let peeling = 0;
  const startPeel = ({ s, p }) => {
    peelRing.style.left = `${p[0]}px`;
    peelRing.style.top = `${p[1]}px`;
    peelRing.hidden = false;
    peeling = setTimeout(() => {
      peeling = 0;
      peelRing.hidden = true;
      peel(s);
    }, M.sticker.peelHold * 1000);
  };
  const endPeel = (e) => {
    if (!peeling) return;
    clearTimeout(peeling);
    peeling = 0;
    peelRing.hidden = true;
    if (e.type === 'pointerup') poke();
  };
  addEventListener('pointerup', endPeel);
  addEventListener('pointercancel', endPeel);
  canvas.addEventListener('contextmenu', (e) => peeling && e.preventDefault());

  stickersBtn.addEventListener('click', () => {
    touchInput();
    if (!tray.hidden) return closeTray();
    disarm();
    tray.hidden = false;
    stickersBtn.setAttribute('aria-expanded', 'true');
    radios.find((r) => r.tabIndex === 0).focus({ preventScroll: true });
  });
  radios.forEach((r, i) => {
    r.addEventListener('click', () => {
      radios.forEach((o) => (o.tabIndex = o === r ? 0 : -1));
      hold(held === r.dataset.sticker ? null : r.dataset.sticker);
      sound.play('flick', { t: simT });
    });
    r.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const next = radios[(i + d + radios.length) % radios.length];
      next.focus();
      if (held !== next.dataset.sticker) next.click();
    });
  });
  tray.addEventListener('keydown', (e) => e.key === 'Escape' && closeTray(true));
  $('stick-it').addEventListener('click', () => stick(held ?? 'dot'));
  $('peel-last').addEventListener('click', () => peel(liveStickers().at(-1)));
  addEventListener('pointermove', (e) => held && (heldEl.style.transform = `translate(${e.clientX - 17}px, ${e.clientY - 21}px)`));

  // Puddle drums.
  const puddleGroup = $('puddles');
  const puddleAt = (x, y) => {
    let best = -1;
    let d = 1;
    st.puddles.forEach((p, i) => {
      const [cx, cy] = toScreen(leaf.localToWorld(tmp2.set(p.x, 0.03, p.z)));
      const [ex] = toScreen(leaf.localToWorld(tmp2.set(p.x + p.r, 0.03, p.z)));
      const e = Math.hypot((x - cx) / Math.max(24, ex - cx + 6), (y - cy) / 22);
      if (e < d) (d = e), (best = i);
    });
    return best;
  };
  const tapPuddle = (i) => {
    touchInput();
    hitPuddle(i, simT);
  };
  puddleGroup.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => tapPuddle(i)));
  addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || !st.puddles.length || document.documentElement.classList.contains('lab-open')) return;
    if (e.target.closest?.('input, select, textarea')) return;
    if (e.key >= '1' && e.key <= '5') tapPuddle(Number(e.key) - 1);
  });
  const disarm = () => {
    armed = null;
    document.querySelectorAll('.toys button[data-food]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
    canvas.style.cursor = 'default';
  };
  for (const kind of ['strawberry', 'lettuce']) {
    const b = document.getElementById(`feed-${kind}`);
    b.addEventListener('click', (e) => {
      // Keyboard (detail 0): place it right away; pointer: arm, then click the leaf to drop it there.
      // e.detail is the click count: 0 means the click came from the keyboard (Enter/Space).
      if (e.detail === 0) return feedAt(kind, st.x - 2.2);
      closeTray();
      armed = armed === kind ? null : kind;
      document.querySelectorAll('.toys button[data-food]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.food === armed)));
      canvas.style.cursor = armed ? 'copy' : 'default';
      if (armed) say(`Click the leaf to drop the ${kind} there. Escape cancels.`);
    });
  }
  const rainBtn = document.getElementById('rain');
  rainBtn.addEventListener('click', rain);
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && armed) disarm();
  });
  pokeBtn.addEventListener('click', poke);
  dropBtn.addEventListener('click', () => dropAt(st.x - 1.6, 0.3));
  addEventListener('keydown', touchInput);

  // Theory drawer controls.
  const bind = (id, fn) => document.getElementById(id)?.addEventListener('input', (e) => fn(e.target));
  bind('ctl-edge', (el) => ((post.U.edge.value = Number(el.value)), (document.getElementById('ctl-edge-v').textContent = el.value)));
  bind('ctl-wobble', (el) => ((post.U.wobble.value = Number(el.value)), (document.getElementById('ctl-wobble-v').textContent = el.value)));
  bind('ctl-shadow', (el) => {
    shadowUser = Number(el.value) / 8;
    post.U.shadowAlpha.value = shadowUser === 0 ? 0 : 0.28;
    document.getElementById('ctl-shadow-v').textContent = el.value;
  });
  bind('ctl-view', (el) => (post.U.view.value = Number(el.value)));

  lab.poke = poke;
  lab.drop = (x = 0, z = 0.3) => dropAt(x, z);
  lab.feed = (kind = 'strawberry', x = 0) => feedAt(kind, x);
  lab.rain = () => rain();
  lab.sticker = (kind = 'star') => hold(kind);
  lab.tapShell = () => tapShell();
  lab.peel = () => peel(liveStickers().at(-1));
  lab.tapPuddle = (i) => tapPuddle(i);
  lab.stickerAt = (i) => toScreen(stickerPoint(liveStickers()[i].slot, new Vector3()));
  lab.gus = () => ({ stickers: liveStickers().map(({ slot, kind }) => ({ slot, kind })), puddles: st.puddles.length, hiding: !!st.poke, admiring: admiring(simT), dancing: !!st.dance && simT < st.dance.t0 + st.dance.beat * 4, bend: st.stalks.map((s) => (s.ax[0].value + s.ax[1].value + s.ax[2].value) / deg) });
  await startLoop(renderer, frame);
  setReady(backend);
} else {
  caption.style.visibility = 'visible';
}
