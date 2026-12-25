# Light Harp (`light-harp`)

A website hero you can play: wide, grainy blades of light behind a headline. The seams between them are strings that bend, flare and ring when you move across them.

The Raycast hero is the reference for mood (bold light, film grain). Ours differs in colour (cobalt with an ember edge), lean and slight fan, words, code, and in being an instrument. An earlier version with thin gold strings in an arch is on branch `claude/light-harp-arch`; `docs/design/light-harp-concept.md` describes that one.

## How it works
- **Strings** (`strings.js`): three standing waves each. A pluck at `p` feeds wave `n` with `sin(nπp)/n²`; each decays on its own. The strength of the fast swing blurs the light's edge; one slow sway visibly bends the seam. Fixed 240 Hz steps, so `?t=` and seeking are exact.
- **Light** (`light.js`): one full-screen fragment pass, one blade per pixel (found by angle, corrected for bending). `fill` says how far across the blade the light reaches; the edge dissolves by a grain threshold, with a second colour just ahead of it.
- **Readable words**: the page passes the text's box to the shader. Light dims there and its luminance is capped at 16.5 %, so headline and subline stay above 4.5:1 mid-sweep (tested).
- **No flashing**: energy only adds up under repeated plucks and fades slowly, so fast scrubbing gives a steady glow, not a flicker.
- **Sound** (`sound.js`): Karplus–Strong plucked strings with a small baked-in room, computed once per note. D major pentatonic, low to high from left to right. Off until the visitor asks: the Sound button, or "Play it" (unless they've switched sound off).

## Controls
Move across to strum (faster = harder), tap to pluck, several fingers at once. Vertical swipes are left to the page. Keyboard: Tab to the harp, ←/→ choose, Space plucks, Shift+arrow strums, Home/End. With no input for a few seconds, a point of light shows how, at most three times.

Reduced motion: strings are at rest and light up when played, without bending; no opening strum or idle demo. No WebGL: the poster and the write-up.

## The shot
Lit and framed like film: one drifting key light with falloff, a sheen on each blade's curve, shadow where the next blade overlaps, shallow focus (outer blades blur), a very slow camera drift that eases in at the start and leans toward the pointer, and an opening that fades up from black. The top of the picture falls into shadow under the bar.

## Choices
The Theory panel switches the colour (cobalt, ember, violet, jade) and the blades (leaning, upright). Links can carry them: `?colour=violet&angle=upright`.

## Hooks
`__lab.strum(d, gap)`, `__lab.pluck(i, d, p)`, `__lab.strings()`, `__lab.harp()`.

## Using it on a real page
Replace the words in `index.html`; the quiet zone follows whatever box `#words` has. Colours are `COLOURS` in `main.js`.
