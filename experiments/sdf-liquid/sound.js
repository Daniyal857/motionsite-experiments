// Liquid: glass and water. The blend radius k sets the wetness: low k is glassy, high k is gloopy.
export const voices = {
  hello: (k) => voices.ring(k, { note: 1, level: 2.2 }),
  gloop(k, { wet = 0.5 }) {
    k.tone({ f: 330 - 90 * wet, to: 135, dur: 0.3, gain: 0.5, attack: 0.012 });
    k.noise({ f: 700 - 250 * wet, to: 260, q: 6 - 4 * wet, dur: 0.22, gain: 0.12 + 0.1 * wet, attack: 0.02 });
    k.tone({ at: 0.07, f: 210, to: 420, dur: 0.12, gain: 0.2, attack: 0.02 });
  },
  drop(k) {
    k.tone({ f: 900, to: 1600, dur: 0.08, gain: 0.5 });
  },
  ring(k, { note = 0, level = 1 }) {
    const f = [1319, 1568, 1976][note % 3];
    k.tone({ f, dur: 0.6, gain: 0.18 * level });
    k.tone({ f: f * 1.004, dur: 0.55, gain: 0.1 * level });
    k.tone({ f: f * 2.76, dur: 0.2, gain: 0.04 * level });
  },
  squeeze(k) {
    k.noise({ f: 180, to: 900, q: 2, dur: 0.75, gain: 0.3, attack: 0.5 });
  },
  boing(k) {
    k.tone({ f: 250, to: 215, dur: 0.8, gain: 0.45, attack: 0.012, vib: 6, depth: 60 });
  },
  tick(k, { v = 0 }) {
    k.tone({ f: 1000 + 1300 * v, dur: 0.02, gain: 0.12, attack: 0.002 });
  },
};
export const guards = { gloop: 0.15 };
