# Physics guide

Read this before any scene where something runs, jumps, falls, is thrown, hits or gets hit, or where two things are compared by speed, height, distance or force.

Files: `assets/physics/physics.js` (module), `assets/template-physics.html` (run / jump / slap duel with two placeholder animals), `scripts/physics-test.mjs` (31 checks against textbook answers; takes a few seconds). Engine: Rapier 0.21, bundled in `assets/vendor/rapier/`, Apache-2.0.

## Two layers

| What moves | Use | Why |
|---|---|---|
| An animal or person moving by its own muscles: run, jump, swing of a limb or tail | closed-form `sprint`, `jump`, `swing`, `footCycle` | the engine has no muscles; these take the measured speed or height as input and obey the equations exactly |
| Anything passive: the target, a dummy, crates, balls, debris | `createSim` (rigid bodies) | falls, slides, topples and collides by itself |

They meet in `strike()`: the limb arrives with a known speed and effective mass, Newton's impact law gives the impulse, and the engine takes over the target.

## Workflow

1. `cp <skill>/assets/template-physics.html scene.html` and edit the `DUEL`, `TARGET`, `TESTS`, `WARP` block at the top. The template's numbers are examples, not data.
2. Find a source for every number that will be on screen (next section). Write them in the script with links.
3. Build the bodies, call `sim.bake()` once before `window.__ready`, then only `sim.apply(s)` / `sim.state(body, s)` inside `renderFrame`.
4. Stills at the moment before contact, at contact, 0.1 s after, and at rest. Then a draft, then the final. Chunked renders (`--start/--end`) match because the bake is deterministic; `window.PHYSICS.hash` must be equal in every chunk.

## Numbers on screen: honesty rules

- Show measured values from a source, or values computed from them. If a value is computed, say so in the script ("by our calculation").
- **Never invent an animal's bite, slap or kick force.** Pages such as "a bear swipe is 2,000 psi" contradict one another and cite no measurement. No measurement found means: drop that animal or say it has not been measured.
- **Peak force (N) does not come out of the simulation.** A rigid body stops in zero time, so only impulse (N s), speed, energy and distance are meaningful. Use `f.meanForce(impulse, contactTime)` only with a sourced contact time.
- `mass` in `strike()` is the *effective* mass of the limb, not of the animal. State the source or say it is an assumption.
- Do not call the clip a "scientific simulation". It is an animation that obeys the equations below, with stylised animals.
- Real blows look smaller than in films. A 70 kg dummy given the largest horse-kick impulse in the study below (131 N s) leaves at 1.9 m/s and simply falls over. That surprise is good content; do not exaggerate it away.
- Comparisons must be fair: same target, same start line, same slow-motion rate for both, and the slow-motion factor written on screen (`WARP.x.rate(t)`).

## API

SI units: m, s, kg, N. +y is up. Angles in degrees for `jump`, radians elsewhere.

```js
import { createSim, sprint, jump, swing, footCycle, timeWarp, toGeometry, f, G, AIR, WATER, SEA } from '/physics/physics.js';

const run = sprint({ vmax: 25.9, tau: 2, start: 0.5, hold: 20, cruise: 4, decay: 5 });
run.x(t); run.v(t); run.timeAt(100); run.a0;        // distance, speed, finish time, first acceleration

const j = jump({ height: 1.74, angle: 90, t0: 1, push: 0.15 });  // height = rise of the centre of mass after take-off
j.at(t);                                            // { x, y, vx, vy, phase: stand|crouch|push|air|land }
j.speed; j.airTime; j.apex; j.distance; j.groundForce; // groundForce in body weights

const arm = swing({ radius: 0.7, speed: 12, hit: 1, after: hit.limbAfter }); arm.angle(t); arm.tipSpeed(t); // 0 rad at contact

const sim = await createSim({ duration: 6 });       // options: hz 480, gravity 9.81, fluid AIR|WATER|SEA, surfaceY
sim.addFloor();                                     // also sim.addStatic({ shape, pos, rot })
const ball = sim.addBody({ name, shape: { ball: 0.11 }, mass: 0.43, pos, vel, friction: 0.5, restitution: 0.8, cd: 0.25, mesh });
const dummy = sim.addDummy({ pos: [0, 0, 0], mass: 70, height: 1.75, holdUntil: 1 }); // 13 jointed parts in dummy.all
const hit = sim.strike({ target: dummy.chest, t: 1, mass: 7, speed: 12, dir: [0, 0, -1], point: [0, 1.25, 0.145] });
sim.push({ target, t, impulse: 131, dir, point });  // when the source gives the impulse itself
sim.at(t, fn); sim.during(t0, t1, fn);              // own events and forces
sim.bake();
sim.apply(s); sim.state(ball, s); sim.com(dummy.all, s); sim.peak(ball); sim.travel(ball); sim.hash();
hit.impulse; hit.limbAfter; hit.targetSpeed;        // filled in by bake()
sim.impacts;                                        // [{ t, a, b, speed }] every contact: place the sound effects here

const warp = timeWarp([[0, 1], [0.96, 0.08], [2.5, 1]]); // [video time, rate]; warp.map(t) -> physical time, warp.rate(t)
```

- Shapes use full sizes, like the three.js geometry: `ball: r`, `box: [w, h, d]`, `capsule: [r, length]`, `cylinder: [r, h]`, `cone: [r, h]`, `hull: Float32Array`. `toGeometry(THREE, shape)` gives the matching mesh.
- Friction and restitution multiply; floors are 1, so a body's `friction` is its coefficient against the ground.
- `cd: 'sphere'` picks the drag coefficient from the Reynolds number; needed for insects, where air matters a lot. Set `cd` for anything light or fast: a flea-size ball at 1.9 m/s reaches 0.150 m with air and 0.184 m without.
- In water give `fluid: SEA`, `cd`, `area`, `volume` and `addedMass: 0.5`. Buoyancy is then automatic.
- `f` has the formulas: `jumpSpeed`, `airTime`, `minSpeedForRange`, `slideDistance`, `energy`, `terminalSpeed`, `reynolds`, `kmh`...
- Sound: pair every audible hit with `sim.impacts` or the strike time, mapped back to video time.

## Limits

- Bodies are rigid: no bruises, bending, splashes, waves or cloth. Draw a splash as an effect and do not claim it is computed.
- Muscles, balance and gaits are animation. Speed and foot contact are right; joint loads are not.
- Contacts between objects smaller than about 1 cm are unreliable. Use free flight for insects, or build them enlarged and say so.
- Dummy joints approximate a crash-test dummy. Speeds and momentum are right; the exact pose at rest is only plausible.

## Sourced animal figures

Checked on 2026-12-31. Reopen the link before using a figure as a headline.

| Event | Animal | Figure | Source |
|---|---|---|---|
| Run | Cheetah, wild, GPS collar | 25.9 m/s (93 km/h) top; most hunts are slower | Wilson 2013, https://ui.adsabs.harvard.edu/abs/2013Natur.498..185W |
| Run | Pronghorn | 80-96 km/h top (secondary source) | https://wikipedia.com/wiki/Fastest_animal |
| Run | Mite *Paratarsotomus macropalpis* | 322 body lengths/s peak, 0.225 m/s; mean 192 | https://en.wikipedia.org/wiki/Paratarsotomus_macropalpis |
| Jump | Bushbaby (0.25 kg) | 1.74 m measured; 2.25 m is a 1965 report | https://www.aaas.org/news/galago-inspired-robot-sets-leaping-record |
| Jump | Red kangaroo | 12.8 m long, 1951 record | https://guinnessworldrecords.com/world-records/70437-longest-jump-by-a-kangaroo |
| Jump | Flea | take-off up to 1.9 m/s | https://www.cam.ac.uk/research/news/mystery-of-how-fleas-jump-resolved |
| Kick | Horse | up to 8722 N and 131 N s; 90 % below 1924 N | https://pub.epsilon.slu.se/8162/ |
| Punch | Peacock mantis shrimp | 400-1501 N limb impact | https://works.bepress.com/sheila_patek/3 |
| Punch | Olympic boxers | 3427 N mean, hand 9.14 m/s, effective mass 2.9 kg | https://pmc.ncbi.nlm.nih.gov/articles/PMC1725037 |
| Slap | Thresher shark tail | 21.8 m/s mean speed of the fastest slap; 8.9 m/s slowest | https://pmc.ncbi.nlm.nih.gov/articles/PMC3707734/ |
| Slap | Killer whale fluke | 2.2 body lengths/s, about 10 m/s at 4.7 m (our calculation) | https://journals.biologists.com/jeb/article-pdf/1545243/2459.pdf |
| Slap | Bear, lion, cat | no measurement found | - |
