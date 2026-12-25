# Light Harp, "blades" version: critique against the reference (PR #18 @ c809c7f)

**How I checked:**
- Ours: local build, `?webgl&freeze&t=0.2 / 0.6 / 1.0 / 5 / 12 / 20`, `__lab.strum()`, at 1440×900 and 390×664. Shots: `light-harp-signoff/blades-*.webp`.
- The reference: one screenshot of raycast.com at 1440×900, kept in my scratch folder only, for comparison. **Not committed**: it's their artwork.

## 1. Is ours as striking at rest? What makes theirs look more expensive?

Ours is **equally loud, but not equally expensive.** Four differences, all fixable:

1. **Negative space.** Their bars form **one contained diagonal band** through the headline, and about half the frame stays near-black, fading to nothing toward the corners. Ours fills **edge to edge** with 8+ overlapping blades, so the eye has nowhere to rest.
2. **Grain discipline.** Their grain lives **only in the dissolving edge**; the bar bodies are clean, flat colour. Ours has speckle across the blade bodies and soft grain on both sides of most blades, which reads busier and cheaper.
3. **One accent, used once.** They have one hue plus a thin contrasting rim on one side. We have cobalt plus an ember haze on nearly every blade edge, so the frame reads purple-pink overall ("synthwave"), not "cobalt with a spark".
4. **A crisp edge to lean on.** Each of their bars has one razor edge and one dissolving edge. On ours both sides are soft, apart from a few seams, so the shapes lack definition.

## 2. Is it different enough not to read as a clone?

**No, not yet.** Wide diagonal bars, a grain-stipple dissolve, a complementary-colour rim, near-black, and centred two-line white copy with a single pill CTA: those *are* the reference's identity. Ours keeps all five and changes mainly the hue (red ↔ blue, which looks like an inverted palette) and the lean direction. At thumbnail size on X, people will read it as "Raycast's hero in blue". That's a reputational risk for the owner, and against our own rule (no recreations of a specific existing look).

The fix is to keep the **polish** (wide luminous blades, film-grain craft) and change **two of the three identity markers** (orientation, edge treatment, palette device). Suggestions 1 and 3 below do exactly that; 2, 4 and 5 add the polish.

## 3. Six suggestions, ranked (exact values)

None of them raises the light behind the text (≤ 0.183 luminance) or adds flashes.

1. **Turn the blades near-vertical, as a harp: the main differentiator.**
   - Blade angles from **−14° to +14° from vertical**, fanned so they converge slightly toward a point **below the viewport** (50 %, 160 %).
   - Read as light through organ pipes or harp strings, it's still dramatic, and no longer their diagonal.
   - The seams stay the strings (playable, as now).
   - **Count:** 6 blades on desktop, 4 on phones, 5 in landscape.
   - **Widths:** 9–13 % of the viewport width on desktop, 18–24 % on phones.
2. **Clean bodies, grain only at one edge.**
   - Each blade has **one sharp edge**: the seam/string, a **1 px highlight `#DDE6FF` at 70 %**. The opposite edge dissolves.
   - The dissolve band is the **outer 18 %** of the blade's width.
   - Grain: **1 CSS px**, density falling 60 % → 0 across that band, **static in blade space** (no shimmer between frames).
   - Blade bodies: **no grain**, a smooth gradient.
3. **Swap the "complementary rim on every bar" device for a gradient along each blade, with one light leak.**
   - Body colour runs along its length: **`#0A1A8C`** (bottom) → **`#2B4DFF`** (middle) → **`#8FABFF`** (top 12 %, well above the headline).
   - **Ember `#FF5A2A` appears once**, as a single radial light leak from the **bottom-left corner**: radius 42 % of the width, 20 % opacity, additive. The blades pass through it and pick up warmth there only.
   - So there's no red rim on every edge: one warm accent, used once.
4. **Negative space and a vignette.**
   - Keep the blade cluster inside the **central 62 %** of the width.
   - Multiply everything by a vignette: smoothstep(1.05, 0.40, r), with r = distance from (50 %, 46 %) divided by the half-diagonal. The corners go to `#05060A`.
   - Blade ends fade over their **last 20 %** of length, top and bottom, into black.
   - Target: **≥ 40 % of desktop pixels** below luminance 0.02 at rest (today it's about 15 %).
5. **CTA polish.**
   - "Play it" pill: background `#F5F6FB`, text `#05060A`, 1 px inner border `rgba(255,255,255,.65)`.
   - Shadow `0 10px 30px rgba(43,77,255,.35)`, so it sits in the light instead of on it.
   - Height 48, padding 0 26, 16 px 600.
   - Add a 13 px mono line under it in `#9AA3B2`, e.g. "or press Space to strum". It's real, useful copy, and our own.
6. **Opening, using the new geometry.**
   - Keep the current beat (thin threads at 0.2 s → blades at 0.6 s → headline at 1.0 s); it works muted.
   - With vertical blades, the threads should **rise from the bottom** (length 0 → 1 over 600 ms, `power3.out`, centre-out, 50 ms stagger). The blades then **widen from their seams** (width 0 → 1 over 500 ms, starting at 300 ms).
   - Strum the glissando at **450 ms** as now.
   - That's 2 motion beats in the first second, with no flashes.

## Phone note

At 390×664 the blades cover the whole screen (`blades-phone`), which is the busiest view. With suggestions 1 and 4 (4 blades, vignette), the phone becomes the calmest view instead.

---

## Final look: cinematic pass (`claude/light-harp` @ 5a8ad96), 2026-12-25

**Context:** the owner chose "Leaning + Cobalt, more cinematic", which settles the angle. This is a premium check only.

**Verdict: it reads premium. Publish after H1 (one change); everything else is a follow-up.**

Shots: `cinematic-open-0.6-1.1-1.7`, `cinematic-rest-5-14-31-strum`, `cinematic-phone`.

**What lifted it:**
- The **fade up from black** with the threads appearing first.
- The **key light falloff**: blades glow brightest near the top and sink into darkness lower down.
- **Shallow focus**: soft blades behind, crisp seams.
- **Far more negative space**: the corners and lower right are near-black now.
- The **transparent bar**, which lets the scene breathe up to the top edge.
- Grain is now fine and even, and no longer looks like speckle on the bodies.
- At t = 5, 14 and 31 the frame looks like a lit studio shot, not a shader demo.
- The strum (+12 frames) adds light without flashing.
- The phone holds up: the headline reads cleanly over the darker band.

**Hold for (max 3, only 1 needed):**
- **H1. Confine the ember.** Red/ember dissolve still runs along the lower half of **most** blades across about 70 % of the width (`cinematic-rest-…`). It should live **only low-left**, as agreed:
  - multiply ember by `1 − smoothstep(0.28, 0.58, d)`, where d = distance from the bottom-left corner (0 %, 100 %) divided by the viewport diagonal;
  - keep its peak opacity as is.
  - This is the single biggest "premium" gain (one accent, used once). It's also what separates the frame most from the reference's red-rimmed bars.

**Follow-ups (not blocking):**
- **F1. Headline focus-pull:** at t ≈ 1.1 s the headline is still blurred and translucent, and on phones it sits over a bright blade at low contrast for a few frames (`cinematic-open`, middle; `cinematic-phone`, first). It's cinematic, but in a paused X frame it can look like a glitch. Consider racking focus on the background only, and fading the text in sharp (opacity 0 → 1 over 600 ms from 0.9 s).
- **F2. Key-light hotspots near the bar:** the brightest blade tops sit right under the transparent bar (desktop around x 500–560, y 40–90). Lower the key-light centre by **6 % of the viewport height**, so the hottest point lands at about y 120 px and the bar stays calm.
- **F3. CTA:** add the soft blue shadow from suggestion 5 above (`0 10px 30px rgba(43,77,255,.35)`), so the white pill sits *in* the light.
