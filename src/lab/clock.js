import { flags, lab } from './hooks.js';

// Drives an experiment's update(time, dt) + render() with the lab's rules:
// real time normally, fixed 1/60 s steps under ?freeze, a single held frame under ?t.
/**
 * Starts the loop and resolves once the first frame has been presented and
 * fonts are loaded (call setReady after it).
 */
export async function startLoop(renderer, experimentStep) {
  const step = (t, dt) => {
    renderer.info.reset();
    experimentStep(t, dt);
  };
  const FIXED = 1 / 60;
  let time = flags.t ?? 0;
  let last = performance.now();
  const samples = [];
  let pending = 0;
  let waiters = [];

  const tick = (now = performance.now()) => {
    if (lab.paused && pending === 0) {
      last = now;
      return;
    }
    const realDt = Math.min((now - last) / 1000, 0.1);
    samples.push(now - last);
    if (samples.length > 60) samples.shift();
    last = now;

    const dt = flags.freeze ? FIXED : realDt;
    time += dt;
    step(time, dt);

    if (pending > 0 && --pending === 0) {
      waiters.forEach((w) => w());
      waiters = [];
    }
  };

  lab.fps = () => {
    if (!samples.length) return 0;
    const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
    return mean > 0 ? 1000 / mean : 0;
  };

  if (flags.t !== null) {
    // Hold at t: render once, then only on demand via __lab.frame(n).
    step(time, 0);
    await afterPresent();
    lab.seek = async (t) => {
      time = t;
      step(time, 0);
      await new Promise(requestAnimationFrame);
    };
    // One render per call: three's RenderPipeline re-renders scene passes only once per
    // browser frame, so n renders in a row would all show the first step. Experiments
    // must therefore treat step(time, dt) as "show time t" (fast-forwarding any simulation).
    lab.frame = async (n = 1) => {
      time += n * FIXED;
      step(time, n * FIXED);
      await new Promise(requestAnimationFrame);
    };
    return;
  }

  lab.seek = async (t) => {
    time = t;
    await lab.frame(1);
  };
  lab.frame = (n = 1) =>
    new Promise((resolve) => {
      pending = Math.max(pending, n);
      waiters.push(resolve);
    });
  renderer.setAnimationLoop(tick);
  await lab.frame(1);
  await afterPresent();
}

async function afterPresent() {
  await document.fonts.ready;
  await new Promise(requestAnimationFrame);
}
