// When to draw fewer pixels, and when to go back. Plain logic, asked twice a second; see pace.js.
const LOW = 0.75;
const STEP = 0.8;

/** Returns next(fps) → the pixel ratio to use from now on. */
export function paceRule(start) {
  let ratio = start;
  let limit = start; // never go above this again
  let slow = 0;
  let good = 0;
  let steps = 0; // steps down since `before`
  let before = 0; // frame rate at the first of them
  let raised = false; // the last change was a step up
  let settled = false;
  return (fps) => {
    if (settled || !(fps > 0)) return ratio;
    slow = fps < 46 ? slow + 1 : 0;
    good = fps > 57 ? good + 1 : 0;
    if (fps >= 46) steps = 0;
    if (slow >= 4) {
      slow = 0;
      // Two steps down and no faster: pixels are not the problem (a phone saving power shows 30 a second).
      if (steps >= 2 && fps < before * 1.12) {
        settled = true;
        return (ratio = limit);
      }
      if (ratio > LOW) {
        if (!steps++) before = fps;
        // It was fine a step lower: stay there.
        if (raised) limit = Math.max(LOW, ratio * STEP);
        raised = false;
        ratio = Math.max(LOW, ratio * STEP);
      }
    } else if (good >= 20 && ratio < limit) {
      // Smooth for ten seconds: try one step sharper.
      good = 0;
      raised = true;
      ratio = Math.min(limit, ratio / STEP);
    }
    return ratio;
  };
}
