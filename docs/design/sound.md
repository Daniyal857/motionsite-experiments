# Sound for the lab games

Sound for all four games: **Gus** (`mind-the-snail`, cut paper), **Dibble** (`pocket-planet`, clay), **Tikk** (`googly-machine`, dithered ticket machine) and **sdf-liquid** (raymarched liquid).

- **Part 1:** 2–3 sound personalities per game, with each main action described in plain words. My favourite in each game is marked ★.
- **Part 2:** one shared Sound button.
- **Part 3:** shared mix rules, and what to keep from Gus's existing `sound.js`.

**Ground rules (all games):**
- **Off by default.** Nothing plays until the visitor presses Sound.
- **Every sound has a visual cue.** No information lives only in audio; the cue for each sound is listed.
- **Synthesised in Web Audio, no sample files.** That means no licensing questions and no downloads. It also keeps the sound "made of the same stuff" as each game's procedural look.
- Never plays under `?freeze`, so screenshots and tests stay silent and deterministic.
- Quiet and short. Personality, not soundtrack.

---

## 1. Sound personalities per game

How to read the action tables: **pitch** (low / mid / high, with a rough Hz range for whoever synthesises it), **length**, **softness** (attack and loudness) and **mood**. Loudness is relative to the game's loudest one-shot ("100 %").

### 1.1 Gus: cut paper, a shy snail on a leaf

| Personality | Idea | Fit |
|---|---|---|
| **A. Paper foley ★** | Every sound is something you could make on a desk with paper, water and a fingertip: rustles, flicks, plinks, a soft crumple. No music. | Matches the cut-paper look exactly: tactile, small, believable. Gus's fear reads through *material* (a sharp paper snap when he hides). |
| B. Pocket music box | Each action plays one note of a tiny glockenspiel in a pentatonic scale (C D E G A), so random sequences always sound pleasant. | Charming and very "picture book", but music makes it a toy rather than a creature. |
| C. Garden radio drama | Gus has a "voice": breathy little formant squeaks (eep, mm, ooh) for fear, curiosity and contentment, over paper foley. | The most character, but a voice risks being cloying, and it's the hardest to make not annoying on repeat. |

**Paper foley ★: actions**

| Action | Sound | Pitch | Length | Softness | Mood | Visual cue (already in the game) |
|---|---|---|---|---|---|---|
| Poke → hide | A quick paper **snap** (like flicking a card), then a soft **thup** as the shell lands | snap high-mid (2–4 kHz band), thup low (120–180 Hz) | 60 ms + 120 ms | sharp attack, 100 % | startled | stalks snap in, shell rocks |
| Peek out | A tiny **rustle** that rises | mid (1–2 kHz band) | 250 ms | very soft, 30 % | cautious | one eye extends |
| Dew drop lands | Water **plink** with a downward pitch drop | high → mid (1.3–1.8 kHz → 420 Hz) | 90–120 ms | soft attack, 60 % | delicate | drop squash on the leaf |
| Bead split | Three tiny plinks a fifth apart, 40 ms apart | high (1.6–2.4 kHz) | 3 × 60 ms | 35 % | sparkly | beads scatter |
| Drink | A short **sip**: filtered noise swelling upward | mid (800 Hz → 1.4 kHz) | 300 ms | soft, 40 % | content | bead shrinks |
| Bite (strawberry/lettuce) | Papery **crunch**, lettuce crisper than strawberry | strawberry mid-low (1.2 kHz band), lettuce mid-high (2.4 kHz band) | 70 ms per bite | 55 % | munchy, happy | bite crumbs |
| Race to food | Quick soft **shuffle** pulses (paper sliding) | mid-low | 80 ms every 250 ms while racing | 20 % | eager | creep at race speed |
| Rain | A **patter** bed (low-passed noise) plus random plinks on top | bed under 1.8 kHz; plinks high | the shower plus 1.2 s tail | swells in 0.8 s, 45 % | cosy | cloud and drops |
| Sleep | A slow **breathing rustle**, every 3.2 s | low-mid | 1.2 s swell | 10 % | sleepy | droop and sleep bubbles |
| Sleep bubble pop | A tiny **pip** | high (3 kHz) | 30 ms | 15 % | tiny | bubble pops |

Not sounded on purpose: eye tracking, flinch-blinks, edge boil, and the creep. Continuous small motions would become noise.

### 1.2 Dibble: matte clay, a mole gardener on a tiny planet

| Personality | Idea | Fit |
|---|---|---|
| **A. Claymation foley ★** | Soft, damp, hand-made sounds: thumps, squelches, dirt scrapes, a low hum for the planet. Like the audio of a stop-motion short. | Matches matte clay and the 12 fps boil; Dibble's stubbornness reads through big, comic material sounds (dig, grumble, pop). |
| B. Felt-and-wood toy | Wooden xylophone clicks and blocks; the dial ratchets like a kitchen timer; moons chime like little bells. | Very tactile and readable, but brighter and harder than clay. Good if the owner wants it cheerier. |
| C. Night garden | An ambient bed (crickets at night, soft wind by day) with magical chimes for moons and growth. | Atmospheric, but the ambience is always-on audio, which is the hardest to keep from becoming background noise. |

**Claymation foley ★: actions**

| Action | Sound | Pitch | Length | Softness | Mood | Visual cue |
|---|---|---|---|---|---|---|
| Spin drag / inertia | A low **whoosh** whose pitch and volume follow spin speed | low (80–300 Hz band, rises with ω) | continuous while |ω| > 0.3 | fades in 150 ms, 0–40 % | wind-up | planet rotation, scarf streaming |
| Delight hop | A soft rubbery **boing** | mid (220 → 330 Hz glide) | 150 ms | 40 % | giggly | hop |
| Tumble | A **wobble-whoop**: a falling pitch with vibrato | mid → low (400 → 150 Hz, vibrato 7 Hz) | 500 ms | 60 % | comic chaos | tumble arc |
| Landing | A damp **thup** | low (100–140 Hz) | 120 ms | 70 % | squashy | squash and dirt puff |
| Burrow (protest) | 4 quick **dirt scrapes**, then a muffled **grumble** (low formant "hmmph") | scrapes mid band; grumble low (110–160 Hz) | 4 × 70 ms, then 400 ms | 80 % | indignant | dig strokes; only the nose/hat out |
| Re-emerge | A cork-like **pop**, then a dust-shake **brrrr** | pop mid (600 Hz); shake mid noise | 60 ms + 360 ms | 70 % | huffy | pop up, shake, crumbs |
| Plant (nose pokes + pat) | 3 small **dibs** (damp taps), then 2 soft **pats** | dibs mid-low (300 Hz); pats low | 3 × 50 ms, 2 × 80 ms | 40 % | diligent | nose pokes, pats |
| Sprout grows | A rising **stretchy squeak** (a clay "eeup") | mid → high (300 → 900 Hz) | 600 ms (growth overshoot) | 35 % | hopeful | sprout springs up |
| Pluck | A rubbery **stretch** (rising tension), then a bright **snap-pop** | stretch mid; pop high-mid (1.2 kHz) | 450 ms + 60 ms | 75 % | satisfying | stem stretches, snaps, flies |
| Moon passes the front | A faint **glint** (a soft sine with a slow attack) | high (1.5–2 kHz; each moon its own note) | 400 ms | 12 % | dreamy | moon passing |
| Dial detent | A woody, clay **click** (low tick + body) | mid (900 Hz tick + 180 Hz body) | 40 ms | 50 % | mechanical | knob snap and dip |
| Sky change | The planet's **hum** shifts: a warm major drone by day, darker and softer at night | low drone (C2–G2) | crossfade 800 ms | 8 %; ambient, optional (see §3) | time of day | lighting change |
| Sleep | A slow **snore**: a low filtered breath | low | 2.4 s cycle | 10 % | cosy | curled in the burrow, breathing |

### 1.3 Tikk: dithered ticket machine

| Personality | Idea | Fit |
|---|---|---|
| **A. Thermal printer ★** | Real-machine sounds, synthesised: a stepped thermal-print **buzz**, relay clicks, a paper **rip**, the soft electric **hum** of a tired appliance. | Tikk is an object pretending to be alive; the comedy is a real machine with feelings. The 8-step feed buzz mirrors the 8 visual jerks. |
| B. 8-bit chip | Square- and pulse-wave chiptune blips: print = a rising arpeggio, blink = a tick. | Matches the dither pixels literally, but reads as a retro game, not a character. |
| C. Office ambience | Fluorescent hum, far-off keyboard clatter, a photocopier warming up. | Funny world-building, but always-on and busy. |

**Thermal printer ★: actions**

| Action | Sound | Pitch | Length | Softness | Mood | Visual cue |
|---|---|---|---|---|---|---|
| Intro landing | A heavy plastic **clunk** with a rattle | low (90 Hz) + mid rattle | 200 ms | 80 % | arrival | drop and squash |
| Click → print | A squash **chunk**, then the feed: **8 buzz bursts** (a square wave through a band-pass, one per visual jerk), each with a tiny pitch rise | buzz mid (700–900 Hz, +3 % per step) | 90 ms + 8 × (feed/8) | 70 % | busy, proud | squash, 8 feed jerks, LED blink |
| Crank turns | A ratchet **tick** on each half-turn | mid-high (2 kHz click) | 20 ms each | 30 % | mechanical | crank rotation |
| Tear-off | A short paper **rip** (noise sweep, high to mid) | high → mid | 180 ms | 60 % | snappy | ticket tears |
| Ticket falls | A soft **flutter** (amplitude-modulated noise) | mid | until it leaves the screen | 15 % | floaty | falling ticket |
| Busy (extra clicks) | A grumpy double **beep-boop**, low | low-mid (300 → 220 Hz) | 2 × 80 ms | 40 % | "not now" | eye squint |
| Blink | A tiny **relay click** | high (3 kHz) | 15 ms | 10 % | alive | lids close |
| Hover hop | A soft **click** | high-mid | 20 ms | 15 % | ready | "ready" hop |
| Idle hum | An appliance **hum** with a slow swell, synced to the hum vibration | very low (60 Hz + 120 Hz harmonic) | swells over 0.3 s every ~7 s | 6 %; ambient, optional (see §3) | tired machine | LED breathing, x-vibration |

### 1.4 sdf-liquid: raymarched liquid sculpture

| Personality | Idea | Fit |
|---|---|---|
| **A. Glass and water ★** | Resonant **gloops** and glassy tones. The blend radius `k` drives the sound's "wetness": low k is glassy and bright, high k is thick and gloopy. Pinch-offs make droplet pops. | Sound *is* the parameter: you hear the smooth-min blend, which teaches the theory. |
| B. Ambient pad | A sustained soft chord whose low-pass filter opens with k (more melt = warmer and wider), plus a sparkle on pinch-off. | Calm and beautiful; less tied to individual events. |
| C. Underwater | Everything muffled (low-passed): bubbles, slow whale-ish glides. | Atmospheric, but muddy on laptop speakers. |

**Glass and water ★: actions**

| Action | Sound | Pitch | Length | Softness | Mood | Visual cue |
|---|---|---|---|---|---|---|
| Approach/melt (k rising) | A **gloop**: a low sine with a fast pitch bend down, plus a resonant band-pass whose Q falls as k rises | mid → low (320 → 140 Hz) | 300 ms, once per beat | 50 % | merging | shapes merging |
| Liquid hold | A very soft **resonant tone** breathing with the k wobble | low-mid drone (two sines a fifth apart) | the whole hold, swelling ±20 % with the wobble | 8 %; ambient, optional | suspended | surface breathing |
| Pinch-off | A **droplet pop**: a high sine blip with an upward chirp | high (900 → 1.6 kHz) | 80 ms | 60 % | release | neck thins and separates |
| Settle (overshoot) | A tiny **glass ring** (a decaying sine with a slight detune) | high (1.2–2 kHz, a different note per shape) | 600 ms decay | 25 % | resolved | settle overshoot |
| Pointer squeeze (hold) | A rising **pressure** tone: filtered noise with its cutoff rising | low → mid | while held (≤ 600 ms rise) | 35 % | tension | k ramps up |
| Release (elastic) | A wobbly **boing-gloop** (vibrato that decays) | mid (250 Hz, vibrato 6 → 0 Hz) | 900 ms | 45 % | springy | elastic return |
| Theory sliders | A dry **tick** every 0.1 of travel; the pitch follows the value | high (1–3 kHz mapped) | 10 ms | 10 % | precise | slider value readout |

---

## 2. The shared Sound button

One component for all games: `src/lab/sound-button` (DOM) + `src/lab/sound.js` (shared core, §3).

### 2.1 Placement: in the top chrome bar, left of "Theory"

- **Desktop/tablet (≥ 640 px):** in the 56 px lab bar, immediately **left of the Theory button**, 8 px gap. If the bar has a byline, the order is byline · Sound · Theory.
- **Phone (< 640 px), e.g. 390×664:** same place, **icon-only**. Space budget across 390 px with 16 px side padding = 358 px:
  - Back link becomes icon-only `←`: 44 px.
  - Title: flex, ellipsis, at least 120 px.
  - Byline hidden under 640 px.
  - Sound: 44 px.
  - Theory: ~84 px.
  - Gaps 3 × 8 = 24 px.
  - Total ≈ 316 px, which fits.
- **Landscape phone (e.g. 664×390, 844×390):** same bar, same place. The bar stays 56 px, the button 44 px.
- **Why the bar:** every game already uses the bottom of the screen (Gus's toys and caption, Tikk's print button, Dibble's label tag and dial, sdf-liquid's key hints, the lab pause button at bottom-right). The bar is the only spot that's free and identical in all four games and in both orientations, and it's where people look for page-level controls.
- Gus's current Sound chip moves out of the toys toolbar into the bar, so all four games behave the same.

### 2.2 Size and states

| Property | Value |
|---|---|
| Touch target | **44 × 44 px** (the hit area is the button's box; the visual pill sits inside with transparent padding) |
| Visual, desktop | pill **36 px** high, padding 0 12 px, radius 999 px; icon 18 px plus label |
| Visual, phone | circle **36 px** inside the 44 px target; icon 18 px; no visible label |
| Label (visible, desktop) | **"Sound"**. The state is shown by the icon and fill, not by changing the word. Optionally a small state word after it: "Sound · off" / "Sound · on", 14/20 px |
| Accessible name | `aria-label="Sound"`, constant, plus **`aria-pressed="false|true"`**. Don't change the name with the state; screen readers announce "Sound, toggle button, not pressed/pressed" |
| Tooltip | `title="Sound"` |
| Keyboard | Tab-reachable in bar order; Enter/Space toggle. **No global shortcut** (Lead decision: kids mash keys) |
| Off | transparent background, 1 px border `#6B7480` (3.8:1 on the bar, so it passes the 3:1 UI contrast rule), icon and text `#9AA3AE` (7.0:1). Icon: **speaker with a diagonal slash** |
| On | filled with the **game's accent** (below), border the same colour, icon and text `#0B0D10`. Icon: **speaker with two waves**, plus a **3-bar activity meter** (bars 2 px wide, 2 px gap, heights 4–12 px) that animates only while a sound is playing; it holds at 4 px when quiet |
| Hover | off: border `#9AA3AE`; on: accent lightened 8 % |
| Focus | the lab focus ring (2 px `--accent` lab mint, offset 2 px) |
| Pressed (active) | translateY(1 px), 80 ms |
| Reduced motion | the meter doesn't animate; it shows a static filled dot while sound plays |
| Disabled | under `?freeze` and in the no-WebGL fallback, the button is **hidden** (there are no scene events to sound) |

**Accent per theme** (dark text `#0B0D10` on the accent, all AAA):

| Game | On fill | Contrast |
|---|---|---|
| Gus | marigold `#F2C14E` | 11.6:1 |
| Dibble | mustard felt `#E9B44C` | 10.3:1 |
| Tikk | Tikk light orange `#FF8A5B` | 8.4:1 |
| sdf-liquid | lab mint `#7CF2C8` | 14.3:1 |

Each page passes its accent to the shared component (`--sound-accent`). Everything else is shared lab chrome, so the button looks native in every game's dark bar.

### 2.3 Behaviour

- **First press:** creates or resumes the `AudioContext` (a user gesture is required anyway), then plays the game's **"hello" sound**, so the visitor knows it worked. The hello sounds are:
  - Gus: a peek rustle plus a plink.
  - Dibble: a clay click plus a boing.
  - Tikk: one relay click plus a single feed buzz.
  - sdf-liquid: a glass ring.
- **Remembered for the session:** `sessionStorage['lab.sound'] = 'on' | 'off'`. Turning it on in one game keeps it on as the visitor moves to another game in the same visit. A new visit starts off.
- Tab hidden → `ctx.suspend()`; visible → resume (only if on).
- The Theory drawer open ducks everything by −6 dB.
- Turning it off fades the master gain to 0 over 120 ms, then suspends.

### 2.4 Visual cue rule

Every sound fires from a visible event, and the tables in §1 list each sound's cue. The button's activity meter is a second, universal cue that "something just made a sound". Ambient beds (Dibble's hum, Tikk's idle hum, sdf-liquid's hold tone) each have a visible counterpart: the lighting state, the LED breathing and hum vibration, and the surface breathing respectively. No sound carries information that isn't also on screen.

---

## 3. Shared mix rules, and what to keep from Gus

### 3.1 Shared core (`src/lab/sound.js`)

- **One `AudioContext`**, created lazily on first enable.
- **Master bus:** master gain **0.6** → `DynamicsCompressor` (threshold −18 dB, knee 12, ratio 4, attack 3 ms, release 150 ms) → destination. This prevents stacked one-shots from clipping.
- **Levels:**
  - one-shots peak at about **−12 dBFS** at 100 %;
  - ambient beds **≤ −30 dBFS**, and **off unless the page opts in**. I recommend v1 ships with no ambient beds at all; each game's ambient line is marked "optional".
- **Voice limit:** 6 simultaneous; the oldest one-shot is stolen first.
- **Repetition control:**
  - every one-shot gets **±3 % pitch** and **±1.5 dB** random variation (seeded under `?freeze`, but freeze is silent anyway);
  - the same sound can't retrigger within **60 ms**.
- **Stereo:** pan by the event's screen x with `StereoPanner`, range ±0.5. Subtle; it helps the eye find the event.
- **Sim-time gating** (from Gus's kit): every event carries its sim time, and older-than-last events are dropped, so seeks and replays don't fire a burst.
- **`allowed()` guard:** false under `?freeze`, during the intro before the page is ready, and in the no-GL fallback.
- **API sketch:** `lab.sound.play('name', { x, t, gain, pitch })`, `lab.sound.loop('name', { gainNode })` for continuous sounds (spin whoosh, rain bed), and `lab.sound.enabled`. Each game supplies a `voices` map of small synth functions.

### 3.2 Gus's existing `experiments/mind-the-snail/sound.js`: keep / change

| Part | Verdict |
|---|---|
| Structure: lazy `AudioContext`, `enabled` flag, `allowed()` guard for `?freeze`, **sim-time gating** in `ok(t)` | **Keep.** Move it into the shared core above; it's exactly right |
| `plink()`: sine 1300–1800 Hz dropping to 420 Hz in 90 ms, gain 0.05, 120 ms | **Keep** as the dew-drop voice. Add stereo pan from the drop's x. Reuse it with 3 stacked notes (a fifth apart, 40 ms stagger) for the bead split |
| `crunch()`: 80 ms white noise, linear decay, band-pass 2400 Hz, gain 0.12 | **Keep, soften.** Lettuce: band-pass **2400 Hz, Q 1.2**. Strawberry: band-pass **1200 Hz, Q 1.0**. Make each bite **2 micro-bursts** 15 ms apart (sounds more like paper than a single hiss). Gain 0.12 → **0.09** |
| `rain(seconds)`: low-passed white noise at 1800 Hz, swell 0.8 s, tail 1.2 s, gain 0.06 | **Keep**, plus random **plinks on top** (2–4 per second, gain ×0.5, pitch spread over 1.2–2.2 kHz), so it reads as drops, not static |
| The Sound chip in the toys toolbar (`#sound`) | **Move** to the shared bar button (§2). Keep its `aria-pressed` behaviour |
| Missing voices for Gus | add **snap + thup** (poke), **rustle** (peek), **sip** (drink), **shuffle** (race), **breath rustle** and **pip** (sleep), per §1.1 |

## Decisions (Lead, 2026-12-24)

- The ★ personality in all four games: paper foley, claymation foley, thermal printer, glass and water.
- **No ambient beds in v1.**
- **No M shortcut.**
- Top-bar button, 44 px, per-game accent, activity meter and sessionStorage memory: approved.
- Built in PR #8 (`claude/sound`). Two deviations accepted: on phones the meter sits as 3 small bars under the round button, and low tones get a ×3 overtone so phone speakers can play them.

## Open questions for the Lead (answered above)

1. Pick one personality per game (★ are my picks), or mix: for example Dibble B (felt-and-wood) if the owner wants it brighter.
2. Ambient beds: off in v1 (my recommendation), or opt-in per game?
3. Should the **M** shortcut be lab-wide? It doesn't clash with current keys: Gus uses on-screen buttons, sdf-liquid uses arrows and R, Dibble uses buttons.
