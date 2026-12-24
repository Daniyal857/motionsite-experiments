// Deterministic test hooks shared by every experiment.
//   ?webgl        force the WebGL 2 backend
//   ?webgpu       require WebGPU: fail (data-lab-ready="error") instead of falling back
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

// sessionStorage can throw (SecurityError) when storage is blocked: never let that kill the page.
function fullMotionOptIn() {
  try {
    return sessionStorage.getItem(FULL_MOTION_KEY) === '1';
  } catch {
    return false;
  }
}

/** Last day of the 2026 holiday layer (inclusive, local time). */
export const HOLIDAY_LAST_DAY = new Date(2027, 0, 2);
export function isHolidaySeason(now) {
  const end = new Date(HOLIDAY_LAST_DAY);
  end.setDate(end.getDate() + 1);
  return now < end;
}

/** sessionStorage key: the visitor opted into full motion on this page. */
export const FULL_MOTION_KEY = `lab:full-motion:${location.pathname}`;

export const flags = {
  webgl: params.has('webgl'),
  webgpu: params.has('webgpu'),
  nogl: params.has('nogl'),
  freeze: params.has('freeze') || t !== null,
  t,
  seed: num('seed') ?? 1,
  reducedMotion:
    params.get('motion') === 'reduce' ||
    (matchMedia('(prefers-reduced-motion: reduce)').matches && !fullMotionOptIn()),
  // Seasonal layer (hats, bunting, greetings): on through HOLIDAY_LAST_DAY in the visitor's local time.
  // ?holiday=1 / ?holiday=0 force it either way (tests and previews).
  holiday: params.has('holiday') ? params.get('holiday') !== '0' : isHolidaySeason(new Date()),
};
// Elements marked .holiday-only are hidden by lab.css when this class is absent.
document.documentElement.classList.toggle('lab-holiday', flags.holiday);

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

/**
 * An independent random stream (seeded under ?freeze). Experiments that can seek backwards
 * create one per subsystem and recreate it on reset, so replaying from t = 0 matches a fresh load.
 */
export const makeRandom = (salt = 0) => (flags.freeze ? mulberry32(flags.seed * 7919 + salt) : Math.random);

let markReady;
const ready = new Promise((resolve, reject) => (markReady = { resolve, reject }));
ready.catch(() => {}); // rejection is for test harnesses; never an unhandled rejection

export const lab = {
  /** Bumped whenever this contract changes (harness checks it). */
  contract: 1,
  /** Resolves with the backend once drawn (or 'none' for the fallback); rejects on init error. */
  ready,
  backend: 'pending', // 'webgpu' | 'webgl2' | 'none'
  backendReason: '',
  reducedMotion: flags.reducedMotion,
  /** Set by the pause button (P): the clock stops advancing and nothing is rendered. */
  paused: false,
  flags,
  /** Errors seen: shader/validation errors, uncaught exceptions, rejections. */
  errors: [],
  /** Advance n frames (fixed step when frozen); resolves after they are presented. */
  frame: async () => {},
  /** Jump to time t (seconds) without reloading; resolves after the frame is presented. */
  seek: async () => {},
  /** Mean frames per second over the last ~60 frames (information only headless). */
  fps: () => 0,
  /** Renderer work counters: draw calls, triangles, geometries, textures… */
  stats: () => ({}),
};
window.__lab = lab;

addEventListener('error', (e) => lab.errors.push(`error: ${e.message}`));
addEventListener('unhandledrejection', (e) => lab.errors.push(`unhandledrejection: ${e.reason?.message ?? e.reason}`));
// three.js reports shader compile errors through console.error: mirror them.
const consoleError = console.error.bind(console);
console.error = (...args) => {
  lab.errors.push(args.map(String).join(' ').slice(0, 2000));
  consoleError(...args);
};

const root = document.documentElement;

/** First frame drawn (backend 'webgpu' | 'webgl2'), or fallback shown (backend 'none'). */
export function setReady(backend, reason = lab.backendReason) {
  lab.backend = backend;
  lab.backendReason = reason;
  root.dataset.labBackend = backend;
  root.dataset.labReady = backend === 'none' ? 'fallback' : '1';
  markReady.resolve(backend);
}

/** Initialisation failed. */
export function setError(message) {
  lab.errors.push(message);
  lab.backendReason = message;
  root.dataset.labReady = 'error';
  markReady.reject(new Error(message));
}
