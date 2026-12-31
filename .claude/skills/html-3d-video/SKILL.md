---
name: html-3d-video
description: Create professional 3D animated videos by writing an HTML + Three.js scene, rendering it frame by frame in headless Chromium, and encoding it to MP4 with FFmpeg, with real physics (Rapier) for running, jumping, falling, throwing, slaps, kicks and collisions. Use this skill whenever the user wants a video, animation, intro/outro, logo reveal, promo, explainer, product showcase, reel/shorts/TikTok clip or any animated scene, especially if they mention 3D, HTML animation, Three.js, FFmpeg or MP4, or want two animals, people or objects compared by speed, strength, jump or hit (Uzbek triggers - video yasash, animatsiya, 3D video, mp4 qilish, intro, reklama roligi, fizika, hayvonlarni solishtirish, kim kuchli, kim tez, shapaloq, zarba, sakrash). Use it even when the user only says "make me a video" without naming a technology.
---

# HTML 3D Video

Pipeline: write one HTML scene (Three.js, PBR materials, shadows, bloom, CSS typography) → `scripts/render.js` drives the scene's clock frame by frame in headless Chromium → frames stream into FFmpeg → H.264 MP4.

The scene never runs in real time. Every frame is computed from a time value `t`, so the output is identical on every run, never drops frames and can be rendered in chunks.

Reply in the user's language (usually Uzbek). Keep explanations short.

## Workflow

1. **Brief.** Extract from the request: subject, mood, duration, aspect ratio (16:9 1920x1080, 9:16 1080x1920 for Reels/Shorts/TikTok, 1:1 1080x1080), brand colors, texts. Ask at most one question, and only if the subject is missing. Otherwise state assumptions in one line and build.
2. **Copy the template.** `cp <skill>/assets/template.html /home/claude/work/scene.html`. Edit that copy. It already contains lighting, environment map, tone mapping, bloom, shadows, camera keyframes, easing helpers and a text overlay. Replace the hero objects, timeline and texts. Read `references/design-guide.md` before designing the scene.
3. **Check stills first.** Render 3 to 5 posters at key moments and look at them before any video render:
   `node <skill>/scripts/render.js --html scene.html --out /tmp/p.mp4 --width 1280 --height 720 --poster 2.5`
   The poster lands at `/tmp/p_poster.png`. Fix blown highlights, clipping, overlapping text, objects out of frame. Do this loop until the stills look right.
4. **Draft render.** 960x540, 24 fps, to confirm motion and timing:
   `node <skill>/scripts/render.js --html scene.html --out draft.mp4 --width 960 --height 540 --fps 24`
5. **Final render.** 1920x1080, 30 fps (60 only if asked):
   `node <skill>/scripts/render.js --html scene.html --out final.mp4`
   Software WebGL is slow: roughly 1 s per frame at 960x540 and 3 to 4 s at 1080p with bloom. For videos over ~10 s run it in the background (`nohup ... > render.log 2>&1 &`) or split with `--start` / `--end` and join with FFmpeg concat. Tell the user the expected time up front.
6. **Deliver.** Copy the MP4 to `/mnt/user-data/outputs/` and call `present_files`. Also deliver `scene.html` so the user can edit and re-render.

## Physics

When anything runs, jumps, falls, flies, hits or is hit, do not fake it with easing curves. Read `references/physics.md` and start from the physics template:

`cp <skill>/assets/template-physics.html scene.html`

- `/physics/physics.js` gives closed-form motion for animals and people (`sprint`, `jump`, `swing`, `footCycle` for feet that never slide) and a rigid-body simulation for whatever gets hit (`createSim`, `addBody`, `addDummy`, `strike`, `push`).
- The simulation is baked before the first frame and sampled by time, so the scene contract below still holds: chunks match and slow motion is exact (`timeWarp`).
- Numbers on screen come from a source or from the simulation, never from imagination. Peak force in newtons cannot come from the simulation.
- After changing the module run `node <skill>/scripts/physics-test.mjs`; every line must say OK.

## Scene contract (the renderer depends on this)

- `window.VIDEO = { duration, fps }` set at load.
- `window.renderFrame = async (t) => {...}` positions everything for time `t` seconds, renders, then waits two animation frames.
- `window.__ready = true` after assets are loaded and frame 0 is drawn.
- WebGLRenderer created with `preserveDrawingBuffer: true`, `setPixelRatio(1)`.
- Import Three.js through the import map already in the template (`/vendor/three/...`); the renderer serves it locally. CDNs are not reachable in the sandbox.
- Put local assets (GLB models, textures, fonts, images) next to `scene.html`; they are served from the same folder.

## Determinism rules

- Derive every animated value from `t`. No `Date.now()`, `performance.now()`, `requestAnimationFrame` loops, CSS `animation`/`transition`, or `setTimeout` for motion.
- No `Math.random()` inside `renderFrame`. For setup randomness use a seeded generator (the template has `rng(seed)`), otherwise chunked renders will not match.
- Drive text and DOM overlays by writing `style.opacity` / `style.transform` from `t`.
- Fonts: use system stacks or local font files. Google Fonts will not load.

## Quality bar

Professional output comes from restraint and precision, not from piling effects on:

- Every object has real depth: rounded bevels (`RoundedBoxGeometry`), `MeshPhysicalMaterial` with clearcoat/metalness, contact shadows on a floor. Flat unlit shapes look amateur.
- Three-point lighting plus an environment map. Keep highlights below clipping; check stills for white-out.
- One clear focal object per shot. Camera always moves (slow dolly, orbit or push-in), never static for more than a second.
- Ease camera, text and UI movements; physical motion follows `physics.js` instead (`ease.inOut`, `ease.out`, `ease.back`, `ease.elastic`). Linear motion reads as mechanical.
- Stagger entrances by 0.08 to 0.15 s. Hold the final frame about a second.
- Keep text inside the safe area (about 6 percent margins; for 9:16 keep clear of the bottom 15 percent).
- Fade in from black at the start and out at the end.

## Render script options

`node scripts/render.js --html FILE [--out out.mp4] [--width 1920] [--height 1080] [--fps 30] [--crf 16] [--preset medium] [--duration S] [--start S] [--end S] [--audio file.mp3] [--poster SEC] [--format png|jpeg]`

- `--audio` muxes a music/voice track (AAC), trimmed to the shorter stream.
- `--format jpeg` is faster and lighter for very long renders, with slightly lower fidelity.
- `--crf 14` for maximum quality, `--crf 20` for smaller files.

Joining chunks: write `file 'a.mp4'` lines to `list.txt`, then `ffmpeg -f concat -safe 0 -i list.txt -c copy joined.mp4`.

## Troubleshooting

- `physics: "..." blew up`: bodies start inside each other, or a mass or size is off by 1000. Check the start positions first.
- A struck target barely moves: usually correct. Check `hit.impulse / mass` before raising anything.
- Blank or black frame: check the console output of `render.js` (`[pageerror]` lines). Usually a bad import path or an exception inside `renderFrame`.
- `__ready` timeout: an asset failed to load; confirm file names and that paths are relative to the HTML file.
- Washed-out frame: lower `toneMappingExposure`, bloom strength, emissive intensity or light intensity. Raise bloom threshold above 1.
- Shadow acne or banding: adjust `shadow.bias` / `shadow.normalBias`.
- Odd dimensions fail in H.264; the script already rounds to even sizes.
