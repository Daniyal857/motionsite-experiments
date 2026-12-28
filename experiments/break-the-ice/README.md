# Break the Ice (`break-the-ice`)

A website hero behind a frosted window. Your hand melts the ice, the street lights shine through, and the frost grows back in ferns. First pick from the experiment bucket in `ROADMAP.md`.

## How it works
- **Ferns** (`ferns.js`): drawn once per window size with a 2D canvas. Red = thickness, green = the moment that point freezes. Strokes are painted latest first, so the earliest ice wins.
- **Glass** (`glass.js`): a 150-row grid on the CPU holding ice, water and warmth, stepped at a fixed 60 Hz, plus up to 26 running drops. The words' boxes lower how much ice can form near them.
- **Light** (`light.js`): pass 1 draws the street (46 out-of-focus lamps, snow, glow) into a small mipmapped target; pass 2 draws the window: sharp street through clear glass, blurred and bent through ice, inverted through drops and small beads of melt. Breath lands as fog for a moment before it clears. Rendered targets are read with a flipped y.
- **Words**: DOM text. Lamps behind it are drawn as soft glows and capped at 15 % luminance (tested).
- **Sound** (`sound.js`): glassy ticks while melting, faint ones while freezing, breath, drips. Off until asked.

The opening shows the idea: the window freezes over in under a second, the words melt their patch, and an unseen hand wipes once at the lower left.

Reduced motion: the window is frozen and still; warming it works, without running drops, snow or the opening. No WebGL: poster and write-up.

## Hooks
`__lab.melt(x, y, r)`, `__lab.breathe()`, `__lab.ice(x?, y?)`, `__lab.window()`. Coordinates are in screen heights, y up.

## Credits
Studied for ideas, no code used: webgpu.toys (Labradorite, Quartz). Hash function by Dave Hoskins (MIT).
