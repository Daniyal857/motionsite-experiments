# Cosine palettes in TSL (`hello-tsl`)

M0 demo experiment: proves the pipeline (WebGPU → WebGL 2 fallback, TSL, GSAP, test hooks).

## Theory
A palette is a function from a number `t` to a colour. Inigo Quilez's cosine palette:

```
color(t) = a + b · cos(2π (c·t + d))
```

- `a`: mid colour (bias); `b`: contrast (amplitude per channel);
- `c`: oscillations per channel as t goes 0→1; `d`: per-channel phase, which creates the hue shifts.

Cosine is smooth and periodic, so every `t` maps to a band-free colour, at the cost of one `cos` per channel.

Here `t = 1.6·|p| − 0.12·time + ripple`, where `p` is the aspect-corrected pixel position and `ripple` is a product of two sines. GSAP blends between two `(a, b, c, d)` sets through a uniform.

TSL (three.js Shading Language) builds a node graph from JavaScript; three.js compiles it to WGSL (WebGPU) or GLSL (WebGL 2).

## References
- Inigo Quilez, *Palettes*: https://iquilezles.org/articles/palettes/
- three.js TSL wiki: https://github.com/mrdoob/three.js/wiki/Three.js-Shading-Language

## Hooks
`?webgl` · `?nogl` · `?freeze` · `?t=2` · `?motion=reduce`
