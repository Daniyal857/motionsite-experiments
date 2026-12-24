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
  // Drum: a boing-gloop whose wobble slows as it fades. Small speakers hear the octaves.
  jelly(k, { f = 131 }) {
    k.tone({ f: f * 2, to: f * 1.92, dur: 0.8, gain: 0.45, attack: 0.006, vib: 6, depth: f * 0.12 });
    k.tone({ f, dur: 0.9, gain: 0.5, attack: 0.006 });
    k.noise({ f: f * 5, to: f * 2.5, q: 3, dur: 0.12, gain: 0.12 });
  },
  pour(k, { long = 1.2 }) {
    k.noise({ f: 400, to: 1400, q: 1.5, dur: 0.2, gain: 0.18, attack: 0.15 });
    k.tone({ f: 140, to: 260, dur: long, gain: 0.35, attack: 0.15, vib: 5, depth: 10 });
    k.noise({ f: 300, to: 900, q: 4, dur: long, gain: 0.14, attack: 0.4 });
  },
  set(k, { f = 880 }) {
    k.tone({ f, dur: 0.6, gain: 0.25 });
    k.tone({ f: f * 2.01, dur: 0.35, gain: 0.08 });
  },
  melt: (k) => (k.tone({ f: 260, to: 140, dur: 0.9, gain: 0.32, attack: 0.05, vib: 5, depth: 12 }), k.noise({ f: 700, to: 250, q: 3, dur: 0.8, gain: 0.12, attack: 0.1 })),
};
export const guards = { gloop: 0.15, jelly: 0.05 };
