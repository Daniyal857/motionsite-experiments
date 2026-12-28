# Motionsite Experiments

**The site has moved to https://daniyal857.github.io/lab/** ([repository](https://github.com/Daniyal857/lab)). This repository now only forwards the old addresses.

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
npm run test:e2e                 # build + Playwright harness (see docs/qa/README.md)
npm run size                     # JS bundle budget (after a build)
```

## Add an experiment
Create `experiments/<slug>/` with `index.html`, `main.js`, `meta.json` (title, summary, tags, date) and `README.md` (the theory). Vite picks it up as a page and the gallery lists it. Use `src/lab/` for the renderer, clock, chrome and hooks.

## Test hooks
| Param | Effect |
|-------|--------|
| `?webgl` | force the WebGL 2 backend |
| `?webgpu` | require WebGPU; fail (`data-lab-ready="error"`) instead of falling back |
| `?nogl` | simulate no WebGL/WebGPU (graceful message) |
| `?freeze` | fixed 1/60 s timestep, seeded randomness (`?seed=n`) |
| `?t=2` | render at t = 2 s and hold; GSAP timelines are seeked from the same clock |
| `?motion=reduce` | force the reduced-motion path |

`window.__lab` (contract 1) exposes `ready` (Promise), `backend` (`webgpu` / `webgl2` / `none`), `backendReason`, `reducedMotion`, `errors[]` (shader/GPU errors, uncaught exceptions), `frame(n)`, `seek(t)`, `fps()`, `stats()` (draw calls, triangles, geometries, textures of the last frame).

`<html data-lab-ready>` is `1` once the first frame is presented, `fallback` when the no-GL message is shown, `error` when initialisation failed. Under `?freeze` the pixel ratio is fixed to 1. The experiment's WebGL canvas carries `data-lab-canvas` (pages may add their own 2D canvases).

The gallery manifest is the set of `experiments/*/meta.json` files (readable from Node with `fs`, so the test harness discovers experiments synchronously). An optional `qa` block (`times`, `maxDiffPixelRatio`, `skip` + `reason`) tunes per-experiment checks.

Roadmap: [ROADMAP.md](ROADMAP.md)
