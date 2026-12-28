// Keeps an experiment smooth: when frames take too long for two seconds, it draws fewer pixels,
// one step at a time, and goes back up when there is room. Call the returned function every frame.
// Does nothing under ?freeze / ?t=.
import { flags, lab } from './hooks.js';
import { paceRule } from './pace-rule.js';

export function createPace(renderer, onChange) {
  let ratio = renderer.getPixelRatio();
  const next = paceRule(ratio);
  let checked = 0;
  return () => {
    const now = performance.now();
    if (flags.freeze || document.hidden || now - checked < 500) return;
    checked = now;
    const want = next(lab.fps());
    if (want === ratio) return;
    ratio = want;
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight);
    onChange?.(ratio);
  };
}
