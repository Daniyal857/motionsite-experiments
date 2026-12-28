# Break the Ice (`break-the-ice`)

A website hero behind a frosted window. Your hand melts the ice, the street lights shine through, and the frost grows back in ferns. First pick from the experiment bucket in `ROADMAP.md`.

## How it works
- **Ferns** (`ferns.js`): drawn once per window size with a 2D canvas. Red = thickness, green = the moment that point freezes. Strokes are painted latest first, so the earliest ice wins.
- **Glass** (`glass.js`): a 200-row grid on the CPU holding ice, water, warmth and fog, stepped at a fixed 60 Hz, plus up to 26 running drops. The words' boxes lower how much ice can form near them.
- **Light** (`light.js`): pass 1 draws the street (houses with changing windows, 46 out-of-focus lamps, wet road, snow, a passer-by, a car, northern lights) into a small mipmapped target; pass 2 draws the window: sharp street through clear glass, blurred and bent through ice, inverted through drops and small beads of melt. Breath lands as fog for a moment before it clears. Rendered targets are read with a flipped y.
- **Words**: DOM text. Lamps behind it are drawn as soft glows and capped at 15 % luminance (tested).
- **Sound** (`sound.js`): glassy ticks while melting, faint ones while freezing, breath, drips. Off until asked.

The opening shows the idea: the window freezes over in under a second, the words melt their patch, and an unseen hand wipes once at the lower left.

**Gestures:** wipe melts; holding still breathes on that spot; in fog a finger writes; a double tap knocks frost off; a quick sweep along the bottom hails a car (one also passes every 22–38 s); 40 s without input brings northern lights. After the first breath a small smile draws itself, to show that fog can be written on.

**Pace:** below 46 fps for two seconds the picture is drawn with fewer pixels, a step at a time.

Reduced motion: the window is frozen and still; warming it works, without running drops, snow or the opening. No WebGL: poster and write-up.

## Hooks
`__lab.melt(x, y, r)`, `__lab.breathe()`, `__lab.knock(x, y)`, `__lab.car(dir)`, `__lab.fog(x?, y?)`, `__lab.wait(s)`, `__lab.ice(x?, y?)`, `__lab.window()`. Coordinates are in screen heights, y up.

## Credits
Studied for ideas, no code used: webgpu.toys (Labradorite, Quartz). Hash function by Dave Hoskins (MIT).
