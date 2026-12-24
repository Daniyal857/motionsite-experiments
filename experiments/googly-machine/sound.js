// Tikk: a thermal printer with feelings.
const relay = (k, at, gain = 0.1) => k.noise({ at, f: 3000, q: 4, dur: 0.015, gain, attack: 0.001 });
const buzz = (k, at, dur, f, gain) => {
  k.tone({ at, f, dur, gain: gain * 0.35, type: 'square', attack: 0.006 });
  k.noise({ at, f: f * 2.6, q: 1.5, dur, gain: gain * 0.35, attack: 0.006 });
};
export const voices = {
  hello(k) {
    relay(k, 0, 0.4);
    buzz(k, 0.1, 0.09, 800, 0.7);
  },
  clunk(k) {
    k.tone({ f: 95, to: 70, dur: 0.18, gain: 0.8 });
    for (let i = 0; i < 3; i++) k.noise({ at: 0.03 + i * 0.045, f: 1400, q: 2, dur: 0.03, gain: 0.25 - i * 0.06 });
  },
  // One buzz per visual feed jerk, plus a crank tick on each half-turn. `feed` = seconds of feeding.
  print(k, { feed = 0.8 }) {
    k.tone({ f: 170, to: 110, dur: 0.09, gain: 0.7 });
    const step = feed / 8;
    for (let i = 0; i < 8; i++) buzz(k, 0.12 + i * step, step * 0.72, 700 * 1.03 ** i, 0.7);
    for (const p of [0.354, 0.5, 0.646, 1]) k.noise({ at: 0.12 + p * feed, f: 2000, q: 3, dur: 0.02, gain: 0.3, attack: 0.001 });
  },
  rip(k) {
    k.noise({ f: 4200, to: 1100, q: 0.9, dur: 0.18, gain: 0.6, attack: 0.01 });
  },
  flutter(k) {
    for (let i = 0; i < 9; i++) k.noise({ at: 0.2 + i * 0.1, f: 1100 - i * 40, q: 1, dur: 0.08, gain: 0.15 * (1 - i / 12), attack: 0.035 });
  },
  busy(k) {
    k.tone({ f: 300, dur: 0.08, gain: 0.3, type: 'triangle' });
    k.tone({ at: 0.1, f: 220, dur: 0.1, gain: 0.35, type: 'triangle' });
  },
  blink: (k) => relay(k, 0),
  hover: (k) => k.noise({ f: 1700, q: 3, dur: 0.02, gain: 0.15, attack: 0.001 }),
  // Drawing pad.
  tock: (k) => k.tone({ f: 900, to: 700, dur: 0.04, gain: 0.35 }),
  pick: (k) => relay(k, 0, 0.3),
  undo: (k) => k.noise({ f: 1800, to: 3600, q: 1.5, dur: 0.12, gain: 0.25, attack: 0.09 }),
  crumple(k) {
    for (let i = 0; i < 7; i++) k.noise({ at: i * 0.035, f: 1500 + Math.random() * 2500, q: 1, dur: 0.05, gain: 0.2 + Math.random() * 0.2 });
  },
  gulp: (k) => k.tone({ f: 180, to: 95, dur: 0.14, gain: 0.7 }),
};
export const guards = { hover: 0.4, blink: 0.12, busy: 0.2 };
