import { Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, PointLight, Vector3, Vector2, Plane, Raycaster } from 'three/webgpu';
import gsap from 'gsap';
import { flags, lab, random, makeRandom, setReady } from '../../src/lab/hooks.js';
import { boot } from '../../src/lab/renderer.js';
import { startLoop } from '../../src/lab/clock.js';
import { mountChrome, showNoGL } from '../../src/lab/chrome.js';
import { Spring } from '../../src/lab/spring.js';
import { createSound } from '../../src/lab/sound.js';
import { voices, guards } from './sound.js';
import { buildMachine, EYE_LAYER, deg } from './machine.js';
import { EyeRig } from './eyes.js';
import { Ticket } from './ticket.js';
import { GlyphField } from './glyphs.js';
import { createPost } from './post.js';
import { MOTION, TICKET_LINES } from './palette.js';
import { createPad, commentFor, DEMO } from './pad.js';
import './style.css';
import plainPosterUrl from './thumb.webp';
import holidayPosterUrl from './thumb-holiday.webp';

mountChrome({ title: 'Tikk, the googly ticket machine' });
const stage = document.getElementById('stage');
const headline = document.getElementById('headline');
// Greeting wobble (and hint fade) off for pixel tests and the reduced-motion path (incl. ?motion=reduce).
if (flags.freeze || flags.reducedMotion) document.documentElement.classList.add('tikk-still');
const hint = document.getElementById('hint');
const printBtn = document.getElementById('print');
const drawBtn = document.getElementById('draw');
const live = document.getElementById('live');
const reduced = flags.reducedMotion;
if ('ontouchstart' in window) hint.textContent = '(tap anywhere)';

const glyphs = new GlyphField(stage, { rand: random, reduced });
const created = await boot(stage, (el) => showNoGL(el, { poster: flags.holiday ? holidayPosterUrl : plainPosterUrl }), { alpha: true });

if (created) {
  const { renderer, backend } = created;
  renderer.setClearColor(0x000000, 0);

  // --- scene ------------------------------------------------------------------
  const scene = new Scene();
  const machine = buildMachine();
  scene.add(machine.rig, machine.shadow);

  // P2: warm fill so the shadow side stays on tone 1 or above.
  const hemi = new HemisphereLight('#FFE6D8', '#3A1E1A', 1.15);
  const key = new DirectionalLight('#ffffff', 1.6);
  key.position.set(-0.5, 1, 0.8).multiplyScalar(6);
  const rim = new DirectionalLight('#FFB08A', 0.8);
  rim.position.set(1.2, 0.8, -1.0).multiplyScalar(5);
  // A close point light above the front gives the flat face a top → bottom falloff,
  // which the dither turns into visible tone steps.
  const top = new PointLight('#fff1e6', 10.5, 0, 2); // P3: ×0.75 keeps the body off the paper-white tone
  top.position.set(-0.8, 3.4, 2.4);
  for (const l of [hemi, key, rim, top]) {
    l.layers.enableAll();
    scene.add(l);
  }

  const camera = new PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 50);
  const eyeCam = camera.clone();
  eyeCam.layers.set(EYE_LAYER);
  const camTarget = new Vector3(0, 1.3, 0);
  const tmpShow = new Vector3();
  const padView = new Spring({ zeta: 1, omega: 16 }); // 0 = normal framing, 1 = beside or above the drawing pad
  const showView = new Spring({ zeta: 1, omega: 7 }); // 1 = close-up on a hanging drawing
  const layout = () => {
    const aspect = innerWidth / innerHeight;
    // Fit the machine's ~1.9-unit width on narrow screens; on phones it sits in the top 60 %.
    const narrow = aspect < 0.8;
    // Phones: a little smaller and higher so the copy + holiday greeting sit below him.
    const z = Math.max(innerHeight < 480 ? 9.5 : 7.5, (narrow ? 2.15 : 1.7) / (Math.tan(15 * deg) * aspect)); // short landscape phones: back off so the hat clears the bar
    const ty = narrow ? 0.05 : 1.45; // drop him a little so the party hat clears the top bar
    // With the pad open he moves out of its way: up and smaller on phones, left elsewhere.
    const v = padView.value;
    const short = innerHeight < 480;
    const zp = z / (narrow ? 0.55 : short ? 0.85 : 1);
    const halfH = zp * Math.tan(15 * deg);
    const zz = z + (zp - z) * v;
    const tx = narrow ? 0 : halfH * aspect * (short ? 0.42 : 0.3) * v;
    camera.aspect = aspect;
    camera.position.set(tx, 2.1, zz); // a little above eye level: roll top reads, lean stays
    camTarget.set(tx, ty + (narrow ? 1.75 - 0.62 * halfH - ty : 0) * v, 0);
    // Close-up: his eyes at the top, the end of the ticket at the bottom.
    const s = showView.value;
    // World y from −0.68 (ticket end) to 1.85 (eyes) at the ticket's depth (z ≈ 1.3), below the 56 px bar.
    const showH = 2.53 / (1 - 56 / innerHeight) / 2;
    camera.position.lerp(tmpShow.set(0, showH - 0.68, 1.3 + showH / Math.tan(15 * deg)), s);
    camTarget.lerp(tmpShow.set(0, showH - 0.68, 0), s);
    camera.lookAt(camTarget);
    camera.updateProjectionMatrix();
    eyeCam.copy(camera, false);
    eyeCam.layers.set(EYE_LAYER);
  };
  let layoutFor = 0;
  layout();
  addEventListener('resize', layout);

  const post = createPost(renderer, scene, camera, eyeCam);
  const dpr = renderer.getPixelRatio();
  post.uCell.value = 2 * dpr; // owner's pick: finer dots, more detail
  post.uMargin.value = 8 * dpr;

  // --- state -------------------------------------------------------------------
  const sound = createSound({ voices, guards, accent: '#FF8A5B' });
  const eyes = machine.eyes.map((e) => new EyeRig(e, { reduced }));
  const B = MOTION.body;
  const yaw = new Spring({ zeta: B.zeta, omega: B.omega });
  const pitch = new Spring({ zeta: B.zeta, omega: B.omega });
  const lidYaw = new Spring({ zeta: 0.6, omega: 9 });
  const S = { glyph: 1, drop: 0, sqY: 1, sqX: 1, pupil: 1 }; // intro-driven values

  const intro = gsap.timeline({ paused: true });
  intro
    .fromTo(S, { glyph: 0 }, { glyph: 1, duration: 0.6, ease: 'power1.out' }, 0)
    .fromTo(S, { drop: 2.5 }, { drop: 0, duration: 0.7, ease: 'back.out(1.6)' }, 0.2)
    .to(S, { sqY: 0.92, sqX: 1.05, duration: 0.08, ease: 'power2.out' }, 0.9)
    .to(S, { sqY: 1, sqX: 1, duration: 0.18, ease: 'elastic.out(1, 0.5)' }, 0.98)
    .fromTo(S, { pupil: 0.2 }, { pupil: 1, duration: 0.3, ease: 'back.out(2)' }, 1.2)
    .fromTo(headline, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' }, 1.6);
  if (reduced) intro.progress(1);

  const ease = (name) => gsap.parseEase(name);
  const e2in = ease('power2.in');
  const e2out = ease('power2.out');
  const e1out = ease('power1.out');
  const e1io = ease('power1.inOut');
  const backOut = ease('back.out(2.5)');

  // Simulation randomness has its own stream, recreated on reset (seek backwards = fresh load).
  let simRandom = makeRandom(1);

  // Blinks: a seeded schedule, so a given time always shows the same lids.
  const BL = MOTION.blink;
  const INTRO_BLINKS = reduced ? [] : [1.5, 1.72];
  const blinks = [...INTRO_BLINKS];
  let nextBlink = reduced ? 1 : 2.6;
  const extendBlinks = (until) => {
    while (nextBlink < until) {
      nextBlink += BL.every + (simRandom() * 2 - 1) * BL.jitter;
      blinks.push(nextBlink);
      if (!reduced && simRandom() < BL.double) blinks.push(nextBlink + 0.14 + BL.close + BL.hold + BL.open);
    }
  };
  const blinkAt = (t) => {
    let v = 0;
    for (let i = blinks.length - 1; i >= 0; i--) {
      const e = t - blinks[i];
      if (e < 0) continue;
      if (e > 0.3) break;
      if (e < BL.close) v = Math.max(v, e2in(e / BL.close));
      else if (e < BL.close + BL.hold) v = 1;
      else if (e < BL.close + BL.hold + BL.open) v = Math.max(v, 1 - e2out((e - BL.close - BL.hold) / BL.open));
    }
    return v;
  };

  // Pointer, in NDC and CSS px.
  const pointer = { has: false, ndc: new Vector2(), css: { x: 0, y: 0 }, lastMove: -1e9, inside: false };
  let simT = 0;
  const gaze = new Plane(new Vector3(0, 0, -1), 2.5); // z = 2.5
  const ray = new Raycaster();
  const target = new Vector3();
  const tmp = new Vector3();

  // Prints.
  const P = MOTION.print;
  const tickets = [];
  let active = null;
  let queued = false;
  let clicks = 0;
  let squintUntil = -1;
  let lookTicket = null;
  let lookTicketUntil = -1;
  const hops = []; // { t0, amp, dur }

  const HOLD = 2.4; // a drawing hangs this long before it tears off, so there is time to admire it
  const startPrint = (t, text, length, marks = null) => {
    const ticket = new Ticket({ text, length, slot: machine.slot, marks });
    machine.root.add(ticket.mesh);
    tickets.push(ticket);
    active = { t0: t, ticket, F: P.feedBase + P.feedPerUnit * length, torn: false, marks, hold: marks ? HOLD : P.tearDelay };
    if (marks && !reduced) (lookTicket = ticket), (lookTicketUntil = t + active.F + HOLD);
    sound.play('print', { t, feed: active.F });
  };
  let lastInput = 0;
  let demoDone = false;
  let pending = null; // { marks, landed }: a drawing on its way into the slot. It always prints next.
  const requestPrint = () => {
    lastInput = simT;
    if (pending) return; // the second tap of a double-tap on Print lands on the canvas
    clicks++;
    hint.classList.remove('show');
    if (!active) startPrint(simT, TICKET_LINES[Math.floor(simRandom() * TICKET_LINES.length)], 0.9 + simRandom() * 0.7);
    else if (!queued) queued = true;
    else {
      squintUntil = simT + 0.2; // busy
      sound.play('busy', { t: simT });
    }
  };

  const DRAW_LENGTH = 1.42;
  const printDrawing = (marks) => {
    if (active) return null;
    pending = null;
    clicks++;
    lastInput = simT;
    hint.classList.remove('show');
    const text = commentFor(marks, simRandom);
    startPrint(simT, text, DRAW_LENGTH, marks);
    live.textContent = `Ticket printed. Tikk says: ${text}`;
    return text;
  };

  function printState(t) {
    // Returns body offsets for the active print (squash, shake, crank, LED) at time t.
    const r = { sq: 1, sx: 0, rz: 0, crank: 0, led: null };
    if (!active) return r;
    const e = t - active.t0;
    const fe = e - 0.12;
    const prog = Math.min(Math.max(fe / active.F, 0), 1);
    if (!reduced) {
      if (e < P.anticipation) r.sq = 1 - 0.05 * e2in(e / P.anticipation);
      else if (e < P.anticipation + 0.22) r.sq = 0.95 + 0.05 * backOut((e - P.anticipation) / 0.22);
      if (fe > 0 && fe < active.F) {
        const env = Math.min(1, fe / 0.08) * Math.min(1, (active.F - fe) / 0.12);
        const w = 2 * Math.PI * P.shakeHz * e;
        r.sx = P.shake * env * Math.sin(w);
        r.rz = P.shakeRot * deg * env * Math.sin(w + 1.3);
      }
      r.crank = -2 * 2 * Math.PI * e1io(prog);
    }
    if (fe > 0 && fe < active.F) r.led = Math.floor(e * 12) % 2 ? 1 : 0.15;
    return r;
  }

  function feedAt(t) {
    const e = t - active.t0 - 0.12;
    if (reduced) return Math.floor(Math.min(Math.max(e, 0) / 0.15, 3)) / 3;
    const x = Math.min(Math.max(e / active.F, 0), 1) * P.steps;
    const i = Math.floor(x);
    return i >= P.steps ? 1 : (i + e1out(x - i)) / P.steps;
  }

  function hopAt(t) {
    let y = 0;
    for (const h of hops) {
      const e = t - h.t0;
      if (e >= 0 && e < h.dur) y += h.amp * Math.sin((Math.PI * e) / h.dur);
    }
    return y;
  }

  // Where the eyes look: a falling ticket, the pointer on the gaze plane, or a daydream path.
  function lookTarget(t, out) {
    if (lookTicket && t < lookTicketUntil) return lookTicket.mesh.getWorldPosition(out);
    const idle = t - pointer.lastMove;
    if (pointer.has && pointer.inside && idle < 8) {
      ray.setFromCamera(pointer.ndc, camera);
      if (ray.ray.intersectPlane(gaze, out)) return out;
    }
    if (pointer.has && !pointer.inside && idle < 1.2) {
      ray.setFromCamera(pointer.ndc, camera);
      if (ray.ray.intersectPlane(gaze, out)) return out;
    }
    // Reduced motion: no ambient drift, look straight ahead.
    if (reduced) return out.set(0, 1.5, 2.5);
    // Daydream: slow Lissajous (x period 7 s, y period 11 s).
    return out.set(Math.sin((2 * Math.PI * t) / 7) * 1.6, 1.5 + Math.sin((2 * Math.PI * t) / 11) * 0.8, 2.5);
  }

  // --- one fixed sub-step of the simulation -----------------------------------
  const DT = 1 / 240;
  let introHello = reduced;
  function sub(t) {
    if (!reduced) intro.time(Math.min(t, intro.duration()));
    if (!introHello && t >= 2.1) {
      introHello = true;
      flags.holiday ? startPrint(t, 'HAPPY HOLIDAYS!', 0.5) : startPrint(t, 'HELLO.', 0.35);
    }
    if (pending?.landed && !active) printDrawing(pending.marks);
    // Nobody has touched anything for a while: Tikk shows what the pencil is for, once.
    if (!demoDone && !active && t - lastInput >= 25) {
      demoDone = true;
      startPrint(t, 'YOUR TURN.', DRAW_LENGTH, DEMO);
    }
    showView.target = active?.marks ? 1 : 0;
    if (reduced) showView.snap(showView.target);
    padView.step(DT);
    showView.step(DT);
    const view = padView.value + 10 * showView.value;
    if (Math.abs(view - layoutFor) > 1e-4) (layoutFor = view), layout();
    extendBlinks(t + 10);
    const now = (at) => at > t - DT && at <= t;
    if (!reduced && now(0.9)) sound.play('clunk', { t });
    for (let i = blinks.length - 1; i >= 0 && blinks[i] > t - 1; i--) if (now(blinks[i])) sound.play('blink', { t });

    // Print lifecycle.
    if (active) {
      const end = active.t0 + 0.12 + active.F;
      if (!active.torn && t >= end && !reduced && hops.every((h) => h.t0 !== end)) {
        hops.push({ t0: end, amp: 0.05, dur: 0.32 }); // hiccup
      }
      if (t >= end + active.hold) {
        const tk = active.ticket;
        tk.feed = 1;
        tk.layout();
        scene.attach(tk.mesh);
        tk.tear((simRandom() * 2 - 1) * 0.4, P.gravity);
        sound.play('rip', { t });
        if (!reduced) sound.play('flutter', { t });
        if (reduced) tk.fadeFrom = t;
        lookTicket = reduced ? null : tk;
        lookTicketUntil = t + 0.6;
        active = null;
        if (queued) {
          queued = false;
          startPrint(t, TICKET_LINES[Math.floor(simRandom() * TICKET_LINES.length)], 0.9 + simRandom() * 0.7);
        }
      }
    }

    for (let i = hops.length - 1; i >= 0; i--) if (t > hops[i].t0 + hops[i].dur) hops.splice(i, 1);
    lookTarget(t, target);

    // Body: yaw/pitch toward the target, clamped, via a slow heavy spring.
    if (!reduced) {
      yaw.target = Math.max(-B.maxYaw, Math.min(B.maxYaw, Math.atan2(target.x, target.z + 2) / deg)) * deg;
      pitch.target = Math.max(-B.maxPitch, Math.min(B.maxPitch, -Math.atan2(target.y - 1.3, target.z + 2) / deg)) * deg;
      yaw.step(DT);
      pitch.step(DT);
      lidYaw.target = yaw.value * 0.2;
      lidYaw.step(DT);
    }

    const ps = printState(t);
    const br = reduced ? 0 : Math.sin((2 * Math.PI * t) / MOTION.breathe.period);
    const rig = machine.rig;
    rig.position.set(ps.sx, 0.12 + S.drop + hopAt(t), 0);
    rig.rotation.set(B.restPitch * deg + pitch.value, yaw.value, B.restRoll * deg + ps.rz);
    rig.scale.set(S.sqX * (1 - MOTION.breathe.scaleX * br), S.sqY * ps.sq * (1 + MOTION.breathe.scaleY * br), 1);
    machine.lid.rotation.y = lidYaw.value;
    machine.crank.rotation.x = ps.crank;
    machine.ledLevel.value = ps.led ?? 0.3 + 0.1 * br;

    for (const e of eyes) e.step(target, DT);

    for (const tk of tickets) if (tk.free) tk.stepFree(DT);
  }

  function frame(time) {
    if (time < simT - 1e-6) reset(); // seek backwards: replay from 0
    // No cap: the clock already limits real-time dt to 0.1 s, and ?t= / seek must reach any time.
    while (simT + DT <= time + 1e-9) {
      simT += DT;
      sub(simT);
    }

    // Per-frame visuals.
    if (active) {
      active.ticket.feed = feedAt(simT);
      active.ticket.layout();
    }
    for (let i = tickets.length - 1; i >= 0; i--) {
      const tk = tickets[i];
      if (tk.fadeFrom !== undefined) {
        tk.mesh.material.transparent = true;
        tk.mesh.material.opacity = Math.max(0, 1 - (simT - tk.fadeFrom) / 0.3);
      }
      const gone = tk.free && (tk.mesh.position.y < -4 || tk.mesh.material.opacity === 0);
      const extra = tk.free && tickets.filter((x) => x.free).length > 3 && tickets.find((x) => x.free) === tk;
      if (gone || extra) {
        tk.mesh.removeFromParent();
        tk.dispose();
        tickets.splice(i, 1);
      }
    }
    const blink = blinkAt(simT);
    const squint = simT < squintUntil ? 0.4 : 0;
    eyes.forEach((e, i) => {
      const lag = i === 1 ? blinkAt(simT - BL.smallDelay) : blink;
      e.eye.close.value = Math.max(lag, squint);
      e.apply(S.pupil);
    });

    glyphs.opacity = S.glyph;
    if (pointer.has && pointer.inside && !reduced) glyphs.pointer = pointer.css;
    else glyphs.pointer = null;
    glyphs.draw(simT);
    hint.classList.toggle('show', !reduced && clicks === 0 && simT > 6); // a pure function of time (seek-safe)

    document.documentElement.classList.toggle('tikk-showing', !!active?.marks);
    if (demoDone && !drew) drawBtn.classList.add('wiggle');
    pad.sync();
    post.pipeline.render();
  }

  // Everything the simulation reads goes back to its t = 0 state.
  function reset() {
    simT = 0;
    simRandom = makeRandom(1);
    blinks.length = 0;
    blinks.push(...INTRO_BLINKS);
    nextBlink = reduced ? 1 : 2.6;
    squintUntil = -1;
    lookTicket = null;
    lookTicketUntil = -1;
    lidYaw.snap(0);
    for (const e of eyes) e.reset();
    if (!reduced) intro.time(0);
    active = null;
    queued = false;
    for (const tk of tickets) {
      tk.mesh.removeFromParent();
      tk.dispose();
    }
    tickets.length = 0;
    hops.length = 0;
    introHello = reduced;
    lastInput = 0;
    pending = null;
    demoDone = false;
    showView.snap(0);
    layout();
    layoutFor = padView.value;
    drawBtn.classList.remove('wiggle');
    yaw.snap(0);
    pitch.snap(0);
  }

  // --- input ----------------------------------------------------------------------
  const canvas = renderer.domElement;
  const updatePointer = (e) => {
    // Browsers send a phantom pointermove (no movement) after load or layout: nobody is there.
    // (Touch is excluded: some browsers report 0 movement for real finger moves.)
    if (e.type === 'pointermove' && e.pointerType !== 'touch' && !e.movementX && !e.movementY && (!pointer.has || (e.clientX === pointer.css.x && e.clientY === pointer.css.y))) return;
    pointer.has = true;
    pointer.inside = true;
    pointer.css = { x: e.clientX, y: e.clientY };
    pointer.ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    pointer.lastMove = simT;
    lastInput = simT;
  };
  addEventListener('pointermove', updatePointer);
  document.documentElement.addEventListener('pointerleave', () => (pointer.inside = false));
  let hovering = false;
  canvas.addEventListener('pointermove', () => {
    ray.setFromCamera(pointer.ndc, camera);
    const hit = ray.intersectObject(machine.body, false).length > 0;
    if (hit && !hovering && !reduced) {
      hops.push({ t0: simT, amp: 0.03, dur: 0.16 });
      sound.play('hover', { t: simT });
    }
    hovering = hit;
    canvas.style.cursor = hit ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerdown', (e) => {
    updatePointer(e);
    requestPrint();
  });
  printBtn.addEventListener('click', requestPrint);

  // Drawing pad: the picture flies from the pad into the slot, then prints.
  let drew = false;
  const slotOnScreen = () => {
    const p = machine.root.localToWorld(new Vector3(0, machine.slot.y, machine.slot.z)).project(camera);
    return { x: ((p.x + 1) / 2) * innerWidth, y: ((1 - p.y) / 2) * innerHeight };
  };
  const pad = createPad({
    opener: drawBtn,
    sound,
    canPrint: () => !active && !pending,
    onBusy: () => (live.textContent = 'Tikk is still printing. Your drawing is safe: try again in a moment.'),
    onToggle(open) {
      drew = true;
      lastInput = simT;
      drawBtn.classList.remove('wiggle');
      document.documentElement.classList.toggle('tikk-pad', open);
      for (const el of [stage, headline, drawBtn.parentElement]) el.inert = open;
      padView.target = open ? 1 : 0;
      if (reduced) padView.snap(padView.target);
    },
    onPrint(marks, canvas, from) {
      pending = { marks, landed: false };
      // On phones the pause button sits under Print: a double-tap must not freeze him mid-swallow.
      document.documentElement.classList.add('tikk-landing');
      setTimeout(() => document.documentElement.classList.remove('tikk-landing'), 1000);
      if (reduced || flags.freeze) return printDrawing(marks);
      const fly = document.createElement('canvas');
      fly.className = 'pad-fly';
      fly.width = fly.height = 512;
      fly.getContext('2d').drawImage(canvas, 0, 0);
      Object.assign(fly.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px` });
      document.body.append(fly);
      const s = slotOnScreen();
      const dx = s.x - from.left - from.width / 2;
      const dy = s.y - from.top - from.height / 2;
      const done = () => {
        fly.remove();
        sound.play('gulp');
        if (pending) pending.landed = true; // prints on the next step, or as soon as Tikk is free
      };
      fly.animate(
        [{ transform: 'none' }, { transform: `translate(${dx * 0.6}px, ${dy * 0.6 - 60}px) scale(0.5)`, offset: 0.55 }, { transform: `translate(${dx}px, ${dy}px) scale(0.1)`, opacity: 0.6 }],
        { duration: 360, easing: 'ease-in' },
      ).finished.then(done, done);
    },
  });
  drawBtn.addEventListener('click', pad.open);

  // Ripple in the glyph field when the machine lands (t = 0.9 s).
  const feet = new Vector3(0, 0, 0).project(camera);
  glyphs.ripple = reduced ? null : { x: ((feet.x + 1) / 2) * innerWidth, y: ((1 - feet.y) / 2) * innerHeight, t0: 0.9 };

  // Theory drawer controls.
  const bind = (id, fn) => document.getElementById(id)?.addEventListener('input', (e) => fn(e.target));
  bind('ctl-dither', (el) => (post.uDither.value = el.checked ? 1 : 0));
  bind('ctl-cell', (el) => {
    post.uCell.value = Number(el.value) * dpr;
    document.getElementById('ctl-cell-v').textContent = el.value;
  });
  bind('ctl-gravity', (el) => {
    MOTION.googly.gravity = Number(el.value);
    document.getElementById('ctl-gravity-v').textContent = el.value;
  });
  bind('ctl-damping', (el) => {
    MOTION.googly.zeta = Number(el.value);
    document.getElementById('ctl-damping-v').textContent = el.value;
  });

  lab.drawTicket = (marks = DEMO) => printDrawing(marks); // test hook: print a drawing
  lab.print = requestPrint; // test hook: trigger a print without a pointer
  await startLoop(renderer, frame);
  setReady(backend);
} else {
  headline.style.visibility = 'visible';
}
