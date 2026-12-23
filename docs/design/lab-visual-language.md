# Lab visual language

The shared look for the gallery and every experiment page. Dark-first, quiet chrome, so the experiment is the brightest thing on screen. All numbers below are targets; deviate only with a note in the experiment's concept doc.

## 1. Palette (dark-first)

Contrast ratios measured against `--bg` / `--surface` (WCAG 2.1 formula).

| Token | Hex | Use | Contrast on bg / surface |
|---|---|---|---|
| `--bg` | `#0B0D10` | page background, canvas clear colour | — |
| `--surface` | `#14171C` | cards, drawer, chrome bar | — |
| `--surface-2` | `#1C2027` | card hover, code blocks, inputs | — |
| `--border` | `#2A2F38` | 1 px hairlines (decorative only) | 1.4 |
| `--border-strong` | `#3A414C` | card hover outline, dividers | 1.9 |
| `--text` | `#E8EAED` | body and headings | 16.1 / 14.9 (AAA) |
| `--text-muted` | `#9AA3AE` | meta, tags, one-line hooks | 7.6 / 7.0 (AAA) |
| `--text-faint` | `#6B7480` | **non-text only**: icons beside a label, disabled glyphs | 4.1 / 3.8 (UI ≥3:1 ok, not body text) |
| `--accent` | `#7CF2C8` | links, focus ring, active tag, primary button fill | 14.3 / 13.2 |
| `--accent-ink` | `#0B0D10` | text on `--accent` fill | 14.3 |
| `--warm` | `#FFB86B` | "WebGPU" tag, warnings, highlights in theory text | 11.4 / 10.5 |
| `--cool` | `#B69CFF` | "shader"/"theory" tag, secondary data series | 8.5 / 7.9 |
| `--danger` | `#FF7A7A` | errors ("WebGL unavailable" banner) | 7.7 / 7.1 |

Rules
- Body text is always `--text` or `--text-muted`. Never `--text-faint` for words.
- Accent covers ≤ 5 % of chrome pixels; the experiment canvas owns colour.
- Focus ring: `2px solid var(--accent)`, `outline-offset: 2px`, visible on `:focus-visible` only.
- Optional light theme (`prefers-color-scheme: light`) is a follow-up, not v1: swap `--bg #F6F7F9`, `--surface #FFFFFF`, `--text #111418`, `--text-muted #4A525C`, `--accent #0A7F5A`.

## 2. Type

One free font family plus system fallback, one mono.

- Sans: **Inter** (variable, self-hosted woff2, `font-display: swap`), fallback `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`.
- Mono: `ui-monospace, "JetBrains Mono", SFMono-Regular, Menlo, monospace` (system first; no extra download required).
- Scale: ratio 1.25 (major third), base 16 px. Use `rem`.

| Token | Size / line-height | Weight | Tracking | Use |
|---|---|---|---|---|
| `--fs-display` | 48 / 52 px (3rem) — clamp(2.25rem, 5vw, 3rem) | 650 | -0.02em | gallery H1 only |
| `--fs-h1` | 31 / 36 px (1.953rem) | 600 | -0.015em | experiment title |
| `--fs-h2` | 25 / 30 px (1.563rem) | 600 | -0.01em | theory drawer sections |
| `--fs-h3` | 20 / 26 px (1.25rem) | 600 | 0 | card title |
| `--fs-body` | 16 / 24 px (1rem) | 400 | 0 | body, drawer text |
| `--fs-small` | 14 / 20 px (0.875rem) | 400 | 0 | card hook, meta |
| `--fs-tag` | 12 / 16 px (0.75rem) | 500 | 0.04em, uppercase | tags, kbd hints |
| `--fs-code` | 14 / 20 px | 400 | 0 | inline code, WGSL/GLSL snippets |

Max text measure: 68ch in the drawer.

## 3. Spacing, radius, elevation

- 4 px base grid. Scale: `--s-1 4` · `--s-2 8` · `--s-3 12` · `--s-4 16` · `--s-5 24` · `--s-6 32` · `--s-7 48` · `--s-8 64` · `--s-9 96` (px).
- Radius: `--r-sm 6px` (tags, buttons), `--r-md 12px` (cards, drawer), `--r-full 999px` (pills).
- No drop shadows on dark; elevation = surface step + 1 px `--border`. Hover lifts by colour, not shadow.
- Breakpoints: `sm 640` · `md 960` · `lg 1280` · `xl 1600` px.

## 4. Gallery page

```
┌──────────────────────────────────────────────────────────┐
│ Motionsite Experiments                     [filter tags] │  header 64 px, padding 0 32
│ Motion & real-time graphics lab. n experiments.          │  intro: --fs-body, --text-muted
├──────────────────────────────────────────────────────────┤
│ ┌────────┐ ┌────────┐ ┌────────┐                         │
│ │ thumb  │ │ thumb  │ │ thumb  │   grid: auto-fill,      │
│ │ 16:10  │ │        │ │        │   minmax(300px, 1fr)    │
│ ├────────┤ ├────────┤ ├────────┤   gap 24 px (32 ≥ lg)   │
│ │Title   │ │Title   │ │Title   │   page max-width 1440,  │
│ │hook…   │ │hook…   │ │hook…   │   side padding 16/24/32 │
│ │TAG TAG │ │TAG TAG │ │TAG TAG │   (sm/md/lg)            │
│ └────────┘ └────────┘ └────────┘                         │
└──────────────────────────────────────────────────────────┘
```

Card (whole card is one `<a>`):
- Container: `--surface`, `--r-md`, 1 px `--border`, `overflow: hidden`.
- Thumbnail: 16:10, `object-fit: cover`. Static poster `thumb.webp` (1200×750, ≤ 120 KB, AVIF optional). Optional `thumb.mp4`/`.webm` loop (≤ 4 s, ≤ 600 KB, muted, `playsinline`) plays on hover/focus only, never autoplays on load; skipped entirely under reduced motion and on `Save-Data`.
- Body: padding 16 px; title `--fs-h3` `--text`; hook `--fs-small` `--text-muted`, one line, `text-overflow: ellipsis` (full text in `title` attr is not needed: hook ≤ 80 chars by rule); tags row 12 px below, gap 8 px.
- Tag pill: `--fs-tag`, padding 2×8 px, `--r-sm`, bg `--surface-2`, text coloured by family: `GSAP`/`scroll` → `--accent`, `WebGPU`/`TSL`/`WGSL` → `--warm`, `shader`/`theory`/`maths` → `--cool`, others `--text-muted`.
- Hover/focus: border → `--border-strong`, bg → `--surface-2`, thumbnail `scale(1.03)`; 200 ms `cubic-bezier(0.2, 0, 0, 1)`. No translate/lift.
- Entry: cards fade + rise 12 px → 0, opacity 0 → 1, 400 ms `power2.out`, stagger 40 ms, max total 400 ms of stagger (cap at 10 cards; rest appear together). Reduced motion: no entry animation.
- Filter tags in header toggle `aria-pressed`; filtering crossfades cards 150 ms, no layout animation in v1.

## 5. Experiment chrome

Every experiment page uses the same thin chrome around a full-viewport canvas.

```
┌──────────────────────────────────────────────────────────┐
│ ← Gallery   Experiment title   TAG TAG        [Theory ▸] │  top bar 56 px, transparent → --surface/80 %
│                                                          │
│                   full-bleed canvas                      │
│                                                          │
│ reduced-motion note / fps (dev)                 [ ⏸ ]   │  bottom-left 16 px inset
└──────────────────────────────────────────────────────────┘
```

- **Top bar**: height 56 px, padding 0 16 px (24 ≥ md). Background `rgba(20,23,28,0.8)` + `backdrop-filter: blur(12px)`; falls back to solid `--surface`. Contents left to right: back link `← Gallery` (`--fs-small`, `--text-muted`, hover `--text`), title (`--fs-body` 600 in bar; a page-level `<h1>` is kept visually hidden or shown in the drawer), tags, then `Theory` button on the right.
- **Auto-hide**: after 2500 ms without pointer movement the bar fades to opacity 0 over 300 ms `power1.inOut`; any pointer move, key press or focus inside returns it in 150 ms. Never hides while focus is inside it or the drawer is open. Disabled under reduced motion (bar stays).
- **Theory drawer**: right side, width `min(440px, 100vw)`, full height, `--surface`, left border 1 px `--border`, padding 24 px. Opens with `T` key or the button; closes with `Esc`, the close button, or a click on the scrim. Slide `translateX(100%) → 0`, 320 ms `cubic-bezier(0.2, 0, 0, 1)`; close 240 ms `cubic-bezier(0.4, 0, 1, 1)`. Scrim `rgba(11,13,16,0.5)` fades 200 ms. Under reduced motion: opacity-only, 120 ms. Content: H2 "How it works", 3–6 short paragraphs, maths in KaTeX or plain text, one code snippet ≤ 20 lines, "Sources" list (links from the Researcher). Focus is trapped while open and returned to the button on close; `role="dialog"`, `aria-modal="true"`, `aria-labelledby`.
- **Pause control**: bottom-right 40×40 px button, `aria-label` "Pause animation"/"Play animation", key `Space` (only when the canvas has focus) or `P`. Required on every experiment with continuous motion (WCAG 2.2.2).
- **Reduced-motion note**: when `prefers-reduced-motion: reduce` is set, a single line bottom-left, `--fs-small` `--text-muted`, on `--surface` at 80 %, padding 8×12, `--r-sm`: "Reduced motion is on — showing a calmer version. [Play full version]". The link opts in for this page only (sessionStorage), never persists across pages.
- **WebGL/WebGPU unavailable**: replace the canvas with the experiment's static poster (same `thumb.webp`, upscaled 2× source) plus a banner: `--danger` 4 px left border, `--surface`, text "This experiment needs WebGL 2 (or WebGPU). Showing a still frame." Plus a link to the theory drawer, which still works.
- **Dev overlay** (only with `?debug`): fps and frame time, `--fs-code`, top-left under the bar.

## 6. Motion defaults

Shared easing and timing tokens; experiments may define their own inside the canvas.

| Token | Value | GSAP equivalent | Use |
|---|---|---|---|
| `--ease-out` | `cubic-bezier(0.2, 0, 0, 1)` | `expo.out`-ish / `power3.out` | enter, open |
| `--ease-in` | `cubic-bezier(0.4, 0, 1, 1)` | `power2.in` | exit, close |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | `power2.inOut` | state swaps |
| `--dur-1` | 120 ms | | micro (press, focus) |
| `--dur-2` | 200 ms | | hover |
| `--dur-3` | 320 ms | | drawer, panels |
| `--dur-4` | 600 ms | | page/hero entry |

- Frame-rate target: 60 fps on a 2020 integrated-GPU laptop at 1× DPR; cap DPR at 2; drop to 1.5 if frame time > 20 ms for 60 consecutive frames.
- Pause the render loop when the tab is hidden or the canvas is off-screen (`IntersectionObserver`).
- Reduced motion globally: chrome transitions become opacity-only ≤ 120 ms; experiments supply their own calm version (see each concept doc).

## 7. Files per experiment (design deliverables)

- `thumb.webp` 1200×750 poster (also the no-WebGL fallback).
- Optional `thumb.webm` hover loop (≤ 4 s, ≤ 600 KB).
- `meta.json` (shape already in M0: `slug`, `title`, `summary`, `tags`, `date`, `status`). Design rule: `summary` is the card's one-line theory hook, **≤ 80 characters**; tags lowercase (`tsl`, `webgpu`, `gsap`, `shader` …), max 4 on a card.

## 8. Corrections to the M0 scaffold (PR #1, `claude/m0-scaffold`)

M0's `src/lab/lab.css`, `chrome.js` and `src/gallery.css` are already close. These are the deltas, smallest first; the Lead decides what lands in M0 and what waits.

| Where | M0 now | Change to | Why |
|---|---|---|---|
| tokens | `--bg #0b0c10`, `--surface #15171e`, `--line`, `--muted #9aa0b0`, `--accent #7cf3c8` | §1 values and names (`--border`, `--text-muted`; add `--surface-2`, `--border-strong`, `--warm`, `--cool`, `--danger`) | one source of truth; M0 values are within 1–2 steps, so this is a rename plus additions, not a visual change |
| `.card a:hover` | `border-color: var(--accent)`, `translateY(-2px)` | `--border-strong` border, `--surface-2` bg, thumbnail `scale(1.03)`, no lift; 200 ms `cubic-bezier(0.2,0,0,1)` | accent reserved for focus/links, so focus and hover stay distinguishable |
| card text | h2 18 px, margins 16/20 | `--fs-h3` 20/26 px, body padding 16 px; summary one line with ellipsis | §2 scale, §4 card |
| tags | mono 12 px, outlined, all `--muted` | `--fs-tag` sans 12 px uppercase 0.04em, filled `--surface-2`, colour by family | scannable by colour; mono reads as code |
| `.card-thumb` | CSS gradient placeholder | keep as the fallback when `thumb.webp` is missing | — |
| `.lab-bar` | gradient bg, padding 12/20, no auto-hide | 56 px, `rgba(20,23,28,0.8)` + blur 12 px; auto-hide after 2500 ms (§5) — **auto-hide can wait until after M1** | legibility over bright canvases |
| `.lab-title` | `<h1>` 16 px in bar | keep (fine) | — |
| Theory drawer | floating card, `hidden` toggle, no animation, no focus trap | full-height right drawer, slide 320 ms open / 240 ms close, scrim, `T` key, `role="dialog"` + focus trap and return | keyboard and screen-reader users; matches §5 |
| `.lab-note` text | "Reduced motion is on: animation is slowed or paused." | add the "[Play full version]" opt-in link (sessionStorage, this page only) | user choice |
| pause control | missing | add 40×40 bottom-right button, `P` key | WCAG 2.2.2 for continuous motion |
| `showNoGL` | centred text only | add the experiment's `thumb.webp` as a still behind the message plus the `--danger` 4 px left-border banner | page is never empty |
| gallery max-width | 1120 px | 1440 px, side padding 16/24/32 | wider grid for 4 columns at ≥ 1280 |
