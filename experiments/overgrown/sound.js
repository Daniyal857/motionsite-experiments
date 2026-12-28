// Every flower that opens plays a small round note; a hand through the leaves is only air.
const SCALE = [0, 2, 4, 7, 9];
export const noteOf = (u) => {
  const k = Math.round(u * 12);
  return 293.665 * 2 ** ((SCALE[k % 5] + 12 * Math.floor(k / 5)) / 12);
};
export const voices = {
  hello: (k) => [0.1, 0.35, 0.6].forEach((u, i) => voices.bloom(k, { f: noteOf(u), at: i * 0.11 })),
  // Felt on strings, in the next room.
  bloom(k, { f = 440, at = 0 }) {
    k.tone({ at, f, dur: 1.1, gain: 0.055, attack: 0.06 });
    k.tone({ at, f: f / 2, dur: 1.3, gain: 0.03, attack: 0.09 });
  },
  // A cloud, far off; then the sun again, on a warm open chord.
  thunder: (k) => {
    k.noise({ f: 95, to: 60, q: 0.5, dur: 1.5, gain: 0.3, attack: 0.35, filter: 'lowpass' });
    k.noise({ f: 1800, to: 2600, q: 0.4, dur: 0.9, gain: 0.05, attack: 0.5 });
  },
  sun: (k) => {
    for (const [i, f] of [220, 329.63, 554.37, 659.26].entries()) k.tone({ at: i * 0.05, f, dur: 1.85, gain: [0.06, 0.045, 0.03, 0.018][i], attack: 0.4 });
  },
};
export const guards = { bloom: 0.34, thunder: 1, sun: 0.6 };
