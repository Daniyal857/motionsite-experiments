// Ice, breath and water. Quiet, close sounds: they should feel like they come from the glass.
const some = (a, b) => a + Math.random() * (b - a);
export const voices = {
  hello: (k) => {
    k.noise({ f: 560, to: 980, q: 0.7, dur: 0.7, gain: 0.24, attack: 0.22 });
    voices.drip(k, { at: 0.5 });
  },
  // In through the nose, out warm and long.
  breath: (k) => {
    k.noise({ f: 900, to: 1500, q: 0.8, dur: 0.38, gain: 0.1, attack: 0.2 });
    k.noise({ at: 0.42, f: 560, to: 1050, q: 0.7, dur: 1.25, gain: 0.34, attack: 0.3 });
    k.noise({ at: 0.46, f: 2300, to: 1500, q: 0.6, dur: 1.0, gain: 0.1, attack: 0.28 });
  },
  // A fingertip through fog: more skin than glass.
  squeak: (k) => k.noise({ f: some(900, 1300), to: some(1300, 1700), q: 0.6, dur: 0.16, gain: 0.05, attack: 0.06 }),
  knock: (k) => {
    for (const at of [0, 0.004]) k.tone({ at, f: at ? 262 : 178, to: at ? 236 : 160, dur: 0.16, gain: at ? 0.16 : 0.42, attack: 0.002 });
    k.tone({ f: 2100, to: 2020, dur: 0.05, gain: 0.12, attack: 0.001 });
    k.noise({ f: 1300, q: 0.9, dur: 0.03, gain: 0.16, attack: 0.001 });
  },
  // Loose frost sliding down and settling: powder, not glass.
  powder: (k) => {
    k.noise({ at: 0.05, f: 1700, to: 700, q: 0.5, dur: 0.55, gain: 0.12, attack: 0.08 });
    k.noise({ at: 0.32, f: 900, to: 420, q: 0.5, dur: 0.6, gain: 0.09, attack: 0.16 });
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
export const guards = { breath: 0.6, drip: 0.18, squeak: 0.13, knock: 0.1, powder: 0.2, car: 2 };
