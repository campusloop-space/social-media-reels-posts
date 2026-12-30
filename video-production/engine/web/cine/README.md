# Film engine (`cine/`)

The engine of the CampusLoop Original "Daksha": anime people in a real 3D world, drawn by three.js 0.169 on CPUs (no GPU), 1080 x 1920.
Every picture is a pure function of the time `t`: frames are drawn out of order on 20 machines. No `Math.random`, no clock, no state kept between frames.

An episode is `reels/<name>/scene.js`:

```js
import { film } from '/cine/film.js';
export async function build(ctx) {
  const F = await film(ctx, { hour: 22 });
  const jungle = F.own(await clearing(F)), prince = F.own(await person(F, 'prince')), bird = F.own(await parrot(F));
  F.shot(0, F.T('n2'), (t, k, age) => { F.on(jungle); jungle.at(t); prince.at(t, { x: 0, z: 1, yaw: 3.1, pose: 'kneel', face: 'worried', look: bird.eye }); bird.at(t, {...}); F.focus(F.V(0, 0, 0), 5); F.cam(t, [0, 1.2, 4], [0, 0.8, 0], { fov: 38 }); return { exposure: 1.1 }; });
  return F.done();
}
```

| File | Owner | What it gives |
|---|---|---|
| `film.js` | stage | `film(ctx, {hour})` with `T, end, part, saying` (times of spoken lines), `own, on` (things are hidden before every frame; `at()` or `on()` shows them), `shot(a, b, fn)`, `cam(t, from, look, {fov, roll, hand, focus})`, `sky({hour, moon, clouds, stars, aurora, tint})`, `fog({density, height, color, rays})`, `lamp(i, pos, k, color, reach)` (four), `focus(point, size)` (soft shadows are sharpest there), `done()`. A shot returns the look: `{exposure, bloom, sat, tint, vig, flash, dark, ab, dof, grain}` |
| `nature.js` | nature | ground with displacement, procedural textures, trees, ferns, grass, flowers, vines, rocks (instanced, alpha-cut, moving in the wind), water with reflection, fireflies, leaves, rain; ready places `clearing(F)`, `jungle(F)`, `lake(F)`, `edge(F)` |
| `people.js` | cast | `person(F, name)`: `at(t, {x, y, z, yaw, pose, face, look, say, walk, glow, wind})`, `root`, `head()`, `hand('left')` |
| `beings.js` | beings | `parrot(F)`, `crystalBird(F)`, `scout(F)`, magic: `tears, feather, portal, trail, cracks, burst` |
| `places.js` | beings | `room(F)`, `campus(F)`, `rooftop(F)`, `veloria(F)`, `palace(F)` |

Everything returns an object with `root` (or `g`) and `at(t, options)`. `at()` makes it visible.

Budget of one picture: 350k triangles with shadows, 150 draw calls, one shadow map (2048), textures of 1024 at most, one half-size reflection only where water is seen. Prefer instancing and shaders to geometry.
