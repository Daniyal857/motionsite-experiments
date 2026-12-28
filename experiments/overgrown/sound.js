// Every flower that opens plays a small round note; leaves rustle under the hand.
const SCALE = [0, 2, 4, 7, 9];
export const noteOf = (u) => {
  const k = Math.round(u * 12);
  return 293.665 * 2 ** ((SCALE[k % 5] + 12 * Math.floor(k / 5)) / 12);
};
export const voices = {
  hello: (k) => [0.1, 0.35, 0.6].forEach((u, i) => voices.bloom(k, { f: noteOf(u), at: i * 0.11 })),
  bloom(k, { f = 440, at = 0 }) {
    k.tone({ at, f, dur: 0.75, gain: 0.26, attack: 0.012 });
    k.tone({ at, f: f * 2, dur: 0.3, gain: 0.07, attack: 0.006 });
    k.tone({ at, f: f * 0.6, to: f, dur: 0.07, gain: 0.1, attack: 0.004 });
  },
  rustle: (k) => {
    k.noise({ f: 2600, to: 3600, q: 0.8, dur: 0.16, gain: 0.07, attack: 0.05 });
    k.noise({ at: 0.06, f: 4200, q: 0.9, dur: 0.1, gain: 0.04, attack: 0.03 });
  },
};
export const guards = { bloom: 0.07, rustle: 0.14 };
