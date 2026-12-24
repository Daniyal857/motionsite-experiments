# Googly tropes and alternative stylisation

_Researcher · timebox 20 min · 2026-12-24 · for the Designer and Lead._

**Purpose:** redesign `googly-machine` so it can't be mistaken for the Dovetail hero (or anything else).

**Link verification:** every link was **confirmed through web-search results** (URL, title and snippet), not opened and read in full. Descriptions come from the search snippets plus general knowledge; re-check before quoting.

---

## 1. Survey: "eyes follow the cursor" and mascot heroes on the web

### The lineage

| # | Reference | One line |
|---|---|---|
| 1 | **xeyes** (X Window System; archive files dated 1989–94): [x.org archive](https://www.x.org/archive/unsupported/programs/xeyes) · [Oracle man page](https://docs.oracle.com/cd/E75431_01/html/E71065/xeyes-1.html) | The ancestor: two oval eyes in a shaped window that follow the pointer. Every later version is a remix. |
| 2 | **Dovetail hero** (our own teardown, `docs/research/googly-machine.md`) | A dithered photo of a printer, two DOM eyes, a distance-scaled pupil offset, and a glyph field behind. |
| 3 | **Darin Senneff's yeti login** (a famous CodePen, as referenced by [Alvaro Montoro's write-up](https://alvaromontoro.com/blog/67861/building-an-interactive-form-interactivity)), with remakes on [Webflow](https://webflow.com/website/Yeti-Login) and as a [Bubble plugin](https://docs.zeroqode.com/plugins/cute-and-funny-login-animation) | A mascot whose eyes follow the **text caret** while you type, and which covers its eyes when you show the password. This started a whole genre of "login critters". |
| 4 | **Rive "Teddy" login**: [Rive blog, animated login screen](https://rive.app/blog/animated-login-screen-design) | A bear whose eyes follow the text in the field, built as a state machine. The same trope in a Rive-native form. |
| 5 | **Hakim El Hattab, eyes pen**: [codepen.io/hakimel/pen/vfykn](https://codepen.io/hakimel/pen/vfykn) | An early canvas demo: a `mousemove` listener on window and pupils offset toward the pointer. |
| 6 | **web.dev pen (CSS trig)**: [codepen.io/web-dot-dev/pen/EajXNMo](https://codepen.io/web-dot-dev/pen/EajXNMo) | Pupils placed with CSS `sin()`/`cos()` from the angle to the pointer: the modern-CSS version of the trope. |
| 7 | **Kirupa exercise**: [Eyes that follow the mouse](https://www.kirupa.com/codingexercises/eyes_follow_mouse.htm) | A googly square whose eyes rotate toward the cursor while its whole body tilts. It is a teaching exercise. |
| 8 | **Tutorial corpus**: [dev.to (Daily Dev Tips)](https://dev.to/dailydevtips1/javascript-mouse-tracking-eyes-1e92) · [dev.to (Saleh Mubashar)](https://dev.to/salehmubashar/creating-a-mouse-tracking-eye-effect-with-javascript-31i9) · [DigitalOcean alien challenge](https://www.digitalocean.com/community/posts/build-an-eye-tracking-alien-with-javascript-solution-to-code-challenge-4) · [Habr](https://habr.com/en/articles/443720) | Dozens of near-identical tutorials using `atan2` → `cos`/`sin` → pupil offset. Proof that the basic effect is a commodity. |
| 9 | **Framer marketplace components**: [Cursor Eye Mascot](https://www.framer.com/marketplace/components/cursor-eye-mascot/) · [googly eyes](https://www.framer.com/community/marketplace/components/googly-eyes/) · [Miosu robot head](https://www.framer.com/marketplace/components/miosu/) · [Animated Eye Login](https://www.framer.com/marketplace/components/animated-eye-login) | Drag-and-drop "eyes follow cursor" widgets, some with random blinks. The trope is now a no-code checkbox. |
| 10 | **Rive community and marketplace**: [eyes following cursor](https://rive.app/community/4786-9652-eyes-following-cursor) · [interactive eyes follow mouse](https://rive.app/marketplace/25312-47233-interactive-eyes-follow-mouse/) · [eye-roll cursor follower](https://rive.app/marketplace/20345-38249-interactive-eye-roll-animation-cursor-follower/) · [interactive website hero section](https://rive.app/community/files/28848-54655-interactive-website-hero-section/) | Remixable rigs: pointer-move listener → eye targets, depth-lagged pupils and random blinking. |
| 11 | **Awwwards inspiration**: [Animated eyes follow mouse cursor](https://www.awwwards.com/inspiration/animated-eyes-follow-mouse-cursor) · [Dave Holloway, hero illustration with mouse follow (Rive + GSAP)](https://www.awwwards.com/inspiration/interactive-hero-illustration-with-mouse-follow-gold-mode-dave-holloway-portfolio) · [Neundex portfolio hero](https://www.awwwards.com/inspiration/mouse-interactive-neundex-portfolio-2023) | Award-gallery versions: a portfolio illustration whose head and eyes follow you, usually with a "secret mode". |
| 12 | **Spline 3D character hero**: [Contra case study](https://contra.com/p/eLml7BrA-interactive-3-d-hero-section-with-character-design) | A 3D character whose head and eyes follow the cursor and which looks *surprised* when the cursor gets close. This is the 3D flavour of the trope. |
| 13 | **Physical googly eyes**: [MIT Media Lab Eye Roller](https://www.media.mit.edu/projects/eye-roller/overview/) · [Adafruit HalloWing googly eye](https://learn.adafruit.com/hallowing-googly-eye.md?view=all) · [Teague Labs VR-mask googly eyes](https://medium.com/teague-labs/googley-eyes-for-vr-masks-5a1aa6ed422b) | Gravity and acceleration-driven pupils on hardware. Rare on the web, and the Eye Roller authors note that most digital "googly" effects don't simulate physics. |

### Common tropes, so we can avoid them (or subvert them on purpose)

1. **Two round white eyes with black pupils** (sclera radial gradient + pupil + specular dot), usually **side by side and the same size**.
2. **Pupil = offset toward the cursor**, clamped to a circle, smoothed with a per-frame lerp. Both eyes share one target, so there is no vergence.
3. **The face is a cute rounded mascot**: an animal, robot head, blob or yeti. When the object is a thing (Dovetail's printer), the eyes are simply **pasted onto a product photo**.
4. **Random blink loop**, with the same timing forever.
5. **Proximity reaction:** the character looks surprised or scared when the cursor gets close, or covers its eyes (the password trope).
6. **The hero is the mascot, centred, on a flat or dark background**, often next to a big headline.
7. **Retro skin = dither or ASCII/glyph background** (Dovetail), or a glossy 3D toy render (Spline, AI video).
8. **Interaction = only hover.** On touch devices it does nothing or a cheap idle loop.
9. **The eyes are the only physics in the scene.** Nothing else responds to the cursor.

**Implication for us:** looking at the cursor is table stakes and can't be the hook. Our differentiators should be **what the eyes are attached to**, **a stylisation nobody uses for mascots**, and **behaviour beyond following**, such as printing, reacting to gravity or tilt, or having an opinion.

---

## 2. Stylisation techniques other than ordered dithering or ASCII (TSL post-processing, WebGL 2-safe)

All of these are single-pass or two-pass full-screen effects over `pass(scene, camera)` (plus depth and normal MRT where noted), so they run on the WebGL 2 backend. Costs are rough, for 1080p on a mid laptop GPU.

### 2.1 Two-ink risograph: halftone, misregistration and paper grain

**How:**
1. Separate the scene into **two ink masks**. Simplest: map luminance to ink A (the dark tones) and a chosen hue band or material ID to ink B, or render two MRT channels per material.
2. Halftone each mask on its **own rotated grid** (e.g. 15° and 75°). The dot radius is ∝ √coverage, so the dot area tracks the tone. Anti-alias with `fwidth`.
3. **Misregistration:** offset ink B's UV by a small vector (1–3 px), static or drifting slowly. Overlaps then show a third colour.
4. **Composite subtractively:** `paper × (1 − a·(1 − inkA)) × (1 − b·(1 − inkB))`. This is multiply, never add.
5. Add **paper grain** (a tiling fibre and noise texture modulating ink density) and slight **ink starvation** (noise that skips dots in big solids).

**Looks good when:** you limit it to real riso colours (fluorescent pink + blue, or yellow + teal), keep the halftone coarse (6–10 px cells), and let the misregistration be visible but small.

**Cost:** low, about 0.3–0.6 ms.

**Pitfalls:**
- **Moiré** if the two grid angles are too close.
- **Shimmering dots** on moving objects, because the grid is screen-space. Keep the camera mostly still, or snap the grid to an object-space anchor.
- **Colour space:** do the separation in linear space and the composite in display space, consistently.

**Links:** [Codrops, *Digital meets Physical: Risograph Printing with WebGL*](https://tympanus.net/codrops/2024/06/27/digital-meets-physical-risograph-printing-with-webgl/) · [Maxime Heckel, *Shades of Halftone*](https://blog.maximeheckel.com/posts/shades-of-halftone/) · [Paper Design, retro CMYK halftone shader](https://paper.design/blog/retro-print-cmyk-halftone-shader) · [Codrops, risograph grain light effect in three.js](https://tympanus.net/codrops/?p=58657)

### 2.2 Cel shading with screen-space ink outlines

**How:**
- **Cel lighting** in the material (TSL `MeshToonNodeMaterial` or a custom one): quantise `N·L` into 2–3 bands with `smoothstep` over a narrow width (crisp but anti-aliased). Add a **rim** term `pow(1 − N·V, p)` gated by `N·L`, and an optional hard specular blob.
- **Outlines** as a post-process:
  - Render **depth + normals** (MRT).
  - Run a Sobel or Roberts cross on (a) linearised depth, with a threshold scaled by depth, and (b) the normals, with a threshold on the dot-product change.
  - Draw ink where either fires.
  - For crease lines that depth and normals miss (coplanar faces), use Shehata's **surface-ID** buffer.
- Vary **line width** with depth (thicker near the camera) and with a noise "pen pressure" term for a hand-drawn wobble.

**Looks good when:** the shadows are coloured (a hue shift, not black), there are just one or two bands, and the lines are thick and slightly uneven.

**Cost:** low to medium, about 0.5–1 ms (the extra MRT target plus a 3×3 kernel).

**Pitfalls:**
- **Depth thresholds** need scaling for scene size.
- **Thin geometry** produces double lines.
- Outlines **flicker** on silhouettes during motion if the threshold is too low.
- Transparent objects need special handling.

**Links:** [Omar Shehata, outlines as a post-process (three.js forum tutorial)](https://discourse.threejs.org/t/how-to-render-full-outlines-as-a-post-process-tutorial/22674) · [Omar Shehata, *Better outline rendering using surface IDs*](https://omar-shehata.medium.com/better-outline-rendering-using-surface-ids-with-webgl-e13cdab1fd94) · [Roystan, *Toon Shader Using Unity* (banding, rim, specular theory; GameDev.net mirror)](https://click.gamedev.net/tutorials/programming/graphics/toon-shader-using-unity-r5095) · [Red Blob Games, isometric outline rendering](https://www.redblobgames.com/x/1942-isometric/)

### 2.3 Hatching and linocut

**Hatching:**
- Use a **tonal art map**: a set of 4–6 stroke textures from light to dark, nested so darker tones *add* strokes to lighter ones.
- Pick and blend two adjacent levels by the shade value.
- **Object-space or triplanar UVs** keep strokes attached to the surface (screen-space strokes "swim"). Rotate the stroke direction along the light gradient or a curvature field for an engraving feel.

**Linocut or woodcut:**
- Threshold the shading into **2 tones** with a *noisy, warped* threshold, using flow-aligned noise stretched along the surface's principal direction. That gives gouge-like white carvings in the black areas.
- Add thick outlines (2.2) and a paper texture.

**Looks good when:** the strokes have direction (following form), the density steps are distinct, and the edges are crisp with slight ink bleed.

**Cost:** low, about 0.3–0.8 ms (texture lookups). The tonal art map textures are small and can be generated procedurally at startup.

**Pitfalls:**
- **Aliasing and moiré** in fine strokes at small scale. Use mipmapped tonal-art-map levels, as in the paper.
- **Popping** when a pixel switches levels. Blend two levels.
- **Shower-door effect** if the strokes live in screen space.

**Links:** [Praun, Hoppe, Webb, Finkelstein, *Real-Time Hatching* (SIGGRAPH 2001), project page](https://gfx.cs.princeton.edu/proj/hatching) · [paper PDF](https://gfx.cs.princeton.edu/proj/hatching/hatching.pdf) · [Hugues Hoppe's project page](https://hhoppe.com/proj/hatching/)

### 2.4 Paper cutout and layered papercraft

This is mostly a **modelling and lighting** look, finished with a light post-process.

**How:**
1. Build forms from **flat extruded slabs** (thin `ExtrudeGeometry` from 2D shapes) arranged in depth layers with real gaps.
2. Use **flat, matte, unlit-ish materials** with a subtle paper-fibre normal and albedo texture.
3. Use **one key light** that casts **soft contact shadows** between layers. This sells the effect: shadow maps with PCF, or a cheap per-layer blurred-silhouette drop shadow.
4. Add a **cut-edge highlight**: a thin lighter band on slab side faces, using a side-face material or a normal-based mask.
5. In post, apply a slight paper grain and optionally **wobble the cut edges** (noise displacement of the 2D outline before extrusion, so it is baked into the geometry).

**Looks good when:** the palette is limited (5–7 flat colours), layers are clearly separated, and parallax from the cursor (camera spring) reveals the gaps. The effect *is* the depth.

**Cost:** low on the shader side. Shadow maps are the main cost; keep one light and 1–2 K maps.

**Pitfalls:**
- It looks like plain low-poly unless the shadows between layers are strong.
- Shadow acne on thin slabs (tune the bias).
- Too many layers become noisy.

**Links:** [Blender Studio, *Papercraft Woods* devlog (why they used plain PBR plus scene design)](https://studio.blender.org/blog/devlog-papercraft-woods/) · [Game Developer, *Deep dive: how Paper Cut Mansion was made*](https://gamedeveloper.com/art/deep-dive-how-paper-cut-mansion-was-made) · [Scholars' Lab, gaps between paper layers strengthen depth](https://scholarslab.lib.virginia.edu/blog/beyond-paper-and-pencil/)

### 2.5 Kuwahara (painterly)

**How:**
- For each pixel, look at **4 (classic) or 8 (generalised) sectors** around it. Compute each sector's mean and variance, and output the mean of the **lowest-variance** sector.
- This smooths flat areas into paint-like patches while keeping edges.
- The **anisotropic** variant (Kyprianidis/Kang) orients and stretches the sectors along the local structure tensor, giving brush-stroke flow.
- Add a paper or canvas texture and slight colour quantisation for gouache.

**Looks good when:** the input has strong, clean lighting and saturated colour, with a radius of 4–8 px. Pair it with outlines (2.2) for an illustrated look.

**Cost:** **high**. The basic filter is O(r²) samples per pixel (a radius of 6 is about 169 taps). Run it at half resolution and upscale. The anisotropic variant needs an extra structure-tensor pass plus blur. Budget about 2–4 ms.

**Pitfalls:**
- **Blocky artefacts** with the classic 4-sector version (use 8 sectors with Gaussian weights).
- **Temporal shimmer** on moving or noisy inputs.
- Small details (like *pupils*) get erased. Render the eyes in an un-filtered layer on top.

**Links:** [Maxime Heckel, *On Crafting Painterly Shaders*](https://blog.maximeheckel.com/posts/on-crafting-painterly-shaders) · [Kuwahara filter (Wikipedia)](https://www.Wikipedia.org/wiki/Kuwahara_filter) · [Kyprianidis, Kang, Döllner, anisotropic Kuwahara, *Computer Graphics Forum* 2009 (PDF)](https://umsl.edu/~kangh/Papers/kang_cgf09.pdf) · [Blender Kuwahara node docs](https://docs.blender.org/manual/en/dev/compositing/types/creative/kuwahara.html)

### Quick comparison

| Style | Cost | Distinctiveness for a mascot hero | Risk |
|---|---|---|---|
| Two-ink riso | low | **high**: rare in 3D heroes, very "print" | moiré, dot shimmer |
| Cel + outlines | low–med | medium: common in games, rarer on the web | line flicker, threshold tuning |
| Hatching / linocut | low | **high**: engraving or linocut mascots are almost unseen | stroke aliasing, popping |
| Paper cutout | low (plus shadows) | high, if the layering is real | reads as low-poly without shadows |
| Kuwahara | **high** | medium–high | erases small features, needs half resolution |

---

## 3. White space: combinations nobody seems to do

1. **Riso-printed machine that prints itself.** A two-ink riso post-process on a cel-lit 3D office machine, where the **printouts are the same riso plates**. Each sheet it feeds out shows the scene from *its* point of view (a render-to-texture of the viewer's side, halftoned and misregistered), so the machine literally prints a riso poster of you and the room.
   - **Why it's new:** riso is used for flat illustrations and type, almost never as a live 3D post-process, and never with diegetic output.
   - **Eyes:** they become **two different ink plates** (one pink, one blue), and the misregistration is tied to the googly physics: when the machine jolts, the plates slip apart.
2. **Linocut creature with physical googly eyes.** The whole scene is carved in black and white (hatching or linocut), *except* the googly eyes. Those are rendered as **real-looking glossy plastic** (a physical material with clearcoat, unstyled, in a separate layer).
   - **Why it's new:** the clash between "woodcut print" and "craft-store googly eye stuck on top" is a joke nobody makes. It also solves the "cute mascot" trope: it reads as a carved print someone vandalised with googly eyes.
   - **Physics:** gravity and tilt-driven pupils (ζ ≈ 0.2) sell the stuck-on plastic.
3. **Papercraft diorama with eyes on a different layer from the face.** A paper-cutout scene, such as a shelf of office supplies (stapler, tape dispenser, printer) cut from coloured card in depth layers. **Eyes drift between layers**: they are separate paper discs on tiny springs that lag and parallax *independently* of the object they belong to, so as the cursor moves they peel and flutter like loose paper.
   - **Why it's new:** paper parallax is common in 2D, and eyes-follow is common, but combining them (eyes as physical paper parts with their own depth, shadow and spring) isn't.
   - **Second hook:** several objects watch the cursor *in turn* (attention passing between them), instead of every eye tracking at once.

**Researcher's pick:** **#1, riso plus self-printing**. It reuses our existing paper-feed and googly physics, has a strong print identity that is far from Dovetail's dither and glyphs, and is cheap (about 1 ms of post-processing on WebGL 2).
