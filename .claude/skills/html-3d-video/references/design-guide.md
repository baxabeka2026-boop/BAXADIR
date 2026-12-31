# Design guide for HTML 3D videos

Read this before replacing the template's content. Sections: structure, geometry, materials, lighting, camera, motion, typography, pacing by format, available addons.

## Structure of a good short video

Plan acts, then keyframes, before writing code.

| Length | Acts |
|---|---|
| 6 to 8 s | reveal (0 to 2.5), hero moment (2.5 to 5.5), outro + call to action (5.5 to end) |
| 10 to 15 s | reveal, build-up with secondary elements, hero moment, pull-back + title |
| 15 to 30 s | 3 to 5 scenes of 4 to 7 s; switch scenes with a camera move or a flash, not a hard cut |

Define a `scenes` array with `[start, end]` windows and use `seg(t, a, b, fn)` for every entrance and exit so timing stays readable.

## Geometry (3D figures with real depth)

- Boxes: `RoundedBoxGeometry(w, h, d, segments 8, radius 0.1 to 0.25)`; never sharp `BoxGeometry` for hero objects.
- Spheres: 48+ segments. Icospheres (detail 3) for faceted or emissive cores.
- Organic shapes: `TorusKnotGeometry`, `TorusGeometry`, `CapsuleGeometry`, `LatheGeometry` (vases, bottles, chess pieces, goblets from a 2D profile).
- Extruded logos and text outlines: `ExtrudeGeometry` with `bevelEnabled: true, bevelSize, bevelThickness, bevelSegments: 6`; build shapes with `THREE.Shape` or `SVGLoader` (in `jsm/loaders`).
- Repeated objects (particles, tiles, buildings): `InstancedMesh`, update matrices in `renderFrame`.
- Imported models: `GLTFLoader` from `three/addons/loaders/GLTFLoader.js`; await the load before setting `__ready`.
- Compose figures from groups. Pivot each limb or part in its own `Group` so rotations happen around joints.

## Materials

- Default: `MeshPhysicalMaterial`. Plastic or candy: metalness 0, roughness 0.15 to 0.3, clearcoat 1. Brushed metal: metalness 1, roughness 0.25 to 0.4. Chrome: metalness 1, roughness 0.05 to 0.15. Glass: `transmission: 1, thickness: 1, ior: 1.45, roughness: 0.05` (costly but beautiful; use on one or two objects).
- Glow: `emissive` + `emissiveIntensity` 0.8 to 2, with bloom threshold around 1. Keep it for accents only.
- Floor: roughness 0.6 to 0.8, low metalness; a glossy mirror floor makes light sources explode into glare in stills.
- Procedural textures: draw to a `CanvasTexture` (gradients, noise, stripes) for labels, screens or patterns; set `colorSpace = THREE.SRGBColorSpace`.

## Lighting

- Key: `SpotLight` with shadows (mapSize 2048, `shadow.bias -0.0002`, `normalBias 0.02`).
- Rim lights: two colored `PointLight`s behind the subject (brand colors), low intensity, `decay 2`.
- Fill: `scene.environment` from `RoomEnvironment` via PMREM, `environmentIntensity` 0.3 to 0.6.
- Tone mapping `ACESFilmicToneMapping`, exposure 0.8 to 1.0.
- Light-background videos: set `scene.background` and fog to the same light color, raise `environmentIntensity` to 0.9, drop bloom to 0.1 or remove it.

## Camera

- FOV 30 to 40 for a product/cinematic feel; wide (60+) only for fly-through.
- Use the `track(keys, t)` helper: keys are `[time, px, py, pz, lx, ly, lz]`, interpolated with smoothstep.
- Always include subtle drift (`Math.sin(t * .9) * .04`) so holds do not look frozen.
- Orbit: `x = cx + r cos(a)`, `z = cz + r sin(a)`, with `a = a0 + speed * t`, eased at start and end.
- Push-in on the hero for the climax; pull-back for the outro.
- 9:16: raise camera distance by about 1.6x or reduce FOV adjustments so the subject fits the narrow frame; set `camera.aspect` from the window size.

## Motion

- Entrances: `ease.back` (overshoot) or `ease.elastic` for playful brands; `ease.out` for corporate/clean.
- Idle motion on hero: slow float (`sin`, amplitude 0.1 to 0.15) and rotation under 0.6 rad/s.
- Follow-through: secondary parts start 0.1 s after the main part.
- Never animate by incrementing state per frame; compute from `t`.
- Runs, jumps, falls and hits: take the motion from `physics.js`, not from easing curves.

## Typography (DOM overlay)

- Large weight 700 to 800, tight tracking (`-0.03em`) for titles; small uppercase subtitles with wide tracking (`0.3em`).
- Use `vw` and `vh` units so layout scales with resolution and aspect ratio.
- Animate with opacity + a small `translateY` (2 to 4 vh). Add `text-shadow` for legibility on bright backgrounds.
- Text that must sit in the 3D world: `CanvasTexture` on a plane, or `ExtrudeGeometry` with `FontLoader` and a local typeface JSON.

## Post-processing

Template chain: `RenderPass` → `UnrealBloomPass` → `OutputPass`. Optional additions from `three/addons/postprocessing/`: `FilmPass` (grain; pass a time-derived value, not random), `BokehPass` (depth of field, slow), `SMAAPass`, `ShaderPass` with `VignetteShader`/`RGBShiftShader` from `three/addons/shaders/`. Add `OutputPass` last.

## Available in the bundled Three.js (r170)

`assets/vendor/three/jsm/` contains: `environments`, `geometries`, `postprocessing`, `shaders`, `materials`, `math`, `lines`, `loaders`, `lighting`, `textures`, `utils`. Controls, exporters, three.js physics add-ons, WebXR and TSL were removed; for physics use `/physics/physics.js` (see `physics.md`). DRACO/KTX2 decoder binaries are not bundled, so use uncompressed GLB.

## Format cheat sheet

| Target | Size | fps | Notes |
|---|---|---|---|
| YouTube / general | 1920x1080 | 30 | default |
| Reels / TikTok / Shorts | 1080x1920 | 30 | keep text out of bottom 15 percent and top 8 percent |
| Square feed | 1080x1080 | 30 | |
| 4K delivery | 3840x2160 | 30 | very slow; render in chunks |
