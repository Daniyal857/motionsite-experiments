// Tiny optional sound kit (off by default; never plays under ?freeze).
// Sounds are output only: the simulation never depends on them. Events carry their
// sim time so a seek/replay doesn't re-trigger a burst of old sounds.
export function createSound(allowed) {
  let ctx = null;
  const S = {
    enabled: false,
    lastT: -1,
    ensure() {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    },
    ok(t) {
      if (!S.enabled || !allowed()) return false;
      if (t !== undefined) {
        if (t < S.lastT) return false; // replaying after a seek
        S.lastT = t;
      }
      return true;
    },
    // A soft water "plink": a short sine with a quick downward pitch drop.
    plink(t) {
      if (!S.ok(t)) return;
      const c = S.ensure();
      const o = c.createOscillator();
      const g = c.createGain();
      o.frequency.setValueAtTime(1300 + Math.random() * 500, c.currentTime);
      o.frequency.exponentialRampToValueAtTime(420, c.currentTime + 0.09);
      g.gain.setValueAtTime(0.05, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.12);
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + 0.13);
    },
    // A papery crunch: a short burst of band-passed noise.
    crunch(t) {
      if (!S.ok(t)) return;
      const c = S.ensure();
      const src = c.createBufferSource();
      const buf = c.createBuffer(1, c.sampleRate * 0.08, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      src.buffer = buf;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 2400;
      const g = c.createGain();
      g.gain.value = 0.12;
      src.connect(f).connect(g).connect(c.destination);
      src.start();
    },
    // Rain patter: low-passed noise that swells and fades over the shower.
    rain(seconds) {
      if (!S.ok()) return;
      const c = S.ensure();
      const len = Math.ceil(c.sampleRate * (seconds + 1.5));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 1800;
      const g = c.createGain();
      const now = c.currentTime;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.06, now + 0.8);
      g.gain.setValueAtTime(0.06, now + seconds);
      g.gain.exponentialRampToValueAtTime(0.0001, now + seconds + 1.2);
      src.connect(f).connect(g).connect(c.destination);
      src.start();
    },
  };
  return S;
}
