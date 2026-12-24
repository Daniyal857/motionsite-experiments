import { Scene, PerspectiveCamera, Vector2, Vector3, Quaternion, Raycaster, Sphere, Mesh, TorusGeometry, MeshBasicNodeMaterial } from 'three/webgpu';
import { uniform } from 'three/tsl';
import gsap from 'gsap';
import { flags, lab, makeRandom, setReady } from '../../src/lab/hooks.js';
import { boot } from '../../src/lab/renderer.js';
import { startLoop } from '../../src/lab/clock.js';
import { mountChrome, showNoGL } from '../../src/lab/chrome.js';
import { createSound } from '../../src/lab/sound.js';
import { voices, guards } from './sound.js';
import { Spring } from '../../src/lab/spring.js';
import { buildWorld, buildSprout, placeOnPlanet, tangentQuat, R, LIGHT, deg } from './world.js';
import { PALETTE } from './clay.js';
import plainPosterUrl from './thumb.webp';
import holidayPosterUrl from './thumb-holiday.webp';
import './style.css';

mountChrome({ title: "Dibble's planet" });
const stage = document.getElementById('stage');
const tag = document.getElementById('tag');
const skyInput = document.getElementById('sky');
const skyLabel = document.getElementById('sky-label');
const reduced = flags.reducedMotion;
const SKY_NAMES = ['Dawn', 'Noon', 'Dusk', 'Night', 'Deep night'];
const zoom = new URLSearchParams(location.search).has('zoom');

const created = await boot(stage, (el) => showNoGL(el, { poster: flags.holiday ? holidayPosterUrl : plainPosterUrl }));
if (created) {
  const { renderer, backend } = created;
  const uTime = uniform(0);
  const uStars = uniform(1);
  const scene = new Scene();
  const W = buildWorld(makeRandom(3), uTime, uStars);
  scene.add(W.root);
  const { planet, dibble: D, dial } = W;

  // --- camera: planet at ~(44 %, 47 %), dial lower right --------------------------------
  const camera = new PerspectiveCamera(35, innerWidth / innerHeight, 0.05, 80);
  const LOOK = new Vector3();
  let camDist = 5.3;
  const phone = () => innerWidth < 640;
  const NOMINAL_CAM = new Vector3();
  const layout = () => {
    const aspect = innerWidth / innerHeight;
    camera.aspect = aspect;
    const t = Math.tan(17.5 * deg);
    if (phone()) {
      // Diameter ≈ 74vw so the atmosphere rim never clips; planet centre at (50 %, 36 %).
      camDist = 1 / (0.74 * t * aspect);
      const halfH = camDist * t;
      const halfW = halfH * aspect;
      LOOK.set(0, -0.28 * halfH, 0);
      // Dial lower right, between the planet and the tag (R2-2).
      dial.root.position.set(0.66 * halfW, LOOK.y - 0.27 * halfH, 0.3);
    } else {
      // Planet diameter = min(60vh, 48vw): 2R / (2·d·tan) = fraction of the view height.
      camDist = Math.max(1 / (0.6 * t), 1 / (0.48 * t * aspect));
      const halfH = camDist * t;
      const halfW = halfH * aspect;
      LOOK.set(0.12 * halfW, -0.06 * halfH, 0); // planet at (44 %, 47 %)
      dial.root.position.set(0.12 * halfW + 0.5 * halfW, -0.06 * halfH - 0.12 * halfH, 0.4); // dial right of the planet; tag hangs below
    }
    NOMINAL_CAM.set(LOOK.x, LOOK.y + Math.sin(12 * deg) * camDist, LOOK.z + Math.cos(12 * deg) * camDist);
    camera.updateProjectionMatrix();
  };
  layout();
  addEventListener('resize', layout);
  visualViewport?.addEventListener('resize', layout);

  // --- constants ---------------------------------------------------------------------------
  const GM = ((2 * Math.PI * 1.45) / 7) ** 2 * 1.45; // circular orbit at r 1.45 has a 7 s period
  const BANDS = { delight: 0.8, tumble: 2.5, burrow: 4.5 };
  const G = 3.0; // low gravity for hops and tumbles
  const ELEV = [10, 70, 5, -30, -70]; // sun elevation per dial stop (degrees)
  const pressRing = new Mesh(new TorusGeometry(0.045, 0.006, 8, 32), new MeshBasicNodeMaterial({ color: PALETTE.glow, transparent: true, opacity: 0.8 }));
  pressRing.visible = false;
  planet.add(pressRing);
  const sproutPool = Array.from({ length: 8 }, () => {
    const s = buildSprout();
    s.root.visible = false;
    planet.add(s.root);
    return s;
  });
  // Moons are holiday baubles this season (red, gold, mint, plum); otherwise the plucked sprout itself.
  const moonPool = ['#C8323C', '#E9B44C', '#7FD3B0', '#8E5BA8'].map((hex) => {
    const root = flags.holiday ? W.bauble(hex) : buildSprout().root;
    root.visible = false;
    root.scale.setScalar(flags.holiday ? 1.3 : 1.1);
    W.root.add(root);
    return { root };
  });

  const sound = createSound({ voices, guards, accent: '#E9B44C' });
  const MODE_SOUND = { burrow: 'dig', emerge: 'pop', poke: 'dibs', pat: 'pats' };
  // Screen side of a planet-local direction → stereo position.
  const panOf = (u) => u.clone().applyQuaternion(st.q).x;

  // --- simulation state ------------------------------------------------------------------
  function initState() {
    return {
      t: 0,
      rnd: makeRandom(11),
      q: new Quaternion(),
      omega: new Vector3(),
      lastInteract: 0,
      dragging: false,
      samples: [],
      dib: {
        u: W.burrowU.clone().applyAxisAngle(new Vector3(0, 1, 0), 0.25).normalize(),
        fwd: new Vector3(1, 0, 0),
        h: -0.22,
        vh: 0,
        mode: 'hidden',
        modeT0: 0,
        target: null,
        then: null,
        band: 'calm',
        bandSince: 0,
        calmSince: 0,
        spin: 0,
        lastHop: 0,
        leanF: new Spring({ zeta: 0.55, omega: 9 }),
        leanR: new Spring({ zeta: 0.55, omega: 9 }),
        squash: new Spring({ zeta: 0.35, omega: 14, value: 1 }),
        watch: null,
        replantAt: -1,
      },
      sprouts: [],
      sproutId: 0,
      moons: [],
      press: null,
      dial: { value: 1, target: 1, spring: new Spring({ zeta: 0.6, omega: 18, value: 1 }), dragging: false },
      nextTend: 8,
      tendIdx: 0,
      introPlanted: reduced,
    };
  }
  let st = initState();
  if (reduced) {
    st.dib.h = 0;
    st.dib.mode = 'idle';
    addSprout(W.burrowU.clone().applyAxisAngle(new Vector3(1, 0, 0), -0.22).normalize(), 0, true);
  }

  // --- intro (seeked GSAP) -------------------------------------------------------------------
  const I = { scale: 0.6, rot: 120, atm: 0, mound: 0, pop: 0, shake: 0, dial: 0 };
  const intro = gsap.timeline({ paused: true });
  intro
    .fromTo(I, { scale: 0.6, rot: 120 }, { scale: 1, rot: 0, duration: 1, ease: 'power3.out' }, 0.3)
    .fromTo(I, { atm: 0 }, { atm: 1, duration: 0.7, ease: 'power2.out' }, 0.6)
    .fromTo(I, { mound: 0 }, { mound: 1, duration: 0.4, ease: 'sine.inOut' }, 1.3)
    .to(I, { mound: 0, duration: 0.3, ease: 'power1.in' }, 1.9)
    .fromTo(I, { pop: 0 }, { pop: 1, duration: 0.38, ease: 'back.out(2)' }, 1.7)
    .fromTo(I, { shake: 0 }, { shake: 1, duration: 0.36, ease: 'none' }, 2.1)
    .fromTo(I, { dial: 0 }, { dial: 1, duration: 0.4, ease: 'none' }, 3.0)
    .fromTo(tag, { autoAlpha: 0, rotate: 25, y: -30 }, { autoAlpha: 1, rotate: -3, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.45)' }, 3.0);
  if (reduced) intro.progress(1);
  const ease = (n) => gsap.parseEase(n);
  const backOut = ease('back.out(2.2)');
  const p2in = ease('power2.in');

  // --- helpers ---------------------------------------------------------------------------------
  const tmpV = new Vector3();
  const tmpV2 = new Vector3();
  const tmpQ = new Quaternion();
  const invQ = new Quaternion();
  const UP = new Vector3(0, 1, 0);
  const SPROUT_FWD = new Vector3(0, 0, 1);
  const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, a.dot(b))));
  const idleFor = () => st.t - st.lastInteract;
  const night = () => Math.min(1, Math.max(0, (st.dial.spring.value - 2.2) / 1.0));

  function addSprout(u, t, instant = false) {
    const live = st.sprouts.length;
    if (live >= 7) return false;
    st.sprouts.push({ id: ++st.sproutId, u: u.clone(), born: t, grow: new Spring({ zeta: 0.4, omega: 10, value: instant ? 1 : 0 }), bendF: new Spring({ zeta: 0.5, omega: 12 }), bendR: new Spring({ zeta: 0.5, omega: 12 }) });
    st.sprouts.at(-1).grow.target = 1;
    if (!instant) sound.play('grow', { t, x: panOf(u) });
    return true;
  }

  function setMode(mode) {
    st.dib.mode = mode;
    st.dib.modeT0 = st.t;
    if (MODE_SOUND[mode]) sound.play(MODE_SOUND[mode], { t: st.t, x: panOf(st.dib.u) });
  }

  // Walk along the great circle toward `u`; when within `stop` rad, run `then`.
  function walkTo(u, stop, then) {
    st.dib.target = u.clone();
    st.dib.stop = stop;
    st.dib.then = then;
    setMode('walk');
  }

  // --- one fixed step -----------------------------------------------------------------------------
  const DT = 1 / 240;
  function sub(t) {
    st.t = t;
    if (!reduced) intro.time(Math.min(t, intro.duration()));
    const dib = st.dib;

    // Intro: pop out of the burrow at 1.7 s, plant the first seed at 2.5 s.
    if (!reduced && dib.mode === 'hidden' && t >= 1.7) {
      setMode('idle');
      dib.vh = 0;
    }
    if (!st.introPlanted && t >= 2.5) {
      st.introPlanted = true;
      addSprout(W.burrowU.clone().applyAxisAngle(new Vector3(1, 0, 0), -0.22).normalize(), t);
    }

    // Planet spin: inertia, idle drift about a tilted axis, clamp.
    if (!st.dragging) {
      st.omega.multiplyScalar(Math.exp(-(reduced ? 6 : 1.1) * DT));
      if (!reduced && idleFor() > 4) {
        const drift = tmpV.set(Math.sin(20 * deg), Math.cos(20 * deg), 0).multiplyScalar(0.04);
        st.omega.lerp(drift, 1 - Math.exp(-0.6 * DT));
      }
    }
    const wMax = reduced ? 1.5 : 6;
    if (st.omega.length() > wMax) st.omega.setLength(wMax);
    // A drag held still: the measured speed decays quickly instead of staying stale.
    if (st.dragging && t - (st.lastDragMove ?? 0) > 0.08) st.omega.multiplyScalar(Math.exp(-20 * DT));
    const wl = st.omega.length();
    // While dragging, the pointer rotates the planet directly; ω is only the measured speed.
    if (wl > 1e-6 && !st.dragging) {
      tmpQ.setFromAxisAngle(tmpV.copy(st.omega).divideScalar(wl), wl * DT);
      st.q.premultiply(tmpQ);
    }

    // Surface velocity at Dibble (planet-local): v = ω × p, rotated into the planet frame.
    invQ.copy(st.q).invert();
    const pW = tmpV.copy(dib.u).multiplyScalar(R).applyQuaternion(st.q);
    const vL = tmpV2.crossVectors(st.omega, pW).applyQuaternion(invQ);
    const right = new Vector3().crossVectors(dib.u, dib.fwd).normalize();
    const vF = vL.dot(dib.fwd);
    const vR = vL.dot(right);

    // Response bands with 15 % hysteresis.
    const prevBand = dib.band;
    const up = (b) => wl > BANDS[b];
    const down = (b) => wl < BANDS[b] * 0.85;
    let band = prevBand;
    if (reduced) band = 'calm';
    else if (prevBand === 'calm' && up('delight')) band = 'delight';
    else if (prevBand === 'delight' && up('tumble')) band = 'tumble';
    else if (prevBand === 'delight' && down('delight')) band = 'calm';
    else if (prevBand === 'tumble' && down('tumble')) band = 'delight';
    if (band !== prevBand) (dib.band = band), (dib.bandSince = t);
    if (wl >= 0.5) dib.calmSince = t;

    const busy = ['burrow', 'emerge', 'hidden'].includes(dib.mode);
    // Burrow after ≥ 0.8 s above 4.5 rad/s.
    if (!reduced && !busy && wl >= BANDS.burrow && (dib.hardSince ??= t) && t - dib.hardSince >= 0.8) {
      // Protest: plant the feet (even mid-tumble) and dig in.
      dib.h = 0;
      dib.vh = 0;
      dib.spin = 0;
      setMode('burrow');
    }
    if (wl < BANDS.burrow * 0.85) dib.hardSince = null; // 15 % hysteresis
    if (dib.mode === 'burrow' && t - dib.calmSince >= 1.5) setMode('emerge');
    if (dib.mode === 'emerge' && t - dib.modeT0 > 0.75) setMode('idle');

    // Mode behaviour.
    const airborne = dib.h > 0.0005 || dib.vh > 0;
    if (!busy && !reduced && band !== 'calm') {
      // Treadmill: run against the surface motion so he stays put in the world.
      const run = Math.min(wl * R, 0.65);
      const away = vL.clone().negate();
      if (away.lengthSq() > 1e-8) {
        away.normalize();
        moveAlong(dib, away, (band === 'tumble' ? 0.5 * vL.length() : run) * DT);
        dib.fwd.copy(away);
      }
      if (!airborne && band === 'delight' && t - dib.lastHop > 0.45) {
        dib.vh = 0.6;
        dib.lastHop = t;
        sound.play('boing', { t, x: panOf(dib.u) });
      }
      if (!airborne && band === 'tumble') {
        dib.vh = 0.25 * wl;
        dib.tumbleStart = t;
        sound.play('whoop', { t, x: panOf(dib.u) });
      }
      if (dib.mode === 'walk' || dib.mode === 'sit' || dib.mode === 'sleep') setMode('idle');
    } else if (dib.mode === 'walk' && dib.target) {
      const a = angle(dib.u, dib.target);
      if (a <= dib.stop) {
        const then = dib.then;
        dib.target = null;
        dib.then = null;
        setMode('idle');
        then?.();
      } else {
        const dir = dib.target.clone().addScaledVector(dib.u, -dib.target.dot(dib.u)).normalize();
        dib.fwd.lerp(dir, 1 - Math.exp(-8 * DT)).normalize();
        moveAlong(dib, dib.fwd, 0.35 * (st.dial.target === 1 ? 1.15 : st.dial.target === 2 ? 0.85 : 1) * DT);
      }
    } else if (dib.mode === 'poke' && t - dib.modeT0 > 0.5) {
      setMode('pat');
    } else if (dib.mode === 'pat' && t - dib.modeT0 > 0.3) {
      const job = dib.job;
      dib.job = null;
      setMode('idle');
      job?.();
    } else if (dib.mode === 'idle' && !reduced) {
      // Gardening loop, then sleepy.
      const sleepAt = st.dial.target >= 3 ? 20 : 45;
      if (idleFor() > sleepAt) {
        walkTo(W.burrowU, 0.02, () => setMode('sleep'));
      } else if (idleFor() > 15) {
        setMode('sit');
      } else if (t > st.nextTend && st.sprouts.length) {
        st.nextTend = t + 6 + st.rnd() * 4;
        const s = st.sprouts[st.tendIdx++ % st.sprouts.length];
        walkTo(s.u, 0.09, () => {
          setMode('pat');
          dib.job = null;
        });
      }
    }
    if (dib.replantAt > 0 && t >= dib.replantAt && dib.mode === 'idle') {
      const spot = dib.replantSpot;
      dib.replantAt = -1;
      plantAt(spot);
    }
    if ((dib.mode === 'sit' || dib.mode === 'sleep') && idleFor() < 0.1) setMode(dib.mode === 'sleep' ? 'emerge' : 'idle');

    // Radial motion: hops/tumbles under low gravity; burrow sinks; sleep curls in.
    if (dib.mode === 'burrow') dib.h = -0.22 * p2in(Math.min(1, (t - dib.modeT0) / 0.4));
    else if (dib.mode === 'emerge') dib.h = (backOut(Math.min(1, (t - dib.modeT0) / 0.35)) - 1) * 0.22;
    else if (dib.mode === 'hidden') dib.h = -0.22;
    else if (dib.mode === 'sleep') dib.h = Math.max(-0.12, dib.h - 0.25 * DT);
    else if (!reduced && intro.time() < 2.1 && t >= 1.7) dib.h = (I.pop - 1) * 0.22 + Math.max(0, Math.sin(I.pop * Math.PI)) * 0.04;
    else {
      dib.vh -= G * DT;
      dib.h += dib.vh * DT;
      if (dib.h <= 0) {
        if (dib.vh < -0.2) {
          dib.squash.velocity -= 4 * Math.min(1, -dib.vh);
          sound.play('thup', { t, x: panOf(dib.u), gain: Math.min(1, -dib.vh) });
        }
        dib.h = 0;
        dib.vh = 0;
      }
    }
    dib.spin = dib.h > 0.002 && band === 'tumble' ? dib.spin + 2 * Math.PI * 1.25 * DT * 1.6 : dib.h > 0.002 ? dib.spin : 0;

    // Staging (not gaze): when idle or tending, his heading cheats 60 % toward the camera-facing
    // tangent rotated 35° to screen-left, so we see his face at three-quarters. Uses the nominal
    // camera (no parallax) so the simulation never depends on render state.
    if (['idle', 'pat', 'poke', 'sit'].includes(dib.mode) && dib.band === 'calm') {
      const camL = NOMINAL_CAM.clone().applyQuaternion(invQ);
      const toCam = camL.addScaledVector(dib.u, -camL.dot(dib.u)).normalize().applyAxisAngle(dib.u, -35 * deg); // negative about up = toward screen-left
      if (!dib.restFwd || dib.restMode !== dib.modeT0) (dib.restFwd = dib.fwd.clone()), (dib.restMode = dib.modeT0);
      const want = dib.restFwd.clone().multiplyScalar(0.4).addScaledVector(toCam, 0.6);
      want.addScaledVector(dib.u, -want.dot(dib.u)).normalize();
      dib.fwd.lerp(want, 1 - Math.exp(-4 * DT)).normalize();
    }

    // Lean into the surface motion (spring, max 24° / 12° reduced).
    const maxLean = (reduced ? 12 : 24) * deg;
    dib.leanF.target = Math.max(-maxLean, Math.min(maxLean, -vF * 0.6));
    dib.leanR.target = Math.max(-maxLean, Math.min(maxLean, vR * 0.6));
    dib.leanF.step(DT);
    dib.leanR.step(DT);
    dib.squash.target = 1;
    dib.squash.step(DT);

    // Sprouts: grow, and bend against the surface motion (inertia).
    for (const s of st.sprouts) {
      s.grow.step(DT);
      const sp = tmpV.copy(s.u).applyQuaternion(st.q);
      const sv = new Vector3().crossVectors(st.omega, sp).applyQuaternion(invQ);
      // Project onto the sprout's own tangent frame (the one placeOnPlanet gives it).
      const sf = SPROUT_FWD.clone().addScaledVector(s.u, -SPROUT_FWD.dot(s.u));
      if (sf.lengthSq() < 1e-6) sf.set(1, 0, 0).addScaledVector(s.u, -s.u.x);
      sf.normalize();
      const sr = new Vector3().crossVectors(s.u, sf);
      s.bendF.target = Math.max(-0.6, Math.min(0.6, -sv.dot(sf) * 0.5));
      s.bendR.target = Math.max(-0.6, Math.min(0.6, sv.dot(sr) * 0.5));
      s.bendF.step(DT);
      s.bendR.step(DT);
    }

    // Long-press pluck (450 ms).
    if (st.press && t - st.press.t0 >= 0.45) pluck(st.press.id, st.press.dir);

    // Moons: gravity toward the planet centre plus a gentle settling toward r_target.
    for (let i = st.moons.length - 1; i >= 0; i--) {
      const m = st.moons[i];
      if (reduced) {
        if (m.escape) st.moons.splice(i, 1); // no drifting away under reduced motion: just remove
        continue;
      }
      const r = m.pos.length();
      const rh = tmpV.copy(m.pos).divideScalar(r);
      const acc = rh.clone().multiplyScalar(-GM / (r * r));
      if (!m.escape) {
        const rT = 1.3 + 0.15 * Math.exp(-(t - m.born) / 40);
        const vr = m.vel.dot(rh);
        acc.addScaledVector(rh, 2.5 * (rT - r) - 1.2 * vr);
      }
      m.vel.addScaledVector(acc, DT);
      const x0 = m.pos.x;
      m.pos.addScaledVector(m.vel, DT);
      if (x0 * m.pos.x < 0 && m.pos.z > 0) sound.play('glint', { t, note: i }); // passing the front
      if (m.escape && r > 6) st.moons.splice(i, 1);
    }

    // Dial: detent spring unless dragged.
    if (!st.dial.dragging) {
      st.dial.spring.target = st.dial.target;
      st.dial.spring.step(DT);
    }

    const stop = Math.round(st.dial.spring.value);
    if (stop !== (st.dialStop ?? stop)) sound.play('click', { t, x: 0.6 });
    st.dialStop = stop;
    if (dib.mode === 'sleep' && t >= (st.nextSnore ?? 0)) {
      st.nextSnore = t + 2.4;
      sound.play('snore', { t, x: panOf(dib.u) });
    }

    // Pose snapshot at 12 fps ("on twos"): taken here, inside the fixed step, so the stepped
    // pose depends only on sim time, never on when the browser happens to draw.
    const pf = Math.floor(t * 12);
    if (reduced || pf !== st.poseFrame) {
      st.poseFrame = pf;
      st.pose = {
        pt: reduced ? t : pf / 12,
        leanF: dib.leanF.value,
        leanR: dib.leanR.value,
        squash: dib.squash.value,
        spin: dib.spin,
        mode: dib.mode,
        modeT0: dib.modeT0,
        band: dib.band,
        shake: reduced ? 0 : I.shake,
      };
    }
  }

  function moveAlong(dib, dir, dist) {
    const axis = new Vector3().crossVectors(dib.u, dir);
    if (axis.lengthSq() < 1e-10) return;
    axis.normalize();
    dib.u.applyAxisAngle(axis, dist / R).normalize();
    dib.fwd.applyAxisAngle(axis, dist / R);
    dib.fwd.addScaledVector(dib.u, -dib.fwd.dot(dib.u)).normalize();
  }

  function plantAt(u) {
    st.lastInteract = st.t;
    if (st.sprouts.length >= 7) {
      // Won't overcrowd: tend the oldest instead.
      const s = st.sprouts[0];
      walkTo(s.u, 0.09, () => setMode('pat'));
      return;
    }
    walkTo(u, 0.09, () => {
      setMode('poke');
      st.dib.job = () => addSprout(u, st.t);
    });
  }

  function pluck(id, dir) {
    st.press = null;
    pressRing.visible = false;
    const i = st.sprouts.findIndex((s) => s.id === id);
    if (i < 0) return;
    const s = st.sprouts[i];
    st.sprouts.splice(i, 1);
    sound.play('pluck', { t: st.t, x: panOf(s.u) });
    // Launch from the sprout tip with 1.08 × circular speed along the flick (or a tangent).
    const n = s.u.clone().applyQuaternion(st.q);
    const pos = n.clone().multiplyScalar(R + 0.14);
    let tdir = dir?.clone() ?? new Vector3();
    tdir.addScaledVector(n, -tdir.dot(n));
    if (tdir.lengthSq() < 1e-6) tdir.crossVectors(n, new Vector3(0, 0, 1));
    tdir.normalize();
    const r = pos.length();
    const vel = tdir.multiplyScalar(1.08 * Math.sqrt(GM / r));
    if (reduced) {
      const k = st.moons.filter((m) => !m.escape).length % 3;
      const a = (k / 3) * Math.PI * 2;
      st.moons.push({ pos: new Vector3(Math.cos(a) * 1.35, Math.sin(a) * 1.35 * 0.5, 0.6), vel: new Vector3(), born: st.t, escape: false });
    } else st.moons.push({ pos, vel, born: st.t, escape: false });
    const live = st.moons.filter((m) => !m.escape);
    if (live.length > 3) {
      const old = live[0];
      old.escape = true;
      old.vel.multiplyScalar(1.5).addScaledVector(old.pos.clone().normalize(), 0.6);
    }
    st.dib.watch = { moon: st.moons.at(-1), until: st.t + 7 };
    st.dib.replantAt = st.t + 2;
    st.dib.replantSpot = s.u.clone();
    st.lastInteract = st.t;
  }

  // --- per-frame -----------------------------------------------------------------------------------
  let simT = 0;
  let lastPose = null;
  const par = { x: new Spring({ zeta: 1, omega: 7 }), y: new Spring({ zeta: 1, omega: 7 }) };
  const pointerNdc = new Vector2();
  function frame(time) {
    if (time < simT - 1e-6) reset();
    const t0 = simT;
    while (simT + DT <= time + 1e-9) {
      simT += DT;
      sub(simT);
    }
    const fdt = simT - t0;
    uTime.value = reduced ? 0 : simT; // no star twinkle under reduced motion

    // Planet transform (intro scale/spin × spin quaternion).
    planet.quaternion.copy(st.q).multiply(tmpQ.setFromAxisAngle(UP, (reduced ? 0 : I.rot) * deg));
    const sc = reduced ? 1 : I.scale;
    planet.scale.setScalar(sc);
    W.atm.scale.setScalar(sc);
    W.atm.material.colorNode && (W.atm.visible = (reduced ? 1 : I.atm) > 0.01);
    // Soil mound: at the burrow in the intro, around Dibble while he's dug in.
    const dug = st.dib.mode === 'burrow' ? Math.min(1, (simT - st.dib.modeT0) / 0.4) : st.dib.mode === 'emerge' ? Math.max(0, 1 - (simT - st.dib.modeT0) / 0.35) : 0;
    if (dug > 0) {
      W.mound.scale.setScalar(Math.max(0.0001, dug));
      placeOnPlanet(W.mound, st.dib.u, new Vector3(1, 0, 0), 0);
    } else {
      W.mound.scale.setScalar(Math.max(0.0001, reduced ? 0 : I.mound));
      placeOnPlanet(W.mound, W.burrowU, new Vector3(1, 0, 0), 0);
    }

    // Dibble placement: continuous (no sliding judder).
    const dib = st.dib;
    placeOnPlanet(D.root, dib.u, dib.fwd, 0);
    D.lean.position.y = dib.h;
    D.shadow.position.y = 0.003 - dib.h;
    D.shadowAlpha.value = 0.35 * Math.max(0, 1 - Math.max(0, dib.h) / 0.4) * (dib.h < -0.05 ? 0 : 1);

    // Pose: stepped at 12 fps ("on twos"), smooth under reduced motion.
    if (st.pose && st.pose !== lastPose) {
      lastPose = st.pose;
      LIGHT.boil.value = reduced ? 0 : st.poseFrame % 64;
      applyPose(st.pose);
    }

    // Sprouts and moons.
    sproutPool.forEach((m, i) => {
      const s = st.sprouts[i];
      m.root.visible = !!s;
      if (!s) return;
      placeOnPlanet(m.root, s.u, new Vector3(0, 0, 1), 0);
      const g = Math.max(0.001, s.grow.value);
      m.root.scale.setScalar(g);
      m.links.forEach((l, k) => l.rotation.set(s.bendF.value * (0.2 + 0.1 * k), 0, s.bendR.value * (0.2 + 0.1 * k)));
      m.leaves.forEach((l) => (l.visible = g > 0.7));
    });
    moonPool.forEach((m, i) => {
      const mo = st.moons[i];
      m.root.visible = !!mo;
      if (!mo) return;
      m.root.position.copy(mo.pos);
      m.root.rotation.z += fdt * 0.6;
    });
    if (st.press) {
      const s = st.sprouts.find((x) => x.id === st.press.id);
      if (s) {
        pressRing.visible = true;
        placeOnPlanet(pressRing, s.u, new Vector3(0, 0, 1), 0.01);
        pressRing.rotateX(Math.PI / 2);
        pressRing.scale.setScalar(0.4 + 0.6 * Math.min(1, (simT - st.press.t0) / 0.45));
      }
    }

    // Weather dial → sun, tints, glow, stars.
    const v = st.dial.spring.value;
    const i0 = Math.max(0, Math.min(3, Math.floor(v)));
    const e = (ELEV[i0] + (ELEV[i0 + 1] - ELEV[i0]) * (v - i0)) * deg;
    LIGHT.sun.value.set(-Math.cos(e) * 0.8, Math.sin(e), Math.cos(e) * 0.6).normalize();
    const n = night();
    LIGHT.night.value = n;
    LIGHT.sunIntensity.value = 2.2 * 0.8 * (1 - 0.75 * n);
    LIGHT.hemiIntensity.value = 0.5; // constant fill so the night side stays readable
    W.haloStrength.value = 1.3 * Math.min(1, Math.max(0, (v - 1.8) / 1.2));
    for (const h of W.halos) h.visible = W.haloStrength.value > 0.01; // no sprite draws by day
    uStars.value = (reduced ? 1 : 0.6 + 0.4 * Math.min(1, simT / 0.8)) * (1 + 0.5 * n);
    const wig = I.dial > 0 && I.dial < 1 ? Math.sin(I.dial * Math.PI * 4) * 8 * deg * (1 - I.dial) : 0;
    dial.knob.rotation.y = -v * 72 * deg + wig;

    // Camera with parallax spring.
    par.x.target = reduced ? 0 : pointerNdc.x;
    par.y.target = reduced ? 0 : pointerNdc.y;
    par.x.step(Math.min(fdt, 0.1));
    par.y.step(Math.min(fdt, 0.1));
    const yaw = par.x.value * 4 * deg;
    const pitch = par.y.value * 3 * deg;
    if (zoom) {
      // ?zoom: a close-up on Dibble for look reviews.
      const p = D.root.getWorldPosition(new Vector3());
      const n = p.clone().normalize();
      const f = new Vector3(0, 0, 1).applyQuaternion(D.root.getWorldQuaternion(new Quaternion()));
      const side = new Vector3().crossVectors(n, f).normalize();
      // Three-quarter view on the snout side; the body fills ~35 % of the height.
      camera.position.copy(p).addScaledVector(n, 0.32).addScaledVector(f, 1.0).addScaledVector(side, 0.55);
      camera.up.copy(n);
      camera.lookAt(p.addScaledVector(n, 0.13));
    } else {
      const el = 12 * deg + pitch; // looks slightly down onto the front-top
      camera.position.set(LOOK.x + Math.sin(yaw) * Math.cos(el) * camDist, LOOK.y + Math.sin(el) * camDist, LOOK.z + Math.cos(yaw) * Math.cos(el) * camDist);
      camera.up.set(0, 1, 0);
      camera.lookAt(LOOK);
    }

    const w = st.omega.length();
    if (w > 0.3) sound.loop('whoosh', { gain: Math.min(0.4, (w - 0.3) * 0.09), f: 110 + w * 45 });
    renderer.render(scene, camera);
  }

  function applyPose(P) {
    const { pt, mode } = P;
    const breathe = reduced ? 0 : Math.sin((2 * Math.PI * pt) / (mode === 'sleep' ? 3.4 : 2.4));
    D.lean.rotation.set(P.leanF, 0, -P.leanR);
    if (P.spin) D.lean.rotateX(P.spin);
    const sq = P.squash;
    D.body.scale.set(1 / Math.sqrt(sq), sq * (1 + 0.015 * breathe), 1 / Math.sqrt(sq));
    // Shake off dust (intro and emerge): rotY ±12° × 3.
    const shakeT = mode === 'emerge' ? (pt - P.modeT0 - 0.35) / 0.36 : P.shake > 0 && P.shake < 1 ? P.shake : -1;
    D.body.rotation.y = shakeT > 0 && shakeT < 1 ? Math.sin(shakeT * Math.PI * 6) * 12 * deg : 0;
    // Paws: out to the sides when running, alternating strokes when poking/patting/digging.
    const running = P.band !== 'calm' && !['burrow', 'emerge', 'hidden'].includes(mode);
    const stroke = Math.floor(pt * 12) % 2 ? 1 : -1;
    D.paws.forEach((p, k) => {
      const side = k === 0 ? -1 : 1;
      p.rotation.set(0, 0, running ? side * 45 * deg : 0);
      if (mode === 'pat' || mode === 'burrow') p.rotation.x = (stroke * (k ? 1 : -1) * 25 - 10) * deg;
      else p.rotation.x = 0;
    });
    // Snout: pokes (3 dips), sniff while burrowed, yawn when sitting, watch a launched moon.
    let snoutX = 0;
    let snoutY = 0;
    if (mode === 'poke') snoutX = Math.abs(Math.sin(((pt - P.modeT0) / 0.5) * Math.PI * 3)) * 35 * deg;
    if (mode === 'burrow') snoutY = Math.sin(pt * (Math.PI / 0.7)) * 18 * deg;
    if (mode === 'sit') snoutX = -25 * deg * Math.max(0, Math.sin(Math.min(1, (pt - P.modeT0) / 0.6) * Math.PI));
    if (running) snoutX = -20 * deg;
    D.snout.rotation.set(snoutX, snoutY, 0);
    // Sitting / sleeping: lower and folded.
    D.body.position.y = mode === 'sit' ? -0.02 : 0;
    // Scarf tail: streams against motion, sways in a faint breeze.
    const stream = Math.min(1.3, Math.hypot(P.leanF, P.leanR) * 3);
    D.chain.forEach((l, k) => {
      l.rotation.x = -(0.25 + stream * 0.4) * (k ? 0.5 : 1) + (reduced ? 0 : Math.sin(pt * 1.25 + k) * 0.1); // no idle breeze under reduced motion
      l.rotation.z = reduced ? 0 : Math.sin(pt * 0.8 + k * 0.7) * 0.1;
    });
  }

  function reset() {
    simT = 0;
    st = initState();
    if (reduced) {
      st.dib.h = 0;
      st.dib.mode = 'idle';
      addSprout(W.burrowU.clone().applyAxisAngle(new Vector3(1, 0, 0), -0.22).normalize(), 0, true);
    }
    if (!reduced) intro.time(0);
    lastPose = null;
    syncInput?.();
  }

  // --- input --------------------------------------------------------------------------------------
  const canvas = renderer.domElement;
  const ray = new Raycaster();
  const arcSphere = new Sphere(new Vector3(), 1.1 * R);
  const setNdc = (e) => pointerNdc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  const arcDir = (out) => {
    ray.setFromCamera(pointerNdc, camera);
    if (!ray.ray.intersectSphere(arcSphere, out)) {
      // Off the sphere: use the closest point on its silhouette.
      ray.ray.closestPointToPoint(arcSphere.center, out);
    }
    return out.normalize();
  };
  let down = null;
  canvas.addEventListener('pointerdown', (e) => {
    setNdc(e);
    st.lastInteract = simT;
    ray.setFromCamera(pointerNdc, camera);
    // Dial?
    if (ray.intersectObject(dial.root, true).length) {
      down = { kind: 'dial', x: e.clientX, y: e.clientY, v0: st.dial.spring.value };
      st.dial.dragging = true;
      canvas.setPointerCapture(e.pointerId);
      return;
    }
    // Sprout? (long-press to pluck)
    const sproutHit = sproutPool.findIndex((m) => m.root.visible && ray.intersectObject(m.root, true).length);
    if (sproutHit >= 0 && st.sprouts[sproutHit]) {
      st.press = { id: st.sprouts[sproutHit].id, t0: simT, dir: null };
      down = { kind: 'press', x: e.clientX, y: e.clientY, stretch: sound.play('stretch', { t: simT, x: pointerNdc.x }) };
      return;
    }
    const hit = ray.intersectObject(W.ground, false)[0];
    if (hit) {
      down = { kind: 'planet', x: e.clientX, y: e.clientY, moved: false, prev: arcDir(new Vector3()), point: hit.point.clone() };
      canvas.setPointerCapture(e.pointerId);
    }
  });
  addEventListener('pointermove', (e) => {
    setNdc(e);
    if (!down) {
      ray.setFromCamera(pointerNdc, camera);
      canvas.style.cursor = ray.intersectObject(W.ground, false).length ? 'grab' : ray.intersectObject(dial.root, true).length ? 'pointer' : 'default';
      return;
    }
    st.lastInteract = simT;
    if (down.kind === 'dial') {
      st.dial.spring.value = Math.max(0, Math.min(4, down.v0 + (e.clientX - down.x - (e.clientY - down.y)) / 60));
      st.dial.spring.velocity = 0;
      return;
    }
    if (down.kind === 'press') {
      const dx = e.clientX - down.x;
      const dy = e.clientY - down.y;
      if (st.press) st.press.dir = new Vector3(dx, -dy, 0).normalize();
      return;
    }
    if (down.kind === 'planet') {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
      if (!down.moved) return;
      st.dragging = true;
      canvas.style.cursor = 'grabbing';
      const cur = arcDir(new Vector3());
      const axis = new Vector3().crossVectors(down.prev, cur);
      const a = Math.asin(Math.min(1, axis.length()));
      if (a > 1e-5) {
        axis.normalize();
        st.q.premultiply(new Quaternion().setFromAxisAngle(axis, a));
        st.samples.push({ t: performance.now(), w: axis.multiplyScalar(a) });
        st.lastDragMove = simT;
        // Live ω from the last 80 ms, so Dibble reacts while you're still spinning.
        const now = performance.now();
        st.samples = st.samples.filter((x) => now - x.t <= 200);
        const recent = st.samples.filter((x) => now - x.t <= 80);
        if (recent.length > 1) {
          const w = new Vector3();
          recent.forEach((x) => w.add(x.w));
          st.omega.copy(w).multiplyScalar(1000 / Math.max(16, now - recent[0].t));
        }
      }
      down.prev = cur;
    }
  });
  const endPointer = () => {
    if (!down) return;
    if (down.kind === 'dial') {
      st.dial.dragging = false;
      st.dial.target = Math.round(st.dial.spring.value);
      syncInput();
    } else if (down.kind === 'press') {
      if (st.press) {
        // released early: no pluck
        st.press = null;
        pressRing.visible = false;
        down.stretch?.stop();
      }
    } else if (down.kind === 'planet') {
      if (down.moved) {
        // Angular velocity from the last 80 ms of the drag.
        const now = performance.now();
        const recent = st.samples.filter((s) => now - s.t <= 80);
        const w = new Vector3();
        recent.forEach((s) => w.add(s.w));
        const span = recent.length > 1 ? Math.max(16, now - recent[0].t) : 16;
        st.omega.copy(w).multiplyScalar(1000 / span);
      } else {
        const u = down.point.clone().applyMatrix4(planet.matrixWorld.clone().invert()).normalize();
        plantAt(u);
      }
      st.dragging = false;
      st.samples = [];
    }
    down = null;
    canvas.style.cursor = 'default';
  };
  addEventListener('pointerup', endPointer);
  addEventListener('pointercancel', endPointer);

  // Real range input (keyboard / screen readers) drives the same dial.
  const syncInput = () => {
    skyInput.value = String(st.dial.target);
    skyLabel.textContent = SKY_NAMES[st.dial.target];
    skyInput.setAttribute('aria-valuetext', SKY_NAMES[st.dial.target]);
  };
  skyInput.addEventListener('input', () => {
    st.dial.target = Number(skyInput.value);
    st.lastInteract = simT;
    skyLabel.textContent = SKY_NAMES[st.dial.target];
    skyInput.setAttribute('aria-valuetext', SKY_NAMES[st.dial.target]);
  });
  syncInput();

  // Keyboard path (WCAG 2.1.1): buttons that appear on focus.
  const kbd = (id, fn) => document.getElementById(id)?.addEventListener('click', fn);
  kbd('kbd-spin', () => ((st.lastInteract = simT), st.omega.set(0, reduced ? 1 : 1.6, 0)));
  kbd('kbd-spin-hard', () => ((st.lastInteract = simT), st.omega.set(0, reduced ? 1.5 : 6, 0)));
  kbd('kbd-plant', () => plantAt(st.dib.u.clone().applyAxisAngle(new Vector3(0, 1, 0), 0.5).addScaledVector(st.dib.fwd, 0.3).normalize()));
  kbd('kbd-pluck', () => st.sprouts.length && pluck(st.sprouts.at(-1).id, null));
  lab.plant = (x, y, z) => plantAt(new Vector3(x, y, z).normalize());
  lab.spin = (wx, wy, wz) => st.omega.set(wx, wy, wz);
  lab.pluck = () => st.sprouts[0] && pluck(st.sprouts[0].id, null);
  lab.sky = (v) => ((st.dial.target = v), syncInput());
  lab.mode = () => st.dib.mode;
  lab.band = () => st.dib.band;
  await startLoop(renderer, frame);
  setReady(backend);
} else {
  tag.style.visibility = 'visible';
}

export { tangentQuat };
