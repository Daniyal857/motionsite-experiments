// Plucked strings by Karplus–Strong: a burst of noise goes round a loop exactly one period long and
// a gentle averaging filter dulls it a little on every lap, which is what a real string does.
// Each note is computed once, the first time it is played (about 2 ms).
const RATE = 44100;
const cache = new Map();

export function stringNote(f) {
  if (cache.has(f)) return cache.get(f);
  const out = new Float32Array(Math.round(RATE * 1.9));
  const soft = Math.min(0.5, 70 / f); // share of the neighbouring sample: more = duller
  const loss = 10 ** (-3 / (f * (f > 900 ? 1.7 : 2.6)));
  const lap = RATE / f - soft; // the filter itself delays by `soft` samples
  const n = Math.floor(lap - 0.2);
  const frac = lap - n;
  const c = (1 - frac) / (1 + frac); // all-pass: the fraction of a sample that keeps it in tune
  let seed = 7;
  let low = 0;
  const burst = Float32Array.from({ length: n }, () => {
    seed = (seed * 16807) % 2147483647;
    low += 0.45 * ((seed / 2147483647) * 2 - 1 - low);
    return low;
  });
  const at = Math.round(n * 0.28); // plucked just over a quarter of the way along
  let x1 = 0;
  let y1 = 0;
  for (let i = 0; i < out.length; i++) {
    if (i < n) out[i] = burst[i] - (i >= at ? burst[i - at] : burst[n - at + i]);
    else {
      const x = loss * ((1 - soft) * out[i - n] + soft * (i > n ? out[i - n - 1] : 0));
      const y = c * x + x1 - c * y1;
      x1 = x;
      y1 = y;
      out[i] = y;
    }
  }
  // A small room around it: four echo loops of unrelated lengths, mixed in quietly.
  const wet = new Float32Array(out.length);
  for (const [ms, g] of [[29.7, 0.8], [37.1, 0.78], [41.1, 0.76], [43.7, 0.75]]) {
    const d = Math.round((ms * RATE) / 1000);
    const loop = new Float32Array(out.length);
    for (let i = 0; i < out.length; i++) {
      loop[i] = out[i] + (i >= d ? g * loop[i - d] : 0);
      if (i >= d) wet[i] += loop[i - d] * 0.045;
    }
  }
  let peak = 0;
  for (let i = 0; i < out.length; i++) {
    out[i] += wet[i];
    peak = Math.max(peak, Math.abs(out[i]));
  }
  const rise = RATE * 0.002;
  for (let i = 0; i < out.length; i++) out[i] *= Math.min(1, i / rise) / peak;
  cache.set(f, out);
  return out;
}

export const voices = {
  hello: (k) => [220, 293.665, 369.994].forEach((f, i) => voices.pluck(k, { f, at: i * 0.09, hard: 0.5 })),
  pluck(k, { f = 440, hard = 0.6, at = 0 }) {
    k.sample({ at, data: stringNote(f), gain: 0.2 + 0.15 * hard, f: Math.max(1800, f * 2) + 5200 * hard, to: Math.max(1400, f * 1.5) });
  },
};
export const guards = { pluck: 0 };

/** D major pentatonic, low to high from left to right. Any order of notes sounds right. */
const SCALE = [0, 2, 4, 7, 9];
export function noteHz(i, count) {
  const k = i + (count <= 13 ? 0 : count <= 21 ? -2 : -2 - (count - 21) / 2);
  return 146.832 * 2 ** ((SCALE[((k % 5) + 5) % 5] + 12 * Math.floor(k / 5)) / 12);
}
