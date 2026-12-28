# Overgrown (`overgrown`)

Type a word, touch it, and moss and flowers grow over its letters. The address keeps the word (`?word=Afiniti`), so a garden can be shared. Number 2 in the experiment bucket in `ROADMAP.md`; brief: `docs/design/overgrown-brief.md` on `claude/design-break-the-ice`.

## How it works
- **Letters** (`letters.js`): the word is drawn with a 2D canvas, then an exact distance transform (Felzenszwalb and Huttenlocher) gives the signed distance to the nearest edge. Bevel, height, shadows and planting all come from that one map.
- **Life** (`life.js`): a 120-row grid at a fixed 60 Hz. Hands plant, living patches creep outward. The garden fills to 0.56 by itself; flowers need more, so they need a hand.
- **Garden** (`garden.js`): the wall is one shader that walks the height map for relief and shadow. 26,000 blades (13,000 on phones) and up to 300 flowers are instanced; plants get finer as the word gets smaller, so letters stay legible; each reads the life map in the vertex shader and compares it with its own moment to sprout.
- **Sound** (`sound.js`): each flower rings once when it opens, low to high along the word. Off until asked.

The word is only ever drawn or set as text, never as HTML, and is limited to letters, digits and a few signs, 12 characters.

In TSL, use `positionGeometry` for a vertex's own coordinates: `positionLocal` already holds the result of `positionNode`.

Reduced motion: the garden is grown and still; planting works. No WebGL: poster and write-up.

## Hooks
`__lab.plant(x, y, r)`, `__lab.bloom()`, `__lab.garden()`, `__lab.lifeAt(x, y)`.
