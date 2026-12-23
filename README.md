# Motionsite Experiments

The owner's side-project lab for motion and real-time graphics:
- animation (GSAP, scroll and timeline choreography, procedural motion);
- the theory behind it: shaders, rendering techniques, maths, write-ups;
- WebGL and WebGPU (TSL / WGSL);
- three.js.

Each experiment lives in its own folder and ships through its own branch and pull request. A gallery page links them all.

Separate from the Rainy Forest project: its own repo, its own agent team (tag `motionsite-experiments`) and its own PRs.

- Team and working agreements: [docs/TEAM.md](docs/TEAM.md)
- How the Lead agent runs the team: [docs/LEAD_AGENT_PLAYBOOK.md](docs/LEAD_AGENT_PLAYBOOK.md)

## Run it
```
npm install
npm run dev          # http://localhost:5173
npm run build && npm run smoke   # headless smoke test (WebGL 2 fallback)
```

## Add an experiment
Create `experiments/<slug>/` with `index.html`, `main.js`, `meta.json` (title, summary, tags, date) and `README.md` (the theory). Vite picks it up as a page and the gallery lists it. Use `src/lab/` for the renderer, clock, chrome and hooks.

## Test hooks
| Param | Effect |
|-------|--------|
| `?webgl` | force the WebGL 2 backend |
| `?nogl` | simulate no WebGL/WebGPU (graceful message) |
| `?freeze` | fixed 1/60 s timestep, seeded randomness (`?seed=n`) |
| `?t=2` | render at t = 2 s and hold; GSAP timelines are seeked from the same clock |
| `?motion=reduce` | force the reduced-motion path |

`window.__lab` exposes `ready` (Promise), `backend` (`webgpu` / `webgl2` / `none`), `frame(n)`, `fps()`; `<html data-lab-ready="1">` is set once the first frame is drawn.

Roadmap: [ROADMAP.md](ROADMAP.md)
