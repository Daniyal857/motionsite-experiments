// A cursor that belongs to its experiment. Mouse only: never on touch, never over links, buttons,
// text fields or the top bar (those keep the system cursor), hidden while the Theory panel is open.
// The point itself never lags; only the decoration around it may.
//
//   createCursor({ area, html, className, update })
//   update(el, s) runs every frame; s = { x, y, vx, vy, speed (px/s), still (s), down, squash, t }
import { flags } from './hooks.js';

export function createCursor({ area, html, className, update }) {
  if (flags.freeze || !matchMedia('(hover: hover) and (pointer: fine)').matches) return null;
  const el = document.createElement('div');
  el.className = `lab-cursor ${className}`;
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = html;
  document.body.append(el);
  const s = { x: 0, y: 0, vx: 0, vy: 0, speed: 0, still: 0, down: false, squash: 0, t: 0 };
  let seen = false;
  let px = 0;
  let py = 0;
  let last = 0;
  let running = false;

  const show = (on) => {
    if (on === seen) return;
    seen = on;
    el.classList.toggle('on', on);
    area.classList.toggle('lab-own-cursor', on);
    if (on && !running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(tick);
    }
  };
  const place = () => (el.style.transform = `translate3d(${s.x}px, ${s.y}px, 0)`);
  const tick = (now) => {
    if (!seen) return (running = false);
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    s.t += dt;
    const k = 1 - Math.exp(-14 * dt);
    s.vx += ((s.x - px) / dt - s.vx) * k;
    s.vy += ((s.y - py) / dt - s.vy) * k;
    s.speed = Math.hypot(s.vx, s.vy);
    s.still = s.speed < 14 ? s.still + dt : 0;
    s.squash += ((s.down ? 1 : 0) - s.squash) * (1 - Math.exp(-22 * dt));
    [px, py] = [s.x, s.y];
    update?.(el, s, dt);
    requestAnimationFrame(tick);
  };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return show(false);
    const over = e.target === area || area.contains(e.target);
    [s.x, s.y] = [e.clientX, e.clientY];
    if (!seen) [px, py] = [s.x, s.y];
    place();
    show(over && !document.documentElement.classList.contains('lab-open'));
  }, { passive: true });
  addEventListener('pointerdown', (e) => e.pointerType === 'mouse' && (s.down = true));
  addEventListener('pointerup', () => (s.down = false));
  document.documentElement.addEventListener('pointerleave', () => show(false));
  new MutationObserver(() => document.documentElement.classList.contains('lab-open') && show(false)).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return el;
}
