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
  breath: (k) => {
    k.noise({ f: 520, to: 1150, q: 0.7, dur: 1.15, gain: 0.34, attack: 0.35 });
    k.noise({ f: 2400, to: 1700, q: 0.6, dur: 0.95, gain: 0.1, attack: 0.3 });
  },
  drip: (k, { at = 0 }) => {
    const f = some(620, 900);
    k.tone({ at, f, to: f * 1.9, dur: 0.09, gain: 0.24, attack: 0.003 });
    k.tone({ at: at + 0.02, f: f * 2.4, dur: 0.05, gain: 0.07, attack: 0.002 });
  },
};
export const guards = { crack: 0.075, freeze: 0.35, breath: 0.6, drip: 0.18 };
