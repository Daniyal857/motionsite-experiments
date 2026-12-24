# Play features: look and UX sign-off

## Tikk draw-a-ticket: PR #9 (`claude/tikk-draw` @ 9901ef1), 2026-12-24

**Verdict: SIGNED OFF.** All 8 checks from [play-features.md](play-features.md) §1.9 pass, or pass with a note. Your three deviations are improvements. Two small nits (T-a, T-b), no re-review.

**How I checked:**
- Local build, Chromium with SwiftShader, at 1440×900, 390×664 (iPhone 13 inner viewport) and 844×390 landscape.
- Real pointer strokes (a circle plus an X) drawn on the pad, then Print.
- `__lab.drawTicket()` with one ink, one rust and one peach band.
- A keyboard-only run under `?motion=reduce`.
- `__lab.errors` was empty everywhere.

Shots: `tikk-*.webp` in [play-features-signoff/](play-features-signoff/).

| # | Check | Result |
|---|---|---|
| 1 | 390×664: pad ≥ 280 px, targets ≥ 44, eyes visible, bar intact | **PASS**: pad 300×300; crayons, undo and clear 44×44; Print 56×56; the machine scales down above the sheet with its eyes visible; the title ellipsizes (S1 fixed). |
| 2 | 844×390: pad ≥ 240, tool column visible, eyes visible | **PASS**: pad 270×270; tools in a 2-column grid beside it, all visible; the machine on the left. |
| 3 | Fidelity and crayon tones | **PASS**: the circle plus X is clearly readable on the ticket. Ink lands on tone 0 `#0B0D10`, rust on tone 2 `#C8502E` (dithered with its neighbours), peach on tone 3 `#FF8A5B` solid. None get flattened to paper tones (`tikk-crayon-tones`). |
| 4 | Keyboard path | **PASS**: Tab → Draw → Enter → arrows plus Space and S (dot, ring, star) → Enter prints. Focus returns to Draw; the live region reads "Ticket printed. Tikk says: LESS IS MORE." |
| 5 | Reduced motion | **PASS, note T-b**: fades; no rattle or hop. |
| 6 | No reading (demo doodle plus wiggle) | **PASS** by code review; not re-timed at 25 s here. |
| 7 | Holiday off | **PASS**: the feature doesn't depend on the holiday layer. |
| 8 | No errors, print disabled while busy | **PASS**. |

**Your deviations:**

| Change | Verdict |
|---|---|
| Close-up on the hanging drawing, held 2.4 s | **Accepted, and better than my spec.** The drawing reads big; the dither on your own doodle is the payoff moment. |
| Comment above the drawing (the strip curls near the slot) | **Accepted.** It reads first, like a receipt header, and the picture hangs clear below. |
| Thicker pen | **Accepted.** Strokes survive the 3 px dither cleanly. |
| Not built: the nod per stroke, the 28 px chip thumbnail | **Fine to skip.** The eyes already follow the pen, which carries the "watching" beat. The thumbnail is redundant now that the close-up exists. |

**Nits (no re-review):**
- **T-a. Clear icon:** it reads as a clock or reset arrow. Use the crumpled-paper or "wipe" icon from the spec, so non-readers don't think it's undo-twice.
- **T-b. Reduced motion close-up:** make sure the close-up is a **cut** (jump to the close framing, hold 2.4 s, cut back), not a dolly. From stills I can't tell which it is.

## Pause-button overlap (answer to the Lead)

**"right: 76px" means:** on phones (< 640 px), Gus's caption and Dibble's tag must keep **76 px clear on the right**. Their right edge should be at most viewport width − 76 px (16 px margin + 44 px pause + 16 px gap), so the pause button has its own column bottom-right.

If a centred element can't shrink that far, lift the pause instead: `bottom: (element top) + 8px`.
