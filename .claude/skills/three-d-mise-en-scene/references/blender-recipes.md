# Blender recipes: staging script, render map, retiming

Conditional recipes; check the API of the installed Blender version against its official documentation.

## 1. Separate scene state, camera and time
A replayable procedural scene should expose a function `state(τ)` (everything that moves, in **source/story** time) distinct from the camera. When the project mixes both (camera computed in the same function as the events), write a `takes.py` module in your own folder:
```python
# takes.py: each take = function (tau, t_screen) -> (position, target, roll, lens_mm)
def take_wide_static(tau, t): return P_WIDE, L_WIDE, 0.0, 24
def take_detail_push(tau, t, t0, t1): k = smoother((t - t0) / (t1 - t0)); ...
TAKES = {'wide': take_wide_static, ...}
```
The camera runs in **screen** time t (a slow motion does not slow the camera), the scene in source time τ.

## 2. The re-applicable staging script
The directing role works in parallel with lookdev, physics and titles, on the frozen shapes and the frozen scene interface. It therefore delivers its staging as a **script**, not as an edited .blend: the pilot applies it at integration on the latest approved look.
- Start from `templates/staging_script.py`. It reads the shared timeline and creates cameras, shot markers bound to cameras, keyframes and timing settings inside one collection it owns.
- Light cues, FX helpers (particles, emitters, focus targets) and per-shot render settings are created by the same script, inside that collection, and referenced to subject objects by their frozen interface names.
- Idempotent: it deletes and recreates only what it created; run it twice and on two model versions, and compare the camera matrices and marker frames.
- It never edits geometry, materials or objects it did not create. A need for a shape or material change becomes a request to its owner.
- Fail loudly when an interface name is missing instead of guessing a replacement.
- When the pilot builds shots with `procedural-blender-animation/scripts/assemble_shot.py`, expose the same staging as `apply(scene, shot_id)` in a module, with an optional `check(scene, shot_id)` that returns a list of problems.
- Pass **absolute** output paths: a relative render path without the `//` prefix resolves from the process's working directory and writes outside the project.

## 3. Render map frame → (take, τ) and shared timeline
`scripts/edl_check.py --export-map map.json` writes for each screen frame `{"frame", "t", "shot", "take", "tau", "rate", "first_of_shot"}`. `--export-timeline timeline.json` writes the shared timeline (fps, frame range, cut frames, per-shot frames, final shot start/end); `templates/timeline.example.json` shows its shape. Titles and finishing read the timeline; nobody re-derives frames by hand.

A render loop reading the map:
```python
for row in map_rows:
    apply_state(row['tau'])          # scene in source time
    cam = TAKES[row['take']](row['tau'], row['t'])
    set_camera(*cam)
    render(row['frame'])
```
- Render only the needed frames (black frames are never rendered; resume after an interruption).
- Candidate takes during design: render each take on the **window of its events** only, at low resolution.
- Motion blur: when the camera cuts between two frames, disable blur on the first frame of the new shot (otherwise an inter-shot smear appears).
- Name the render cache by `(take, τ)` (e.g. `wide_013.7300.png`), not by frame number: previews and revisions then share frames; align rate-1 shot starts on the source frame grid to maximize sharing.
- Write the EDL `screen` edges with at least 9 decimals (or exact fractions): rounded to 1e-6, some cuts can land one frame later than intended.
- When an object pops in or out of the source (binary visibility), place a cut or an ellipsis before it rather than showing it.

## 4. Masks to measure readability
- `Object Index` pass (a pass index per entity) or Cryptomatte; render masks at low resolution with 1 sample.
- Visibility = mask pixels with occlusion / mask pixels without occlusion; out-of-frame through the projected bounding box (`world_to_camera_view` from `bpy_extras.object_utils`).
- Size, centre and local contrast are computed from mask + image (numpy).
- **Framing check script**: project the key world positions of each shot (subject centre, top, feet, the detail to read) into its camera with the same function, and assert they stay inside the frame and the safe margins at the shot's first, middle and last frames. Run it before handing over.

## 5. Retiming
- Compute simulations, springs and particles in source time, then sample them through τ(t). A spring computed after remapping keeps moving during a freeze.
- Integrate a speed ramp frame by frame (`tau += r(f + 0.5) / fps`) and keep source time continuous across cuts.
- Deep slow motion (below about 0.3×): check that procedural sources (noise, flicker) do not turn "viscous"; some noises (grain, lamp flicker) must stay in screen time.
- Freeze frame (r = 0): useful for an impact; limit and justify it.

## 6. Sound
- If sound is generated from the same timeline as the image, it can follow the same map: place each sound event at the **screen time** of its event (inverse of τ(t)). Continuous beds stay in screen time.
- Sound bridge across a cut: the next shot's sound enters a few frames early (start around 4-12 frames and test), or the previous one lingers.
- Spoken passages: no retiming and no ellipsis inside a synchronized line. For a multi-sequence cut, voice offset = (film index of the sequence's first frame + VS − in) / fps, where VS is the voice start frame in the scene; it stays valid when the entrance is trimmed.

## 7. Animatic and render levels
- Measure seconds per frame on 3 representative frames per take before announcing an estimate.
- Preview level: measure 2 frames of each level (Workbench playblast, EEVEE, a low-sample Cycles draft at half resolution with denoising and no blur) and **look** at them; keep the cheapest that shows what is judged (face, logo, card, the detail to read).
- The Workbench playblast is not always the cheapest or readable: with node materials it renders everything grey and a texture-driven emissive screen or face disappears; if the cost per frame comes from scene evaluation, it is not faster. Measure.
- An animated preview at about 1/3 to 1/2 of the resolution, with few samples, is enough to judge the staging at real speed.
- Final shot in a fixed frame budget: count the "at least 1 s" of reading from the end of the settle, not from the contact; reserve those frames before placing slow motions and inserts.
- Avoid concurrent renders on the same device; a render from another job makes seconds per frame slower and irregular, so include it in the estimate.

## 8. Re-staging an existing film without rebuilding it (optional)
- Copy the built .blend files that produced the original render (record their checksums): a rebuild would re-run simulations and could diverge.
- Add takes **in memory** through a script run after opening, never by saving over the .blend; resolve the original take from the camera markers, then clear them to impose the camera per frame.
- Check the tool by re-expressing the original cut as an EDL: recomputed voice offsets must equal those of the original encode.

## 9. A faster version of a finished film
**Durations to start from, then judge in playback:** an action under about 1 s; an extreme close-up shorter still and always moving; a shot with a slow motion around 1 s; the closing shot long enough for the title to be fully set and read twice.

**Speeds:** accelerate travel, slow down the contact or the break. If the existing actions are already slow, their normal speed serves as the slow motion and needs no intermediate cache. Cut during movement, start the shot once the action has begun, and keep the point of interest or the direction across the cut.

1. Do not skip frames in the old render: blur stays that of the slow speed and motion strobes. Re-evaluate the scene and render again.
2. One interface of pure functions: `map(F) -> (source shot, fractional local frame)`, the exact integral of a continuous speed curve that never reaches zero; `speed(F)`; `camera(F)`. Choose speeds and starts so that passages with per-frame caches land on whole frames, and list the few fractional ones left. `procedural-blender-animation/scripts/film_timeline.py` provides this map.
3. If the scene lives in local time, set the shutter at each frame to shutter x speed(F). The velocity attribute of per-frame meshes then follows the shutter: do not multiply it as well. Check blur length on a simple bench, then on one frame per speed level.
4. Set one mesh per film frame at the exact local time. A fractional frame comes from advancing the neighbouring mesh along its velocity, except just before a contact, where the earlier state is kept.
5. Compute steam, smoke and other ambient effects in FILM time: they keep their natural speed while the action accelerates, and their blur must not follow the widened shutter.
6. Rebuild soft deformations in film time on strongly accelerated passages; tuned for normal speed, they become wrong.
7. Check cache switches at the cuts: a shot that starts earlier than in the slow version can read the state of the previous shot.
8. Render one control frame with blur per shot, plus every new camera angle, which was never lit.

## 10. Several sets or many small shots in one scene
- One set per distant zone; unique assets teleported per shot with constant keys at the cuts and parked off frame; a final pass sets linear interpolation only between keys on consecutive frames.
- Measure subject extents on the evaluated instances of the dependency graph: bounding boxes of objects with modifiers, or of instanced collections, are wrong. Derive field widths from that measure so an asset delivered later at another size does not break the framing.
- A copied object inherits its render visibility and its parent's transform: unhide it and place it from its real bounding box.
- Read the contract of an asset before animating it (pivot, single element or pile, properties). A pile instanced as a single element puts the camera inside it; a tool whose pivot sits at the tip does not move like a centred proxy. Find resting heights by casting rays on the evaluated geometry after a first pass of keys.
- Shots over a flat background where 2D passes UNDER the subject: render them in RGBA with a transparent film and a shadow catcher. If the preview engine has no shadow catcher, switch only those ranges to a low-sample path-traced draft. Check the plate over the real background layer and over a checkerboard.
