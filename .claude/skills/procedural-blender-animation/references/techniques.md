# Implementation: choose, measure, verify

These techniques are options. Discover the project's actual tools and versions before use. Do not assume the existence of utility scripts, local paths or historical assets.

## Organisation and reproducibility
- Separate design data, asset creation, rig, animation, scene, render and assembly as much as needed. Avoid a monolithic script if it prevents testing or reusing the components.
- Define units, frame rate, reference frames, naming and rotation conventions in the project.
- Keep separate outputs for variants and agents; record the source and parameters that produce each approved version.
- If an existing function is reused, check its contract and dependencies before calling it. Do not invent a helper command.
- Generic Blender invocation via `terminal`: `"<blender_executable>" --background --factory-startup --disable-autoexec --python-exit-code 2 --python "<build_script.py>"` (a Python error then exits with code 2 instead of 0; scripts stored in an opened .blend are not run). Resolve and verify paths before running; do not accidentally reset a production scene.
- Use absolute paths in background scripts: a relative path resolves against the process working directory and writes files elsewhere.
- Do not pipe a background render into a filter: the buffer hides all progress until the end. Write to a log file and check the images produced. The first GPU render of a session can spend minutes compiling kernels and building acceleration structures with a nearly idle card: that is not a hang.

## Production scripts
Usage is in the header of each file; paths inside `film.json` are relative to its folder.
| Script | Role | What it refuses |
|---|---|---|
| `scripts/preflight.py` | Exercises rendering, encoding, GPU simulation and disk space before the work starts | a tool that is broken, unproven or without a written fallback |
| `scripts/film_timeline.py` | Reads `film.json`: shots, continuous speed curves, film frame to local time, shutter | gaps, overlaps, zero speed without a declared freeze, a dependency pattern that matches nothing |
| `scripts/assemble_shot.py` | Builds one shot scene from ordered role modules | a missing or failing module, a missing camera |
| `scripts/render_frames.py` | Resumable render named by film frame, with a record per frame | draft or stale scenes, frames outside the shot, a silent CPU fallback |
| `scripts/gpu_lock.py` | Shares one GPU between agents, always releases the lock | a busy card, or too little free memory |
| `scripts/encode_film.py` | Encodes master and light versions, verifies them, makes review sheets | missing, draft, mixed, reduced or outdated frames |

- Each role module exposes `apply(scene, shot_id)`, replayable without duplicates, and optionally `check(scene, shot_id)` returning a list of problems.
- A saved scene keeps the settings of its assembly time: declare the textures and caches it reads under `depends`, so that a change makes it stale instead of rendering the old state.

## Animated object that assembles, explodes or opens (mechanism, stack, product)
- One animated empty per layer or part, geometry as children. Freeze that interface from the first version: names and rest positions of the empties, camera, pivot and focus target, light names, light-linking collections, colour management. A script compares the matrices of empties and cameras between versions to prove the interface did not move; any improved version of the object can then replace the previous one.
- **Re-applicable staging:** one script takes any file with that interface and creates cameras, markers, light cues, added lights, effects and render settings, without touching geometry or materials. No manual edit of the staged file: the model can then be replaced late without redoing the staging.
- Each model or lookdev step lives in a new versioned folder (a copy of the sources of the previous step), never over the version a render or another role is reading.
- Animated layers must never interpenetrate: spin first, then tilt (a matching rotation order on the empties), a nearly common tilt to keep layers parallel, relative tilt bounded by the free vertical gap, spin cancelled near contact, vertical rebounds rather than scaling the supporting layers. Check with a per-layer BVH test on every frame around impacts, with visible interpenetration as threshold. Once settled, layers return exactly to their rest position, without a permanent offset.
- Contacts inside a layer (elements resting on each other): `references/physics-simulation.md` section 4.
- Variants of an approved assembly: instance by collection the copied sources (one collection per layer, `instance_offset` = height of the layer) rather than duplicating objects whose Geometry Nodes point to the original; each layer stays an animatable empty.

## Asset kit driven by properties
- Expose each animatable parameter as a custom property of a root empty and copy it through **simple-expression drivers** (arithmetic, sin/min/max, `frame`): they evaluate in background without Python autoexec. Check `driver.is_simple_expression` by script.
- Changing a custom property by script **without a key** does not re-evaluate the drivers: call `obj.update_tag()`, then change frame, or the saved value stays frozen. Keys set by the staging propagate normally.

## Geometry
- Choose primitives, editable mesh, implicit surfaces or existing assets according to silhouette, deformations, precision and budget.
- An implicit surface shrunk radially needs a shape suited to the projection centre; do not promise clean deformation topology just because the surface is smooth.
- Test details in the delivery framing before making them more complex.
- Check normals, thicknesses, edges, intersections and volumes at extreme poses.
- If a boolean does not cut the expected volume, check the cutter's closure, transforms and normals (recompute them with `bmesh.ops.recalc_face_normals` if needed), then check the cavity in a section or profile view. A lower face count or a changed bounding box alone does not prove the opening is right.
- Do not put a Subdivision Surface on a surface of revolution closed by one pole vertex (a fan of N triangles): a pole with hundreds of edges makes the evaluation extremely slow at each load and each render, without a visible error. Raise the profile and angular resolution instead, or close with a small ring. If a background render seems stuck before its first image, time the evaluation object by object (`evaluated_get`) to find the culprit.

### Licensed assets and procedural detail (realistic subjects)
- Before modelling a realistic generic subject, query a free library that publishes its licence (for example the Poly Haven API: `https://api.polyhaven.com/assets?t=models`, or `textures`, `hdris`, then `/files/<id>`; download the `include` files next to the `.gltf`, and send a User-Agent). Record the licence with the asset.
- Open the diffuse atlas of a model found by name before adopting it: the name does not guarantee the variant, condition or finish the art direction wants.
- Geometric detail without texture files: build the mesh in Python (`from_pydata`, revolution surfaces profile x angle with a material index per profile row to separate skin and core), then move each vertex along its normal with `mathutils.noise` (`fractal`; `voronoi` F2 - F1 for grains and crevices). Make contour irregularity periodic by sampling the noise on (cos, sin) of the angle. An element that hugs another one (a run, a leaf, a coating) reuses the radius function of its support.
- On animated objects, drive shader masks with **Object** coordinates and normals, not world geometry, or the pattern slides when the part turns.

## Reference frames, rotations and paths
- Document local and world axes; compute conversions from the effective parents, not from an assumed Euler order.
- Quaternions can avoid some interpolation problems; ensure their sign continuity and check the limb's actual path. They do not guarantee the absence of collision.
- For aiming an extremity, define the main direction and the secondary orientation; handle nearly collinear axes and roll.
- A short interpolation between two orientations is not necessarily the desired path: plan intermediate passages if needed.
- Choose curves, tangents and constraints per segment. Neither monotonic splines, nor sine waves, nor springs are a universal solution.
- Keep the source parameters when transforms are baked for rendering.
- For a character seated in a vehicle, carry the hold controls in the vehicle's full frame (parenting or Child Of, with inverse and influence under control); copying only its translation loses roll and pitch and breaks the grip. Test the parenting switch on the neighbouring frames and sub-frames.
- For a two-segment IK, define the minimum/maximum reach cases and the straight pose explicitly; a systematic clamp to a slightly shortened reach can create a bend and a jump at the FK/IK switch. Keep a single authority per channel at the transition and compare the evaluated foot positions.

## Contacts and measurements
- Define the relevant contact surfaces and zones, their tolerance and the time interval concerned.
- Measure signed distance, orientation, contact extent and sliding; look at the images too.
- Recompute after changes to the body, parents, scale, rig or target.
- Use evaluated geometry and the relevant visibility states; avoid probing inactive duplicates. An object disabled in the viewport may no longer be evaluated by the depsgraph: re-enable its evaluation in a diagnostic copy, or probe the variant that is actually visible.
- Inferring inside/outside from the normal of the nearest face is fragile in a concavity. On a closed mesh, complement the surface distance with a ray-parity test, discard degenerate hits and compare several directions near edges. Check both directions between the surfaces; the test certifies nothing about unsampled areas.
- Target the affected frames while iterating, then run a regression covering the risks before delivery. Blocking checks come before the final render; non-blocking checks can run in parallel.
- Calibrate thresholds and units to the project. Do not import a historical millimetre or angular tolerance.

## Mechanical motion, simulation and effects
- Machines, vehicles, objects on paths, periodic flows and banking: `references/mechanical-motion.md`.
- Forces, simulations, caches and effects (fire, smoke, rain, debris...): decision and proof in `references/fx-and-simulation.md`, solvers and integration in `references/physics-simulation.md`.

## Deformations and shape changes
- For a slow visible transition, prefer a suitable continuous solution: joint, corrective, shape key or another controlled deformation.
- Geometry substitution can be useful if the art direction accepts it; check silhouette, orientation and temporal continuity at the switch point.
- Test changes without blur and with the planned blur. Do not treat hiding something behind a cut as proof of a fix.
- Preserve volumes where the design requires it, without imposing perfect preservation on every stylised exaggeration.

## Lighting, materials and colour
- Test material response with lighting, exposure and display transform combined.
- Check that emission and reflections destroy neither colour nor readability; isolate their contribution to diagnose.
- If a local effect contaminates unwanted surfaces, consider contribution control, light linking or compositing depending on the engine and available versions.
- An outline shell, stylised shadow or halftone are art-direction options, not default settings.
- Check stray reflections, transparencies and detail stability in motion; choose settings by looking at the image, not from a fixed numeric recipe.
- Distinguish sRGB palette colours from the linear values a shader or `object.color` expects. For a normalised sRGB channel c, linear = c/12.92 if c ≤ 0.04045, else ((c+0.055)/1.055)^2.4; do not replace this with a fixed power, nor convert again in the shader. Wire the object colour to the material explicitly and compare a fast-engine and a path-traced witness.
- Emissive LEDs or screens that wash out under a filmic view transform: separate colour, energy, exposure and glow; keep the chosen transform and lower the emissions that bleach the signal before saturating the palette. Judge the LED mask at its real size, not by the share of white pixels in the whole image.
- Text or HUD elements that do not exist in the story world: disable their diffuse, glossy, transmission and shadow ray contributions (per engine), or composite them in 2D; text glued to the camera can otherwise reflect in a glossy character.
- To scale an animated light, multiply its keys (values and handles) after the sequence has set its cues; overwriting the energy erases the cues or is rewritten on the next frame.
- A world-height mask (dissolve, scan) shared by several materials is best driven by one keyed scene property read by an Attribute node of type View Layer: one curve for all materials.

## Blur and temporal phenomena
- Depth of field in Cycles ignores the scene scale: aperture diameter in scene units = focal length in mm / 1000 / f-stop. If one unit is not one metre, a photographic f-number gives the wrong blur (almost none at one unit per centimetre): enter f-number x metres per unit for a physical match, then judge on the image.
- After `obj.matrix_local = M` on a parented object, reading `obj.matrix_local` back without an update returns a stale value: reuse `M`. An "invisible" volume often comes from a domain left at the origin: check `matrix_world` before the shader.
- A teleported object or a particle reset to its start can produce giant motion blur: check continuity over the shutter interval, not just whole frames. Keys on each side of a hard jump: `references/physics-simulation.md` section 10.
- Cuts, visibility changes and simulations need a render test at the boundaries.
- For a released object, take its transform and velocity from the evaluated state at release if physical continuity is wanted.
- Fit simulations and secondary motion to the frame rate and the material; do not add dynamics that destroy contacts.

- Representing the edit as a map from film time to simulation time keeps cuts, ellipses and speed ramps consistent across objects, cameras and sound.
- Bake keys at sub-frames around each frame (for example at the shutter open and close times) computed with that frame's own shot mapping: interpolation then never blends two shots, and motion blur never straddles a cut.
- Slow motion or bullet time: animate everything (character, debris, effects) in story time, compute springs and simulations in that time, then sample through a `tau(frame)` curve at bake. A spring computed after the remap keeps moving during the freeze. The camera stays in render time.
- A time overlap across a cut (repeated action for a match cut) also repeats the sound events of that interval; decide whether to keep or remove them.

## Rendering and encoding
- Measure a representative sample; choose engine, device and settings according to the required quality and the discovered machine.
- Explicitly define resolution, frame rate, range, colour management and destination.
- Do not run two heavy GPU jobs concurrently without a measured benefit. Use the available process tracking for long jobs, without needless polling.
- Background renders can fall back silently to the CPU (often 10x slower or more): select the GPU device type and devices explicitly in the script, set the scene device, and log the device and time per frame. For a bench of several stills, enable persistent data to reuse the scene between frames.
- An image sequence makes resuming easier; check completeness, order and the absence of stale frames after a change.
- For a partial re-render, include temporal dependencies: simulation, blur, denoising, compositing and the audio effects concerned.
- Encode with settings suited to the recipient. Check duration, frame rate, size, playback and sync on the encoded file.
- If encoding fails, read the error and diagnose streams, durations and actual disk space; do not apply a historical workaround without checking its cause.

### Blender inspections and passes
1. Build inspection views in a copy of the scene; neutralise its camera markers and the relevant visibility curves, because `frame_set` can reapply a camera or a hide after manual settings. Do not remove the actions from the source scene.
2. After a loop of `keyframe_insert`, restore the working state explicitly before baking a modifier; the property can keep the last written value, not the one of the intended frame.
3. If a preview engine does not give the transparency wanted, render the scene without copies, the ghosts alone in RGBA and the hero alone in RGBA; composite the ghosts at a controlled opacity, then lay the hero back over by its alpha. Preserve intended occlusions with depth or object masks; this recipe is not a general transparency solver.
4. Check the version's RNA properties before writing a multilayer EXR (where available, `image_settings.media_type='MULTI_LAYER_IMAGE'` selects that media). Iterate the parts/sub-images actually present (`File.parts` with OpenEXR, `seek_subimage` with OpenImageIO) instead of assuming all passes are in the first. For a transformed beauty, save the Render Result image with `save_render(path, scene=sc)` and check the display transform is not applied twice.
5. Reuse a rendered frame only if scene, animation, camera, visibility, engine, settings, passes and colour management match the new version. Record these dependencies with the cache; an identical frame name does not establish an identical render.

## Audio, if requested
- Use the actual source and preserve its integrity; note the events and register changes useful to the acting.
- Automatic phoneme or accent detection is an aid to be corrected according to language and signal, not the truth.
- Explicitly define placement, mix, duration and the end of the programme. Test the muxed result, not just the separate files.
- Sound synthesised from simulation events is in sync by construction, but prove it: at each event time, measure that the object is actually at the contact.
- Measure loudness per short window to find which element dominates. Many simultaneous identical events add up; attenuate sources that are off screen.
- Check peaks, clipping, silences and sync. Measurements do not prove listening quality; say so if no listening was done.

## Blender API drift
- APIs change between major versions: check the actual version before reusing a script (for example layered actions with slots and channel bags, renamed sequencer collections, deprecated node toggles). On Blender 5.3, `action.fcurves` no longer exists for a keyed object; the F-curves are reached through `bpy_extras.anim_utils.action_get_channelbag_for_slot(action, anim_data.action_slot).fcurves` (asserted on 5.0 and later by the recipe `action_fcurves_access` of `scripts/blender_recipe_check.py`).
- An empty Blender collection is falsy in Python: `a or b` fallbacks between an old and a new attribute name silently pick the wrong one. Test the attribute's existence, not its truth value.
- Blender can encode video and audio through its sequencer when no external encoder is installed; verify the result as for any other encoder.
- Re-run `scripts/blender_recipe_check.py` on a new Blender version before trusting the recipes this suite cites; it renders nothing and writes only to the work folder it is given.
- Recent node APIs: connect Mix and Map Range sockets by name, not by index (indices shift with the data type). In background mode the view transform and look enums may list as `['NONE']` while assigning a known name still works: set by name and read the value back.
- Recent 5.x versions: a Geometry Nodes modifier input is no longer an ID property `mod["Socket_n"]`; the value and driver path is `modifiers["Name"].properties.inputs.Socket_n.value`, with the identifier read from `node_group.interface.items_tree`. Check it on the installed version.
- `Collection.collection_objects` (per-object light-linking state) does not support lookup by name; iterate it. To keep a light off some objects of a collection, the simplest robust way is a receiver collection that holds only the objects to light.
- `use_nodes` on materials and worlds is deprecated in recent versions; isolate it behind a helper so the call can be dropped.

## Non-regression
Compare the components that were not supposed to change: transforms, parameters, assets, reference render or timing, depending on the risk. A zero difference on a few matrices does not prove a whole film is identical; choose checks proportionate to the change.
