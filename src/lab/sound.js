// Shared sound kit (docs/design/sound.md). Everything is synthesised with Web Audio: no files.
//
// - Off until the visitor presses Sound; the choice lasts for the visit (sessionStorage).
// - Output only: the simulation never reads anything from here, so determinism is unaffected.
//   That's also why Math.random() is fine for the small pitch and level variations.
// - Never runs under ?freeze / ?t=, and no-WebGL pages never create it.
// - The AudioContext is only created inside a user gesture (browsers require it).
//
// Each game passes `voices`: { name: (k, opts) => { k.tone({...}); k.noise({...}); } }.
// Times are in seconds from the start of the sound. Gains are relative: 1 = the loudest one-shot.
import { flags, lab } from './hooks.js';

const KEY = 'lab.sound';
const MASTER = 0.6;
const UNIT = 0.52; // gain 1 peaks near −10 dBFS after the master gain
const MAX_VOICES = 6;

const read = () => {
  try {
    return sessionStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
};
const chosen = () => {
  try {
    return sessionStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
};
const write = (on) => {
  try {
    sessionStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* storage blocked: the choice lasts for this page only */
  }
};

let noiseCache = null;
function noiseBuffer(ctx) {
  if (noiseCache?.sampleRate === ctx.sampleRate) return noiseCache;
  noiseCache = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseCache.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseCache;
}

const buffers = new WeakMap(); // sample data → AudioBuffer, so repeated notes share one copy

// The building blocks. All ramp from and to silence, so they can't click.
function builder(ctx, out, t0, pitch) {
  const k = { end: 0, sources: [] };
  const env = (at, dur, gain, attack) => {
    const g = ctx.createGain();
    const s = t0 + at;
    g.gain.setValueAtTime(0, s);
    g.gain.linearRampToValueAtTime(gain * UNIT, s + Math.min(attack, dur * 0.9));
    g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
    g.gain.linearRampToValueAtTime(0, s + dur + 0.005);
    g.connect(out);
    k.end = Math.max(k.end, at + dur + 0.01);
    return g;
  };
  const glide = (param, f, to, s, dur) => {
    param.setValueAtTime(f * pitch, s);
    if (to) param.exponentialRampToValueAtTime(to * pitch, s + dur);
  };
  k.tone = ({ at = 0, f, to, dur, gain = 1, type = 'sine', attack = 0.004, vib = 0, depth = 0 }) => {
    // Phone speakers fade out below ~300 Hz: give low tones a short overtone so they still read.
    if (Math.min(f, to ?? f) < 250 && gain >= 0.3) k.tone({ at, f: f * 3, to: to && to * 3, dur: dur * 0.6, gain: gain * 0.22, attack });
    const s = t0 + at;
    const o = ctx.createOscillator();
    o.type = type;
    glide(o.frequency, f, to, s, dur);
    if (vib) {
      const l = ctx.createOscillator();
      const lg = ctx.createGain();
      l.frequency.value = vib;
      lg.gain.setValueAtTime(depth, s);
      lg.gain.linearRampToValueAtTime(0, s + dur);
      l.connect(lg).connect(o.frequency);
      l.start(s);
      l.stop(s + dur + 0.02);
    }
    o.connect(env(at, dur, gain, attack));
    o.start(s);
    o.stop(s + dur + 0.02);
  };
  k.noise = ({ at = 0, f, to, q = 1, dur, gain = 1, filter = 'bandpass', attack = 0.003 }) => {
    const s = t0 + at;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx);
    src.loop = true;
    const b = ctx.createBiquadFilter();
    b.type = filter;
    b.Q.value = q;
    glide(b.frequency, f, to, s, dur);
    // Narrow bands pass little energy: make up for it so `gain` means the same as for tones.
    src.connect(b).connect(env(at, dur, gain * (filter === 'bandpass' ? 1.4 * Math.sqrt(q) + 0.6 : 1), attack));
    src.start(s, Math.random() * 1.5);
    src.stop(s + dur + 0.02);
  };
  // A ready-made mono sample (Float32Array at `rate`), optionally through a falling low-pass.
  k.sample = ({ at = 0, data, rate = 44100, gain = 1, f = 0, to }) => {
    const s = t0 + at;
    const dur = data.length / rate;
    const src = ctx.createBufferSource();
    if (!buffers.has(data)) {
      const buf = ctx.createBuffer(1, data.length, rate);
      buf.getChannelData(0).set(data);
      buffers.set(data, buf);
    }
    src.buffer = buffers.get(data);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain * UNIT, s);
    g.gain.setValueAtTime(gain * UNIT, s + dur - 0.06);
    g.gain.linearRampToValueAtTime(0, s + dur);
    g.connect(out);
    if (f) {
      const b = ctx.createBiquadFilter();
      b.type = 'lowpass';
      b.Q.value = 0.3;
      glide(b.frequency, f, to, s, dur);
      src.connect(b).connect(g);
    } else src.connect(g);
    src.start(s);
    k.sources.push(src);
    k.end = Math.max(k.end, at + dur + 0.01);
  };
  return k;
}

export function createSound({ voices, accent, guards = {}, maxVoices = MAX_VOICES }) {
  let ctx = null;
  let master = null;
  let live = []; // one-shots now playing: { bus, until, long }
  const loops = {};
  const lastAt = {};
  let lastT = -1;
  let unlockedAt = -1e9;
  let playing = 0; // time (ms) the activity meter should run until

  const S = { enabled: false, count: 0 };
  const silent = flags.freeze;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'lab-sound';
  btn.setAttribute('aria-label', 'Sound');
  btn.setAttribute('aria-pressed', 'false');
  btn.title = 'Sound';
  btn.style.setProperty('--sound-accent', accent);
  btn.innerHTML = `<span class="lab-sound-pill"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5v5h3l4 3.5v-12l-4 3.5z" fill="currentColor"/><path class="on" d="M13 7.5a3.5 3.5 0 0 1 0 5M15.3 5.2a6.8 6.8 0 0 1 0 9.6"/><path class="off" d="M3 2.5l14 15"/></svg><span class="lab-sound-label">Sound</span><span class="lab-sound-meter" aria-hidden="true"><i></i><i></i><i></i></span></span>`;

  const meter = (seconds) => {
    playing = Math.max(playing, performance.now() + seconds * 1000);
    btn.classList.add('playing');
    setTimeout(() => performance.now() >= playing - 5 && btn.classList.remove('playing'), seconds * 1000 + 20);
  };

  const level = () => {
    if (!ctx) return;
    const ducked = document.documentElement.classList.contains('lab-open') ? 0.5 : 1;
    master.gain.setTargetAtTime(S.enabled ? MASTER * ducked : 0, ctx.currentTime, 0.04);
  };

  // Call from user gestures only. Also recovers from iOS "interrupted" (a call, Siri, app switch).
  const unlock = () => {
    if (!S.enabled || document.hidden || navigator.userActivation?.isActive === false) return;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        // Mix with the visitor's own music, and respect the iPhone silent switch.
        if (navigator.audioSession) navigator.audioSession.type = 'ambient';
      } catch {
        /* not supported */
      }
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.15;
      master.connect(comp).connect(ctx.destination);
      level();
    }
    if (ctx.state !== 'running') {
      unlockedAt = performance.now();
      ctx.resume().catch(() => {});
    }
  };

  // Just after a gesture the context may still be resuming: sounds scheduled then play once it runs.
  const usable = () => S.enabled && !silent && ctx && !document.hidden && (ctx.state === 'running' || performance.now() - unlockedAt < 500);

  /**
   * Play a voice. opts: t (sim time; events older than the last one are dropped, so replays
   * after a seek stay silent), x (−1…1 pan), gain, tuned (no random pitch: for melodies), plus anything the voice itself reads.
   * Returns { stop } or null.
   */
  S.play = (name, opts = {}) => {
    if (!usable()) return null;
    const { t, x = 0, gain = 1, tuned = false } = opts;
    if (t !== undefined) {
      if (t < lastT) return null;
      lastT = t;
    }
    const now = ctx.currentTime;
    if (now - (lastAt[name] ?? -1) < (guards[name] ?? 0.06)) return null;
    lastAt[name] = now;

    live = live.filter((v) => v.until > now);
    const shorts = live.filter((v) => !v.long);
    if (shorts.length >= maxVoices) shorts[0].stop();

    const bus = ctx.createGain();
    bus.gain.value = gain * (0.85 + Math.random() * 0.3); // ±1.5 dB
    const pan = ctx.createStereoPanner?.();
    if (pan) {
      pan.pan.value = Math.max(-0.5, Math.min(0.5, x * 0.5));
      bus.connect(pan).connect(master);
    } else bus.connect(master);
    const k = builder(ctx, bus, now + 0.005, tuned ? 1 : 0.97 + Math.random() * 0.06);
    voices[name](k, opts);
    const v = {
      until: now + k.end,
      long: k.end > 2,
      stop() {
        bus.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
        for (const s of k.sources) s.stop(ctx.currentTime + 0.15); // faded out: free it now
        live = live.filter((o) => o !== v);
      },
    };
    live.push(v);
    setTimeout(() => (pan ?? bus).disconnect(), k.end * 1000 + 400);
    S.count++;
    meter(k.end);
    return v;
  };

  /** A continuous sound: a band of noise (wind, whoosh), or a soft sine with `tone`. Call every frame; it fades out by itself if the calls stop. */
  S.loop = (name, { gain, f, q = 0.8, tone = false }) => {
    if (!usable()) return;
    let L = loops[name];
    if (!L) {
      if (gain < 0.01) return;
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(master);
      let b; // whatever carries the frequency
      if (tone) {
        b = ctx.createOscillator();
        b.connect(g);
        b.start();
      } else {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer(ctx);
        src.loop = true;
        b = ctx.createBiquadFilter();
        b.type = 'bandpass';
        b.Q.value = q;
        src.connect(b).connect(g);
        src.start();
      }
      b.frequency.value = f;
      L = loops[name] = { b, g };
    }
    const now = ctx.currentTime;
    L.b.frequency.setTargetAtTime(f, now, 0.08);
    L.g.gain.cancelScheduledValues(now);
    L.g.gain.setTargetAtTime(gain * UNIT, now, 0.12);
    L.g.gain.setTargetAtTime(0, now + 0.3, 0.1);
    if (gain > 0.03 && !tone) meter(0.15);
  };

  /** Test hook: render a voice offline and report its peak and length. */
  S.measure = async (name, opts = {}) => {
    const rate = 44100;
    const off = new OfflineAudioContext(1, rate * 10, rate);
    const out = off.createGain();
    out.gain.value = MASTER;
    out.connect(off.destination);
    const k = builder(off, out, 0.005, 1);
    voices[name](k, opts);
    const d = (await off.startRendering()).getChannelData(0);
    let peak = 0;
    for (const v of d) peak = Math.max(peak, Math.abs(v));
    return { peak, end: k.end, tail: Math.abs(d[Math.min(d.length - 1, Math.ceil((k.end + 0.03) * rate))]) };
  };
  S.voices = Object.keys(voices);
  S.state = () => ctx?.state ?? 'none';

  const set = (on, hello) => {
    S.enabled = on;
    btn.setAttribute('aria-pressed', String(on));
    if (on) {
      unlock();
      level();
      if (hello && ctx) ctx.resume().then(() => S.play('hello'), () => {});
    } else if (ctx) {
      level();
      setTimeout(() => !S.enabled && ctx.suspend(), 250);
    }
  };
  /** For a "play" button on the page: turns sound on, unless the visitor has already chosen. True if it did. */
  S.offer = () => {
    if (silent || S.enabled || chosen()) return false;
    set(true, false);
    write(true);
    return true;
  };
  btn.addEventListener('click', () => {
    set(!S.enabled, true);
    write(S.enabled);
  });

  if (!silent) {
    document.querySelector('.lab-bar .lab-btn')?.before(btn);
    set(read(), false);
    for (const type of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(type, unlock, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend();
      else if (S.enabled) ctx.resume().catch(() => {});
    });
    new MutationObserver(level).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }
  lab.sound = S;
  return S;
}
