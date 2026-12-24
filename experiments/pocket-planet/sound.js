// Dibble: claymation foley. Soft, damp, hand-made sounds, like a stop-motion short.
export const voices = {
  hello(k) {
    voices.click(k);
    k.tone({ at: 0.12, f: 220, to: 330, dur: 0.16, gain: 0.5, type: 'triangle' });
  },
  boing(k) {
    k.tone({ f: 220, to: 330, dur: 0.15, gain: 0.4, type: 'triangle', attack: 0.01 });
  },
  whoop(k) {
    k.tone({ f: 400, to: 150, dur: 0.5, gain: 0.55, type: 'triangle', attack: 0.02, vib: 7, depth: 35 });
  },
  thup(k) {
    k.tone({ f: 150, to: 95, dur: 0.13, gain: 0.75 });
    k.noise({ f: 350, q: 0.8, dur: 0.07, gain: 0.25 });
  },
  dig(k) {
    for (let i = 0; i < 4; i++) k.noise({ at: i * 0.1, f: 900 + (i % 2) * 250, to: 600, q: 1, dur: 0.07, gain: 0.55, attack: 0.012 });
    // A muffled "hmmph".
    k.tone({ at: 0.46, f: 160, to: 112, dur: 0.4, gain: 0.55, type: 'triangle', attack: 0.05, vib: 11, depth: 8 });
    k.tone({ at: 0.46, f: 320, to: 230, dur: 0.3, gain: 0.18, type: 'triangle', attack: 0.05 });
  },
  pop(k) {
    k.tone({ f: 380, to: 760, dur: 0.07, gain: 0.7 });
    for (let i = 0; i < 6; i++) k.noise({ at: 0.36 + i * 0.055, f: 1100, q: 1, dur: 0.045, gain: 0.3 - i * 0.03, attack: 0.012 });
  },
  dibs(k) {
    for (let i = 0; i < 3; i++) k.tone({ at: i * 0.16, f: 310, to: 220, dur: 0.05, gain: 0.4 });
  },
  pats(k) {
    for (let i = 0; i < 2; i++) k.tone({ at: i * 0.14, f: 170, to: 120, dur: 0.08, gain: 0.4 });
  },
  grow(k, { stage = 1 }) {
    const up = 1.26 ** (stage - 1); // four semitones per stage
    k.tone({ f: 300 * up, to: 900 * up, dur: 0.55, gain: 0.22, type: 'triangle', attack: 0.08, vib: 9, depth: 14 });
  },
  stretch(k) {
    k.tone({ f: 260, to: 620, dur: 0.47, gain: 0.25, type: 'triangle', attack: 0.3 });
  },
  pluck(k) {
    k.tone({ f: 1200, to: 700, dur: 0.07, gain: 0.7 });
    k.noise({ f: 2200, q: 1, dur: 0.03, gain: 0.35, attack: 0.001 });
  },
  glint(k, { note = 0 }) {
    k.tone({ f: [1568, 1760, 1976, 2093][note % 4], dur: 0.45, gain: 0.12, attack: 0.12 });
  },
  click(k) {
    k.noise({ f: 900, q: 3, dur: 0.02, gain: 0.45, attack: 0.001 });
    k.tone({ f: 185, to: 150, dur: 0.05, gain: 0.5 });
  },
  pour(k) {
    k.noise({ f: 1500, to: 1100, q: 1.3, dur: 0.4, gain: 0.22, attack: 0.08 });
    for (let i = 0; i < 5; i++) k.tone({ at: 0.04 + i * 0.075, f: 1100 + Math.random() * 900, to: 800, dur: 0.05, gain: 0.2 });
  },
  glup(k) {
    k.tone({ f: 180, to: 120, dur: 0.15, gain: 0.45, attack: 0.02 });
    k.tone({ at: 0.06, f: 300, to: 520, dur: 0.08, gain: 0.25, attack: 0.02 });
  },
  wilt: (k) => k.tone({ f: 400, to: 200, dur: 0.4, gain: 0.25, type: 'triangle', attack: 0.04, vib: 9, depth: 12 }),
  snore(k) {
    k.noise({ f: 190, to: 260, q: 2, dur: 1.1, gain: 0.12, attack: 0.6 });
    k.noise({ at: 1.2, f: 320, to: 180, q: 1.5, dur: 1, gain: 0.08, attack: 0.25 });
  },
};
export const guards = { thup: 0.3, glint: 0.5, boing: 0.9, whoop: 0.4 };
