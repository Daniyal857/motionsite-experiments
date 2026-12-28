// Keeps an experiment smooth: when frames take too long for two seconds, it draws fewer pixels,
// one step at a time. Call the returned function every frame. Does nothing under ?freeze / ?t=.
import { flags, lab } from './hooks.js';

export function createPace(renderer, onChange) {
  let ratio = renderer.getPixelRatio();
  let slow = 0;
  let checked = 0;
  return () => {
    const now = performance.now();
    if (flags.freeze || document.hidden || now - checked < 500) return;
    checked = now;
    const fps = lab.fps();
    slow = fps > 0 && fps < 46 ? slow + 1 : 0;
    if (slow < 4 || ratio <= 0.75) return;
    slow = 0;
    ratio = Math.max(0.75, ratio * 0.8);
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight);
    onChange?.(ratio);
  };
}
