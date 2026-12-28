// A frame-rate graph for us, not for visitors. A small "60 fps" chip in the top bar opens it.
// Shown on our own machines and previews only; anywhere else, add ?fps to the address. Never under ?freeze / ?t=.
import { flags, lab } from './hooks.js';

const wanted = new URLSearchParams(location.search).has('fps');
const ours = /^(localhost|127\.0\.0\.1)$|\.vercel\.app$/.test(location.hostname);
const KEEP = 240; // frames in the graph

export function mountMeter() {
  if (flags.freeze || (!wanted && !ours)) return;
  const bar = document.querySelector('.lab-bar');
  if (!bar) return;
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'lab-fps';
  chip.setAttribute('aria-expanded', 'false');
  chip.setAttribute('aria-label', 'Frame rate');
  chip.textContent = '… fps';
  bar.querySelector('.lab-credit')?.after(chip);

  const panel = document.createElement('section');
  panel.className = 'lab-meter';
  panel.setAttribute('aria-label', 'Frame rate details');
  panel.hidden = true;
  panel.innerHTML = '<div class="lab-meter-now"></div><canvas width="480" height="150" aria-hidden="true"></canvas><p class="lab-meter-text"></p><button type="button">Copy these numbers</button>';
  document.body.append(panel);
  const [now, canvas, text, copy] = panel.children;
  const g = canvas.getContext('2d');

  const times = [];
  let last = performance.now();
  let shown = 0;
  const numbers = () => {
    const recent = times.slice(-120);
    const mean = recent.reduce((a, b) => a + b, 0) / (recent.length || 1);
    const slow = [...recent].sort((a, b) => b - a)[Math.floor(recent.length * 0.05)] ?? 0;
    const c = document.querySelector('canvas[data-lab-canvas]');
    return { fps: 1000 / (mean || 1), low: 1000 / (slow || 1), mean, c, ratio: c ? c.width / innerWidth : 0 };
  };
  const line = () => {
    const n = numbers();
    return `${n.fps.toFixed(0)} fps, slowest moments ${n.low.toFixed(0)} fps · ${n.mean.toFixed(1)} ms a frame · ${n.c?.width}×${n.c?.height} px (×${n.ratio.toFixed(2)}, screen ×${devicePixelRatio}) · ${lab.backend === 'webgpu' ? 'WebGPU' : 'WebGL 2'}`;
  };
  const draw = () => {
    const [w, h] = [canvas.width, canvas.height];
    const y = (ms) => h - Math.min(1, ms / 50) * h;
    g.clearRect(0, 0, w, h);
    g.font = '18px system-ui';
    for (const [ms, label] of [[1000 / 60, '60'], [1000 / 30, '30']]) {
      g.fillStyle = 'rgb(255 255 255 / 0.28)';
      g.fillRect(0, y(ms), w, 1);
      g.fillText(label, 4, y(ms) - 5);
    }
    const step = w / KEEP;
    times.forEach((ms, i) => {
      g.fillStyle = ms < 19 ? '#7CF2C8' : ms < 34 ? '#FFC23D' : '#FF6B5E';
      g.fillRect(w - (times.length - i) * step, y(ms), Math.max(1, step - 0.4), h - y(ms));
    });
  };
  const tick = (t) => {
    const ms = t - last;
    last = t;
    if (ms > 0 && ms < 1000) times.push(ms);
    if (times.length > KEEP) times.shift();
    if (t - shown > 400) {
      shown = t;
      const { fps } = numbers();
      chip.textContent = `${fps.toFixed(0)} fps`;
      chip.dataset.pace = fps > 52 ? 'good' : fps > 32 ? 'fair' : 'poor';
      if (!panel.hidden) [now.textContent, text.textContent] = [`${fps.toFixed(0)} fps`, line()];
    }
    if (!panel.hidden) draw();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  chip.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    chip.setAttribute('aria-expanded', String(!panel.hidden));
  });
  copy.addEventListener('click', () => {
    navigator.clipboard?.writeText(`${document.title.split(' ·')[0]}: ${line()}`).then(
      () => (copy.textContent = 'Copied'),
      () => (copy.textContent = 'Could not copy'),
    );
    setTimeout(() => (copy.textContent = 'Copy these numbers'), 1600);
  });
  if (wanted) panel.hidden = false;
}
