// Deterministic test hooks shared by every experiment.
//   ?webgl        force the WebGL 2 backend
//   ?nogl         pretend WebGL/WebGPU are unavailable (fallback message)
//   ?freeze       fixed 1/60 s timestep + seeded randomness
//   ?t=<seconds>  render the scene at that time, then hold (GSAP timelines seeked too)
//   ?seed=<n>     seed for lab.random (default 1)
//   ?motion=reduce  force the reduced-motion path
const params = new URLSearchParams(location.search);

const num = (key) => {
  if (!params.has(key)) return null;
  const v = Number(params.get(key));
  return Number.isFinite(v) ? v : null;
};

const t = num('t');

export const flags = {
  webgl: params.has('webgl'),
  nogl: params.has('nogl'),
  freeze: params.has('freeze') || t !== null,
  t,
  seed: num('seed') ?? 1,
  reducedMotion:
    params.get('motion') === 'reduce' ||
    matchMedia('(prefers-reduced-motion: reduce)').matches,
};

// mulberry32: tiny seeded PRNG. Use lab.random() instead of Math.random().
function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let r = Math.imul(a ^ (a >>> 15), 1 | a);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
export const random = flags.freeze ? mulberry32(flags.seed) : Math.random;

let markReady;
const ready = new Promise((r) => (markReady = r));

export const lab = {
  ready,
  backend: 'pending',
  /** Advance n frames (fixed step when frozen) and resolve after they render. */
  frame: async () => {},
  /** Mean frames per second over the last ~60 frames. */
  fps: () => 0,
  flags,
};
window.__lab = lab;

export function setReady(backend) {
  lab.backend = backend;
  document.documentElement.dataset.labBackend = backend;
  document.documentElement.dataset.labReady = '1';
  markReady(backend);
}
