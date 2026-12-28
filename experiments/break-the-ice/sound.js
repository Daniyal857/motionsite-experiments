// Ice, breath and water. Quiet, close sounds: they should feel like they come from the glass.
const some = (a, b) => a + Math.random() * (b - a);
export const voices = {
  hello: (k) => {
    voices.crack(k, {});
    voices.drip(k, { at: 0.22 });
  },
  // A crystal letting go: two or three tiny glassy ticks.
  crack(k, { hard = 0.5 }) {
    for (let i = 0, at = 0; i < 3; i++, at += some(0.018, 0.06)) {
      const f = some(2300, 5200);
      k.tone({ at, f, to: f * 0.97, dur: some(0.05, 0.12), gain: (0.11 + 0.1 * hard) * (1 - i * 0.25), attack: 0.001 });
      k.noise({ at, f: f * 1.2, q: 3, dur: 0.018, gain: 0.07 + 0.06 * hard, attack: 0.001 });
    }
  },
  // Freezing again: softer, higher, further away.
  freeze: (k) => {
    const f = some(3600, 6400);
    k.tone({ f, dur: 0.22, gain: 0.05, attack: 0.002 });
    k.tone({ at: 0.03, f: f * 1.34, dur: 0.16, gain: 0.03, attack: 0.002 });
  },
  // In through the nose, out warm and long.
  breath: (k) => {
    k.noise({ f: 900, to: 1500, q: 0.8, dur: 0.38, gain: 0.1, attack: 0.2 });
    k.noise({ at: 0.42, f: 560, to: 1050, q: 0.7, dur: 1.25, gain: 0.34, attack: 0.3 });
    k.noise({ at: 0.46, f: 2300, to: 1500, q: 0.6, dur: 1.0, gain: 0.1, attack: 0.28 });
  },
  // A fingertip on wet glass.
  squeak: (k) => {
    const f = some(1150, 1700);
    k.tone({ f, to: f * some(1.04, 1.16), dur: 0.09, gain: 0.05, attack: 0.02, vib: 38, depth: 30 });
    k.noise({ f: 2600, q: 1.4, dur: 0.07, gain: 0.03, attack: 0.02 });
  },
  knock: (k) => {
    for (const at of [0, 0.004]) k.tone({ at, f: at ? 262 : 178, to: at ? 236 : 160, dur: 0.16, gain: at ? 0.16 : 0.42, attack: 0.002 });
    k.tone({ f: 2100, to: 2020, dur: 0.05, gain: 0.12, attack: 0.001 });
    k.noise({ f: 1300, q: 0.9, dur: 0.03, gain: 0.16, attack: 0.001 });
  },
  tinkle: (k, { n = 8 }) => {
    for (let i = 0; i < Math.min(6, n); i++) k.tone({ at: 0.12 + i * some(0.07, 0.14), f: some(2600, 5400), dur: some(0.14, 0.3), gain: 0.07, attack: 0.001 });
  },
  // Tyres on a wet road, somewhere below.
  car: (k) => {
    k.noise({ f: 260, to: 620, q: 0.7, dur: 2.4, gain: 0.1, attack: 1.9 });
    k.noise({ at: 2.2, f: 620, to: 230, q: 0.7, dur: 2.6, gain: 0.1, attack: 0.3 });
  },
  drip: (k, { at = 0 }) => {
    const f = some(620, 900);
    k.tone({ at, f, to: f * 1.9, dur: 0.09, gain: 0.24, attack: 0.003 });
    k.tone({ at: at + 0.02, f: f * 2.4, dur: 0.05, gain: 0.07, attack: 0.002 });
  },
};
export const guards = { crack: 0.075, freeze: 0.35, breath: 0.6, drip: 0.18, squeak: 0.11, knock: 0.1, tinkle: 0.2, car: 2 };
