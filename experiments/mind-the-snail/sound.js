// Gus: paper foley. Things you could do on a desk with paper, water and a fingertip.
export const voices = {
  hello(k) {
    voices.rustle(k);
    k.tone({ at: 0.24, f: 1500, to: 420, dur: 0.12, gain: 0.6 });
  },
  snap(k) {
    k.noise({ f: 3000, q: 1.2, dur: 0.06, gain: 1, attack: 0.001 });
    k.noise({ at: 0.012, f: 2000, q: 1, dur: 0.05, gain: 0.5, attack: 0.001 });
  },
  thup(k) {
    k.tone({ f: 180, to: 110, dur: 0.14, gain: 0.8 });
    k.noise({ f: 400, q: 0.8, dur: 0.05, gain: 0.25 });
  },
  rustle(k) {
    for (let i = 0; i < 4; i++) k.noise({ at: i * 0.055, f: 1000 + i * 260, q: 1.4, dur: 0.08, gain: 0.22 + i * 0.03, attack: 0.03 });
  },
  plink(k) {
    k.tone({ f: 1300 + Math.random() * 500, to: 420, dur: 0.12, gain: 0.6 });
  },
  drip(k) {
    k.tone({ f: 1200 + Math.random() * 1000, to: 600, dur: 0.07, gain: 0.25 });
  },
  split(k) {
    [1600, 2000, 2400].forEach((f, i) => k.tone({ at: i * 0.04, f, to: f * 0.7, dur: 0.07, gain: 0.35 }));
  },
  sip(k) {
    k.noise({ f: 800, to: 1400, q: 3, dur: 0.3, gain: 0.4, attack: 0.2 });
  },
  crunch(k, { kind }) {
    const f = kind === 'lettuce' ? 2400 : 1200;
    for (const at of [0, 0.03]) k.noise({ at, f: at ? f * 1.15 : f, q: 1.1, dur: 0.04, gain: at ? 0.4 : 0.55, attack: 0.002 });
  },
  shuffle(k) {
    k.noise({ f: 700, to: 500, q: 1, dur: 0.08, gain: 0.2, attack: 0.03 });
  },
  rain(k, { seconds = 6 }) {
    // Two overlapping swells of soft patter; single drops add the drips.
    k.noise({ f: 1800, q: 0.5, dur: seconds * 0.75, gain: 0.32, filter: 'lowpass', attack: 0.9 });
    k.noise({ at: seconds * 0.4, f: 1500, q: 0.5, dur: seconds * 0.6 + 1.2, gain: 0.32, filter: 'lowpass', attack: 1.2 });
  },
  breath(k) {
    k.noise({ f: 420, to: 260, q: 1.2, dur: 1.2, gain: 0.1, attack: 0.55 });
  },
  pip(k) {
    k.tone({ f: 3000, to: 3400, dur: 0.035, gain: 0.15 });
  },
  // Stickers and puddle drums.
  flick: (k) => k.noise({ f: 2600, q: 1.2, dur: 0.04, gain: 0.35, attack: 0.002 }),
  stick(k) {
    k.tone({ f: 240, to: 170, dur: 0.09, gain: 0.55 });
    k.noise({ at: 0.03, f: 1500, q: 1.2, dur: 0.09, gain: 0.2, attack: 0.02 });
  },
  peel: (k) => k.noise({ f: 3600, to: 1300, q: 1.1, dur: 0.2, gain: 0.4, attack: 0.03 }),
  proud: (k) => [523, 659, 784].forEach((f, i) => k.tone({ at: i * 0.08, f, dur: 0.3, gain: 0.4 })),
  note(k, { f = 262 }) {
    k.tone({ f: f * 1.25, to: f, dur: 0.05, gain: 0.25 });
    k.tone({ f, dur: 0.4, gain: 0.6, attack: 0.005 });
    k.tone({ f: f * 2, dur: 0.3, gain: 0.12, type: 'triangle', attack: 0.005 });
  },
};
export const guards = { drip: 0.22, plink: 0.08, note: 0.05 };
