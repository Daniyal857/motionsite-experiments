import { Scene, OrthographicCamera, Mesh, PlaneGeometry, MeshBasicNodeMaterial, ACESFilmicToneMapping, Vector3 } from 'three/webgpu';
import gsap from 'gsap';
import { flags, lab, setReady } from '../../src/lab/hooks.js';
import { boot } from '../../src/lab/renderer.js';
import { startLoop } from '../../src/lab/clock.js';
import { mountChrome, showNoGL } from '../../src/lab/chrome.js';
import { Spring } from '../../src/lab/spring.js';
import { createSound } from '../../src/lab/sound.js';
import { voices, guards } from './sound.js';
import { createUniforms, createSdfColor } from './sdf.js';
import posterUrl from './thumb.webp';
import './style.css';

mountChrome({ title: 'SDF liquid sculpture' });
const stage = document.getElementById('stage');
const reduced = flags.reducedMotion;
const deg = Math.PI / 180;
const params = new URLSearchParams(location.search);

const created = await boot(stage, (el) => showNoGL(el, { poster: posterUrl }));
if (created) {
  const { renderer, backend } = created;
  renderer.toneMapping = ACESFilmicToneMapping;

  // --- perf tiers (docs/design/sdf-liquid-concept.md) ---------------------------
  const TIERS = [
    { steps: 96, scale: 0.75, shadow: 24, ao: 5 },
    { steps: 80, scale: 0.75, shadow: 16, ao: 5 },
    { steps: 64, scale: 0.6, shadow: 12, ao: 3 },
    { steps: 64, scale: 0.5, shadow: 0, ao: 3 },
  ];
  const forced = params.has('tier') ? Math.max(0, Math.min(3, Number(params.get('tier')) || 0)) : null;
  let tier = forced ?? 1;
  const baseDpr = flags.freeze ? 1 : Math.min(devicePixelRatio, 2);
  let scaleOverride = null;
  let stepsOverride = null;
  const U = createUniforms();
  const applyTier = () => {
    const T = TIERS[tier];
    U.steps.value = stepsOverride ?? T.steps;
    U.shadowSteps.value = T.shadow;
    U.aoSamples.value = T.ao;
    // Render scale = a lower drawing-buffer resolution; the browser upscales bilinearly.
    // Under ?freeze the pixel ratio stays exactly 1 (lab rule for stable screenshots).
    renderer.setPixelRatio(flags.freeze && forced === null ? 1 : baseDpr * (scaleOverride ?? T.scale));
    renderer.setSize(innerWidth, innerHeight);
    document.documentElement.dataset.labTier = String(tier);
  };
  applyTier();
  addEventListener('resize', () => {
    U.aspect.value = innerWidth / innerHeight;
    applyTier();
  });
  U.aspect.value = innerWidth / innerHeight;

  const material = new MeshBasicNodeMaterial();
  material.colorNode = createSdfColor(U);
  const scene = new Scene();
  scene.add(new Mesh(new PlaneGeometry(2, 2), material));
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // --- the 24 s storyboard as a paused GSAP timeline, seeked from the scene clock ---
  const S = {
    sphere: new Vector3(-2.1, 0, 0), // concept said ±1.6, but the torus already touched there
    torus: new Vector3(0, 0, 0),
    box: new Vector3(2.1, 0, 0),
    torusRot: 0,
    boxRot: 0,
    k: 0.1,
    wobble: 0,
  };
  const tl = gsap.timeline({ paused: true });
  tl.to(S.sphere, { x: -0.9, y: 0.1, duration: 4, ease: 'power2.inOut' }, 4)
    .to(S.box, { x: 0.9, y: -0.1, duration: 4, ease: 'power2.inOut' }, 4)
    .to(S, { torusRot: 90 * deg, boxRot: 45 * deg, k: 0.45, duration: 4, ease: 'power2.inOut' }, 4)
    .to(S.sphere, { x: -0.3, y: 0.2, z: 0.1, duration: 4, ease: 'sine.inOut' }, 8)
    .to(S.box, { x: 0.3, y: -0.2, z: -0.1, duration: 4, ease: 'sine.inOut' }, 8)
    .to(S, { torusRot: 180 * deg, boxRot: 90 * deg, k: 0.9, duration: 4, ease: 'sine.inOut' }, 8)
    .to(S, { torusRot: 225 * deg, boxRot: 120 * deg, wobble: 0.05, duration: 3, ease: 'none' }, 12)
    .to(S.box, { x: 2.1, y: 0, z: 0, duration: 2.5, ease: 'power3.out' }, 15)
    .to(S.sphere, { x: -1.5, y: 0, z: 0, duration: 4, ease: 'power3.out' }, 15)
    .to(S, { torusRot: 270 * deg, k: 0.25, wobble: 0, duration: 4, ease: 'power3.out' }, 15)
    .to(S.sphere, { x: -2.1, duration: 3, ease: 'back.out(1.4)' }, 19)
    .to(S, { torusRot: 360 * deg, boxRot: 180 * deg, duration: 3, ease: 'power2.out' }, 19)
    .to(S, { k: 0.1, duration: 3, ease: 'power2.out' }, 19)
    .to({}, { duration: 2 }, 22); // hold to 24 s
  const LOOP = 24;
  const sound = createSound({ voices, guards, accent: '#7CF2C8' });
  // Storyboard moments that make a sound: [seconds, voice, options]. Times measured from the SDFs (QA, PR #8):
  // a neck exists while the gap between two shapes is ≤ k/2.
  const CUES = [
    [4.65, 'gloop', { wet: 0.2, x: -0.4 }], [5.45, 'gloop', { wet: 0.4, x: 0.4 }], [9.5, 'gloop', { wet: 0.9 }],
    [17.05, 'drop', { x: 0.5 }], [20.25, 'drop', { x: -0.5 }], [21.6, 'ring', { note: 0, x: -0.5 }],
  ];
  let lastShown = 0;

  // Intro: opacity 0 → 1 and k 0 → 0.10 over 900 ms, 150 ms after ready.
  const intro = { fade: 0, k: 0 };
  const introTl = gsap.timeline({ paused: true }).to(intro, { fade: 1, k: 1, duration: 0.9, ease: 'power2.out' }, 0.15);

  // --- pointer, squeeze, keys ----------------------------------------------------
  const px = new Spring({ zeta: 1, omega: 16.5 });
  const py = new Spring({ zeta: 1, omega: 16.5 });
  const kPointer = new Spring({ zeta: 1, omega: reduced ? 20 : 16.5 });
  const squeeze = { v: 0 };
  const keys = { yaw: 0, k: 0 };
  let kOverride = null;
  let pressTimer = 0;
  let squeezing = null;

  addEventListener('pointermove', (e) => {
    px.target = (e.clientX / innerWidth) * 2 - 1;
    py.target = -((e.clientY / innerHeight) * 2 - 1);
  });
  renderer.domElement.addEventListener('pointerdown', () => {
    clearTimeout(pressTimer);
    pressTimer = setTimeout(() => {
      if (reduced) return;
      gsap.to(squeeze, { v: 1, duration: 0.6, ease: 'power2.out', overwrite: true });
      squeezing = { s: sound.play('squeeze', { x: px.target }) };
    }, 120);
  });
  addEventListener('pointerup', () => {
    clearTimeout(pressTimer);
    if (squeezing) {
      squeezing.s?.stop();
      squeezing = null;
      sound.play('boing', { x: px.target });
    }
    gsap.to(squeeze, { v: 0, duration: reduced ? 0.2 : 0.9, ease: reduced ? 'power1.out' : 'elastic.out(1, 0.5)', overwrite: true });
  });
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('input, textarea, select') || document.documentElement.classList.contains('lab-open')) return;
    if (e.key === 'ArrowLeft') gsap.to(keys, { yaw: keys.yaw - 6 * deg, duration: 0.3, ease: 'power2.out' });
    if (e.key === 'ArrowRight') gsap.to(keys, { yaw: keys.yaw + 6 * deg, duration: 0.3, ease: 'power2.out' });
    const k0 = keys.k;
    if (e.key === 'ArrowUp') keys.k = Math.min(0.6, keys.k + 0.1);
    if (e.key === 'ArrowDown') keys.k = Math.max(-0.6, keys.k - 0.1);
    if (e.key === 'r' || e.key === 'R') (sceneT = 0), (keys.yaw = 0), (keys.k = 0);
    if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && keys.k !== k0) sound.play('gloop', { wet: Math.min(1, U.k.value) });
  });

  // --- scene clock: slows to 0.35× while the Theory drawer is open ------------------
  let sceneT = 0;
  let last = 0;
  const rate = new Spring({ zeta: 1, omega: 10, value: 1 });
  const frameMs = [];
  let lastTierChange = 0;
  let goodSince = null;
  let lastSig = null;

  const frame = (time) => {
    const dt = Math.max(0, time - last);
    last = time;
    if (flags.t !== null) sceneT = time;
    else {
      rate.target = document.documentElement.classList.contains('lab-open') ? 0.35 : 1;
      rate.step(Math.min(dt, 0.1));
      sceneT += dt * rate.value;
    }

    const shown = reduced ? 13.5 : sceneT % LOOP;
    tl.time(shown);
    if (!reduced && shown > lastShown && shown - lastShown < 0.5) for (const [at, name, o] of CUES) if (at > lastShown && at <= shown) sound.play(name, o);
    lastShown = shown;
    introTl.time(reduced ? introTl.duration() : Math.min(time, introTl.duration()));

    for (let n = 0, sub = Math.max(1, Math.ceil(dt / (1 / 120))); n < sub; n++) {
      const h = Math.min(dt, 0.1) / sub;
      px.step(h);
      py.step(h);
      kPointer.step(h);
    }
    const p = reduced ? { x: 0, y: 0 } : { x: px.value, y: py.value };
    kPointer.target = 0.25 * Math.min(1, Math.hypot(px.value, py.value));

    // Idle bob while the forms are apart (fades out as they merge).
    const apart = 1 - Math.min(1, Math.max(0, (S.k - 0.1) / 0.35));
    const bob = reduced ? 0 : 0.06 * Math.sin((2 * Math.PI * sceneT) / 3.2) * apart;

    U.sphere.value.set(S.sphere.x, S.sphere.y + bob, S.sphere.z);
    U.torus.value.set(S.torus.x, S.torus.y - bob * 0.6, S.torus.z);
    U.box.value.set(S.box.x, S.box.y + bob * 0.8, S.box.z);
    U.torusRot.value = S.torusRot;
    U.boxRot.value = S.boxRot;
    U.wobble.value = reduced ? 0 : S.wobble;
    U.time.value = sceneT;
    U.iri.value = (shown / LOOP) % 1;
    U.pull.value.set(p.x * 0.3, p.y * 0.3);
    U.yaw.value = p.x * 12 * deg + keys.yaw;
    U.pitch.value = p.y * 6 * deg;
    const k = kOverride ?? S.k * intro.k + kPointer.value + 0.3 * squeeze.v + keys.k;
    U.k.value = Math.max(0, Math.min(1.5, k));
    U.fade.value = intro.fade;

    // Reduced motion shows a still: only re-render when something visible changed.
    const sig = reduced ? `${U.k.value.toFixed(4)}|${U.heatmap.value}|${U.steps.value}|${innerWidth}x${innerHeight}` : null;
    if (!reduced || sig !== lastSig) renderer.render(scene, camera);
    lastSig = sig;

    // Adaptive tiers (never under ?freeze or ?tier).
    if (!flags.freeze && forced === null && dt > 0) {
      frameMs.push(dt * 1000);
      if (frameMs.length > 60) frameMs.shift();
      if (frameMs.length === 60 && time - lastTierChange > 10) {
        const med = [...frameMs].sort((a, b) => a - b)[30];
        if (med > 20 && tier < 3) {
          tier++;
          applyTier();
          lastTierChange = time;
          frameMs.length = 0;
          goodSince = null;
        } else if (med < 17.5 && tier > 1 && time - lastTierChange > 30) {
          // rAF dt is vsync-quantised (16.7 ms at 60 Hz), so "< 12 ms" could never happen:
          // climb when we hold vsync for 5 s, and only 30 s after the last change (no flapping).
          goodSince ??= time;
          if (time - goodSince > 5) {
            tier--;
            applyTier();
            lastTierChange = time;
            goodSince = null;
          }
        } else goodSince = null;
      }
    }
  };

  // --- Theory drawer controls --------------------------------------------------------
  let lastNotch = null;
  const $ = (id) => document.getElementById(id);
  $('ctl-k')?.addEventListener('input', (e) => {
    kOverride = Number(e.target.value);
    const notch = Math.round(kOverride * 10);
    if (notch !== lastNotch) sound.play('tick', { v: notch / 15 });
    lastNotch = notch;
    $('ctl-k-v').textContent = kOverride.toFixed(2);
  });
  $('ctl-k-auto')?.addEventListener('click', () => {
    kOverride = null;
    $('ctl-k-v').textContent = 'auto';
  });
  $('ctl-steps')?.addEventListener('input', (e) => {
    stepsOverride = Number(e.target.value);
    $('ctl-steps-v').textContent = e.target.value;
    applyTier();
  });
  $('ctl-scale')?.addEventListener('input', (e) => {
    scaleOverride = Number(e.target.value);
    $('ctl-scale-v').textContent = e.target.value;
    applyTier();
  });
  $('ctl-heat')?.addEventListener('change', (e) => (U.heatmap.value = e.target.checked ? 1 : 0));

  lab.tier = () => tier;
  await startLoop(renderer, frame);
  setReady(backend);
}
