# Concept: Light Harp (`light-harp`)

**Pitch:** a real website hero you can play. Gold filaments of light rise in a fan behind a quiet headline. Brush across them and each one bends, flares and rings like a harp string. Sweep fast and the whole fan answers in a glissando.

**Goals:** a first second that works as a muted X video, and a hero a web team can picture on a real product page. Elegant, not toy-like.

**Reference, for inspiration only:** raycast.com hero. We take none of its identity (see §1.4): not the arrangement, palette, edge treatment, headline or motion.

---

## 1. String arrangement

### 1.1 The idea: a harp, not bars

- The strings are **thin, near-vertical filaments fanned from a vanishing point below the viewport**, the way a harp or lyre's strings converge toward the soundboard.
- Their **tops end on a curved arch** (the harp's "neck"): high in the centre, lower toward the sides.
- So the composition is a **luminous arch rising from the bottom edge**, with the headline sitting inside the arch: symmetrical, calm, architectural.

### 1.2 Geometry

Each string *i* is a straight line (at rest) from the bottom edge toward the vanishing point **VP**, cut at the bottom of the viewport and at the arch.

- Fan angles are evenly spaced between ±θmax (measured from vertical).
- Arch: an ellipse through the centre-top point and the two side-top points. Each string ends where it meets the ellipse.
- At rest, every string bows **very slightly outward**: the midpoint offset is 0.6 % of its length, away from the centre. This gives an organic, strung-under-tension look instead of ruler-straight lines.
- Strings start **at the bottom edge** (they run off the page, so the light "comes from below").

| Viewport | Strings | VP (x, y as % of viewport) | θmax | Arch top (centre) | Arch side-top (outermost strings) | Bottom spacing (centre) |
|---|---|---|---|---|---|---|
| **1440×900** | **21** | (50 %, 150 %) | 34° | y = **14 %** (126 px) | y = 46 % | ≈ 52 px |
| **390×664** | **13** | (50 %, 128 %) | 26° | y = **16 %** (106 px) | y = 50 % | ≈ 30 px |
| **844×390** | **17** | (50 %, 175 %) | 40° | y = **15 %** (58 px), under the 56 px bar | y = 52 % | ≈ 50 px |

- Rule for other sizes: string count = clamp(round(viewport width / 68) | 1, 11, 25), always odd so there's a centre string.
- θmax and the VP interpolate between the three rows by aspect ratio.
- Strings never pass under the top bar: the arch top is always ≥ 56 px + 2 px.
- **Free zone for the headline:** the strings run behind the headline (that's the point), but the shader attenuates them there (§4.3).

### 1.3 Interaction geometry

- The pointer **plucks a string when it crosses it**, at the crossing point. The crossing parameter u ∈ [0, 1] runs along the string from bottom to top.
- Strings bend **perpendicular to themselves**, within the fan plane.
- Each string's crossing test is against its *current* (bent) position, so a string you just plucked can be caught again mid-swing.

### 1.4 Why it isn't Raycast's

| Axis | Raycast hero | Light Harp |
|---|---|---|
| Arrangement | a few **large, wide diagonal bars**, parallel | **21 thin filaments, near-vertical, fanned** from a point below the page, tops on an **arch** |
| Symmetry | asymmetric diagonal composition | mirror-symmetric arch: a harp/lyre silhouette |
| Palette | **red** bars on near-black | **warm gold** filaments on **midnight navy** (option A), or mint/violet (option B). No red |
| Edge | **film-grain dissolve** on the bar edges, thin blue fringe | **smooth Gaussian glow plus a prismatic split** (gold core, cyan and rose fringes) whose separation grows with energy. Grain only as invisible anti-banding dither |
| Motion | ambient drift and dissolve | **string physics**: standing waves, sympathetic resonance, a glissando flare. It's played, not watched |
| Headline | brand line, centred white | our own line (§4), centred inside the arch |

---

## 2. Palette (two options; ★ = my pick)

### ★ Option A: "Gold leaf at midnight"

Gold strings say "instrument". Midnight navy (not black) makes the gold read warm and expensive. A cyan/rose fringe on opposite sides gives the prism.

| Role | Hex | Notes |
|---|---|---|
| Background top → bottom | `#060913` → `#0B1024` | vertical gradient, slightly lifted at the bottom where the light "comes from" |
| Bottom glow (source) | `#1A1F3D` at 60 %, radial, centred on the VP's projection on the bottom edge, radius 70 % of the width | the soundboard glow |
| String core, **resting** | `#FFD9A0` at **55 %** | warm pale gold |
| String body glow, resting | `#FFB547` at **18 %** | |
| Fringe, cool side (toward the centre) | `#6FE7FF` | thin cyan |
| Fringe, warm side (outward) | `#FF7A9C` | thin rose |
| String core, **struck** (peak) | `#FFF6E5` at **100 %** | near-white gold |
| Body glow, struck | `#FFB547` → `#FF9E3D` at **45 %** | |
| Arch sparkle (tops on a big sweep) | `#FFF6E5` | |
| Headline | `#F7F4EE` | 18.1:1 on the background |
| Subline | `#B9BCCB` | 10.5:1 on the background |
| CTA | fill `#FFC46B`, text `#060913` | 12.7:1 |
| Focus ring | `#6FE7FF` 2 px | |

### Option B: "Glasshouse"

Cooler and more "tech". It matches the lab accent but is less distinctive on X, where cyan and mint heroes are common.

| Role | Hex |
|---|---|
| Background top → bottom | `#0A0B0F` → `#0E1117` |
| Bottom glow | `#13202A` at 60 % |
| Core resting / struck | `#C9FFEA` at 55 % → `#F2FFF9` at 100 % |
| Body glow resting / struck | `#7CF2C8` at 18 % → 45 % |
| Fringes | violet `#9B7BFF` (toward the centre), sky `#7FC8FF` (outward) |
| Headline / subline | `#F2F5F4` / `#A9B3B0` |
| CTA | fill `#7CF2C8`, text `#0A0B0F` |

**Why A:** gold on navy is rare in dev-tool heroes (most are purple, blue or red on black), it reads as "harp" without a single word, and it photographs and compresses well on X (warm highlights survive video compression better than saturated reds and blues).

---

*(Sections 3–7 follow in the next commit.)*
