# motionsites.ai references: what it is, how the havenorbi preview is made, and ideas for us

_Researcher · timebox 20 min · 2026-12-24._

**Scope:** only **public** pages were read. No sign-up, no login, and no paywalled prompt or HTML. Nothing was taken around the paywall. The public page data for the template contains only metadata (title, tags, summary, poster and video URLs), **not** the prompt or code, and I did not look for those. Nothing from the site (images, video, text) is committed here. Our experiments must use **original art**.

**Sources:** I fetched `motionsites.ai/`, `/design/havenorbi`, `/unlimited` (pricing), `/terms`, `/about`, `/templates/free`, `/3d-websites` and the template's OG image directly. **The preview video's host (`*.r2.dev`) and the image proxy were not reachable** from this session, so I could not inspect video frames or metadata. The other links below were confirmed through web search only.

---

## 1. What motionsites.ai is

- **A marketplace for AI website prompts and templates.** You browse a design, copy its **prompt** (and, for paid items, the **source code**), and paste it into an AI builder. The site names Lovable, Cursor, Bolt, Claude, v0 and Replit.
- **What else it sells:**
  - "Sections", dashboards, **animated video backgrounds** and a "3D websites" category;
  - "MotionSites Studio", a customiser at `studio.motionsites.ai`;
  - an **MCP server** for Claude;
  - an "Academy".
- **Who runs it:** a sole trader, per the site footer and About page. The About page claims 190K+ users, 900+ templates and 3,700+ GitHub stars as of 18 Dec 2026. These are the site's own claims, unverified.
- **Stack observed:** a React SSR app with a TanStack-Router-style route manifest, Vite-hashed `/assets/*.js` and Tailwind classes. Preview media sits on Cloudflare R2 (`*.r2.dev`), and images go through an image proxy on `images.higgs.ai` that resizes to WebP from CloudFront URLs.

### Free vs paid (as shown on public pages, 2026-12-24)

| Tier | Price shown | What the page lists |
|---|---|---|
| **Free templates** | $0, "no plan needed" | `/templates/free` lists ~150 designs "made as AI prompts with their full code". |
| **Prompt packs** | $49 (2, 5 or 10 prompt downloads) | One-off use, no commitment. |
| **3 Months** | $129 every 3 months | Fair use: 3 prompt copies per day, source code, apps, animated backgrounds, sections, 40+ Lovable templates, MCP, "for personal & client work". |
| **Yearly** | $279 per year | "Unlimited prompts", the same list plus $10 Studio credits. |
| **Lifetime** | $399 (struck-through $759), one-time | The same plus lifetime updates and early access. |

**havenorbi itself:** "License: **Premium**", "Includes: **Prompt, HTML code**", category 3D, tags *astronaut, cartoon character, 3d, blue*. So the prompt and code are paid; only the preview is public.

### Licence terms (paraphrased from `/terms`, "last updated November 22, 2026")

- **Allowed:** copy prompt text and source code into **your own projects**, modify them, and publish or **sell the websites and apps you build**. "Websites and apps you build with our prompts are yours."
- **Not allowed:**
  - resell, redistribute or share the **prompt text or source code itself**;
  - republish the library;
  - share accounts;
  - scrape, bulk-automate or **bypass paywalls or access controls**.
- **IP:** the site, library, text, **video backgrounds**, design and branding are owned by MotionSites. The licence above is the only permission granted.
- **For us:** we have no plan and need none. We take **techniques only** from public previews, make our own art, and never copy their media or text.

---

## 2. havenorbi: what the public preview shows, and how it is probably made

**What it is (from the summary and OG image):** a portfolio hero for a fictional designer.
- **Character:** a chunky, toy-like **red-orange creature in a white astronaut suit**, with big glossy cartoon eyes and two buck teeth, inside a **clear glass helmet**.
- **Setting:** a night-time alien planet with navy hills, **glowing glass-bubble plants** and jellyfish-like flora in neon blue and violet, a starfield with **shooting-star streaks** and sparkle glyphs.
- **Type:** a **huge condensed white display headline** placed *behind* the character, so the helmet overlaps the letters. Small mono-ish "// …" labels and a minimal nav complete the layout.

**Evidence of technique:**
1. **The hero is a pre-rendered video, not real-time 3D.** The page markup has a `<video>` with `autoPlay loop muted playsInline preload="metadata"`, pointing at an MP4 on R2 (a full-size file plus a `-720` variant). It sits over a same-sized `<img>` **poster**, and the two cross-fade (opacity transition) once the video can play. The JSON-LD declares a `VideoObject` with that `contentUrl`.
2. **No real-time 3D runtime on the template page.** Its HTML references no Spline, three.js, Rive, WebGL or `.glb`/`.splinecode`/`.riv` assets. (A `threeD-*.js` chunk is the site's "3D" *category* page; I did not inspect it further.)
3. **The art reads as offline-rendered or AI-generated.** I see path-traced cues: soft GI, refraction and caustic-like highlights in the glass bubbles and helmet, shallow depth of field, a bloom halo on the emissive flora and a subsurface-like glow in the red skin. The image filenames carry an `hf_<date>_<time>_<uuid>` pattern served via `images.higgs.ai`, which **suggests (unconfirmed)** an AI image/video generation service. I could not verify the service or the generation method. The site's own marketing describes "cinematic video backgrounds" made with AI.
4. **Motion and interaction:** these could not be verified without playing the video (host blocked). From the static frame, the motion is presumably a short **looping clip** (character idle, drifting particles and shooting stars). Any **interaction** would be in the paid HTML, so I made no claims and did not look.

**Lesson:** the "wow" here is mostly **art direction plus a looping video plus big type layered with depth**. Rebuilding it in **real time** is exactly where our lab adds value: real cursor parallax, reactive glow and lighting, no 10–40 MB video, and resolution independence.

---

## 3. Experiment ideas that teach these techniques with original art

### 3.1 "Pocket planet buddy": a stylised 3D character on a glowing planet with cursor parallax *(recommended)*

**Pitch:** our own toy-like character (not an astronaut: say, a round lantern-bot or a moss creature) stands on a tiny planet. The cursor tilts the camera with springy parallax, the eyes track the pointer (reusing the googly-machine eye code), and bioluminescent flora brightens near the cursor.

**Theory:**
- **Toy look:**
  - Use `MeshPhysicalNodeMaterial` with `clearcoat` for the glossy vinyl shell and `sheen` for the soft fabric suit.
  - A **wrap-lighting** term (`(N·L + w)/(1 + w)`) fakes subsurface glow in the skin.
  - The helmet is a thin shell with `transmission` and `ior ≈ 1.5`. Transmission costs an extra scene pass, so use it on one object only.
- **Planet atmosphere:** a slightly larger back-face sphere with a **Fresnel rim** `pow(1 − N·V, p)` in additive blend. This is the classic cheap atmosphere glow.
- **Glow:** a TSL **bloom** node on emissive materials, with a threshold so only flora and stars bloom.
- **Cursor parallax:** move the camera on a small arc (yaw/pitch ±4–6°) driven by a **critically damped spring** toward the pointer. Background layers (stars, distant hills) can be separate depth planes, so their parallax naturally scales with 1/z.
- **Budget:** one hero mesh, ≤50 draw calls, bloom at half resolution, DPR cap 1.5.

**Stack:** three.js `WebGPURenderer` with TSL. All of this runs on the WebGL 2 fallback, though transmission is costlier there.

**Links:** [three.js MeshPhysicalMaterial docs](https://threejs.org/docs/pages/MeshPhysicalMaterial.html) · [MeshPhysicalNodeMaterial docs](https://threejs.org/docs/pages/MeshPhysicalNodeMaterial.html.md) · [three.js BloomNode docs](https://threejs.org/docs/pages/BloomNode.html) · [three.js manual, post-processing with WebGPURenderer](https://threejs.org/manual/en/webgpu-postprocessing.html) · [Codrops, transparent glass and plastic in three.js](https://tympanus.net/codrops/2021/10/27/creating-the-effect-of-transparent-glass-and-plastic-in-three-js/)

### 3.2 "Type sandwich": a giant headline behind a 3D subject, with depth-correct overlap

**Pitch:** a huge display word sits **between** layers: behind the character but in front of the sky. As the cursor moves, layers shift by depth, so the overlap changes and the word reads as part of the scene.

**Theory:**
- **Option A (DOM):** keep the headline in the DOM for accessibility and SEO. Render the scene twice into two transparent canvases (background layer and foreground character) stacked around the H1. This needs layer masks per camera (`camera.layers`).
- **Option B (in-scene):** render the word as an **SDF text plane** inside the scene at a chosen depth, so the depth buffer handles occlusion. It has one canvas, but the text stays accessible only via a visually hidden H1.
- **Parallax:** a layer's screen shift for a camera offset `d` is ∝ `d/z`. Choose layer depths so that the word moves about half as much as the character.

**Stack:** three.js (A or B), plus GSAP for the intro (the word slides up behind the character).

**Links:** [three.js TSL docs](https://threejs.org/docs/pages/TSL.html) · [three.js manual, WebGPURenderer](https://threejs.org/manual/en/webgpurenderer.html)

### 3.3 Bioluminescent glass garden: instanced bubbles and flora with iridescence and sway

**Pitch:** hundreds of glass bubbles on stalks and jelly-like plants sway in a breeze, refract the sky and pulse with soft neon light. The cursor acts as a "wind source".

**Theory:**
- **Instancing:** an `InstancedMesh` with per-instance phase and height. **Vertex sway** in TSL is `offset = A·h²·sin(ωt + φ + k·x)` (the h² keeps roots fixed), plus a cursor wind term with radial falloff.
- **Glass:**
  - Real transmission on hundreds of instances is too expensive. Fake it with a **Fresnel-weighted environment reflection** plus a **screen-space refraction** sample (the scene colour texture offset by the normal).
  - Add **thin-film iridescence**, a hue shift as a function of view angle, for the soap-bubble rim.
- **Pulses:** emissive intensity driven by a travelling wave across the garden (a `sin(t − distance)` ripple from a tap point), so the bloom picks it up.

**Stack:** TSL. Runs on WebGL 2.

**Links:** [three.js MeshPhysicalMaterial docs (iridescence and transmission parameters)](https://threejs.org/docs/pages/MeshPhysicalMaterial.html) · [three.js BloomNode docs](https://threejs.org/docs/pages/BloomNode.html) · [three.js TSL docs](https://threejs.org/docs/pages/TSL.html)

### 3.4 Starfield with shooting stars: a cheap, reusable GPU background

**Pitch:** a deep, twinkling starfield with occasional streaking meteors and sparkle glyphs. It is a drop-in background for every space-themed piece.

**Theory:**
- **Stars:** points with per-star magnitude drawn from a power law (many faint, few bright). **Twinkle** is a per-star noise on brightness. Size attenuation is clamped so stars never exceed ~3 px.
- **Meteors:** a pool of N line-quads. Each is a ray with a head position `p(t) = p₀ + v·t` and a tail fading over its length, alpha = `smoothstep` over the life `t ∈ [0, T]`. Respawn at a Poisson rate (e.g. 1 per 4–8 s).
- **Sparkle glyphs:** 4-point star sprites with a scale pulse.
- **Parallax:** stars live at depths, so 3.1's camera spring gives free depth cues.

**Stack:** TSL. A compute version is optional; the vertex shader is enough. Runs on WebGL 2.

**Links:** [three.js TSL docs](https://threejs.org/docs/pages/TSL.html) · [three.js manual, WebGPURenderer](https://threejs.org/manual/en/webgpurenderer.html)

### 3.5 Explainer: "video hero vs real-time hero"

**Pitch:** a side-by-side page. The left half is a **pre-rendered loop of our own 3.1 scene** (exported to MP4/WebM), as a poster and video cross-fade, optionally scroll-scrubbed. The right half is the live real-time scene. Live counters show bytes downloaded, decode and GPU time, and interactivity.

**Theory:**
- **Video heroes** are the poster-to-`<video>` cross-fade pattern seen in havenorbi.
- **Scroll scrubbing** sets `currentTime` from scroll. Seeking snaps to **keyframes**, so smooth scrubbing needs a short GOP (`-g`/`-keyint_min`) or all-intra encoding, which is much larger. Provide MP4 and WebM.
- **WebCodecs** is the advanced path for scrubbing.
- **Trade-offs:** video gives perfect offline lighting and no GPU risk, but has a big payload, a fixed resolution and no interaction. Real time is the reverse.

**Stack:** plain JS + GSAP ScrollTrigger + three.js.

**Links:** [muffinman.io, scrubbing videos with JavaScript](https://muffinman.io/blog/scrubbing-videos-using-javascript/) · [scroll-scrubbed video stutter fix (keyframes)](https://www.hontran.dev/blog/scroll-scrubbed-video-stutters-fix) · [scrolly-video (npm)](https://npmjs.com/package/scrolly-video) · [MDN, View Transition API (for the cross-fade alternative)](https://developer.mozilla.org/docs/Web/API/View_Transition_API)

### Ranking

1. **3.1** is the headline experiment. It combines physical materials, Fresnel atmosphere, bloom and spring parallax, and reuses the googly-machine eyes.
2. **3.4** is a small, reusable background that 3.1 needs anyway. Build it first, as a warm-up.
3. **3.2** is the typographic layering that makes the reference feel "designed". Fold it into 3.1's page.

3.3 and 3.5 are follow-ups: 3.3 when we want an instancing and shading study, 3.5 when we want a write-up piece.

## Open questions

- **Character design:** we need an **original** character brief from the Designer: silhouette, palette and material, and explicitly *not* a red astronaut with buck teeth.
- **Media hosts:** should the video host `*.r2.dev` be allowed, so I can check the preview's length, loop and motion? It isn't needed for our build.
