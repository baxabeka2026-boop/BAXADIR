# Workbench — Controlled Lookdev

## 1. Target bible
Organize four axes: palette, values, material behavior and scale of detail.
For each axis, write the intended effect, an observable cue, a local tolerance and a counter-example.
Distinguish global choices, contextual variations and approved artistic exceptions.
References serve to describe a target; they do not prove how an image was made.
Record rights and provenance of redistributed textures, environments and references.
Output: a bible usable to compare two variants, with no inherited stylistic recipe.

## 2. Controls and variable isolation
Choose an asset, a framing and a frame range that expose the project's risks.
Freeze their version; do not improve the pose or change the camera during a material test.
Declare units, engine/version, output settings, color management, exposure and view transform.
Save control A; variant B changes one factor, or one announced group of factors.
If several parameters must change together, qualify the result as a system comparison,
not as proof that an individual parameter is responsible.
Compare at identical framing, size and display conditions as far as possible. Before reusing an old time or render as a control, check that scene, evaluated camera (transform and focal length), frame and render settings are the same; a changed framing can alter the cost as much as the optimization under study.
Output: A/B table with modified factor, observation, cost and decision.

## 3. Materials per the brief
PBR: judge the light-response relationships that matter for the target, without defaulting to photorealism.
NPR: define graphic rules for values, outlines and transitions, then test their stability.
Hybrid: specify which components follow which rules to avoid an accidental mix.
Isolate base color, roughness, relief, transparency or emission according to the symptoms encountered.
Check pattern scale against a known dimension and against the delivery framing.
If a defect follows a seam or a UV density, send a comparison to modeling.
If a defect follows a particular light, compare the same material under a neutral control.
Output: a minimal library of the needed families with stable conventions.

## 4. Lighting and hierarchy
Define the dominant information before multiplying light sources.
Vary direction, size, intensity and environment separately when practical.
Judge separation, volume, values and consistency with the bible, not just maximum visibility.
Examine the moments where the subject turns, moves or becomes occluded with the supplied animation.
Do not move the character to get flattering light; propose a change to the owner if essential.
Do not change the approved camera to hide a lighting defect.
For light linking or other control features, check engine, version and official documentation before use.
If unavailable, propose a simpler setup or an explicit limitation; do not invent an API.
**A bright disc or "second sun".** On one frame, isolate the visible disc, the directional light, the sun of the environment and the reflecting surfaces by hiding each in a diagnostic copy: a spot on the horizon can be a specular reflection, not a second sun. Check first that the light direction agrees with the visible source. If the approved direction must stay, exclude only the faulty receivers through light linking, with an artistic reason, rather than removing specular or changing exposure for the whole film; then check the other shots that show sky, liquid and glossy surfaces.
Output: lighting diagram and justified per-shot variants.

## 5. Blender technical branch, only if Blender is used
Record the actual version and engine from the project or by actually querying the software.
Look up the precise options in the official documentation matching that version.
Keep the page title, section, version and link in the project folder.
If the page does not describe the local version, flag the mismatch and run a minimal behavior test.
Do not carry a property name, value or limit from one engine/version to another without testing.
This method depends on no undiscovered command or add-on.
Output: a sheet of actually observed capabilities, or a named blocker.

## 6. Noise, aliasing and temporal stability
Choose a clip with oblique edges, fine details, shadows or relevant reflections.
Render a reference at known cost; compare sampling and processing without changing the look at the same time.
If a denoiser is tested, keep a non-denoised control when possible.
Look for loss of small details, texture swimming, flicker and smearing across intervals.
Play back at real speed, then examine consecutive frames around the defect.
Distinguish random noise, frequency aliasing, specular motion and processing behavior.
If raising samples does not change the defect, go back to diagnosis instead of doubling indefinitely.
Output: comparison media, timecodes, cost and probable defect family.

## 7. Conditional DOF and motion blur
Ask which information must remain sharp or trackable; no effect is required by default.
Test a clip where focus, speed or depth presents the greatest risk.
Compare with and without the effect in the actual version and engine.
Observe information loss, continuity, edges, transparency and detail stability as relevant.
If the effect hides the cause of a defect, fix the cause first or get the trade-off explicitly accepted.
Output: reasoned decision, usage range and test evidence.

## 8. Compositing invariants
Document applicable color spaces/transforms, exposure, alpha, passes and order of operations.
Name the processes that must stay identical across tests and those that vary intentionally.
Compare source, composite and encoded file: values, saturation, edges, transparency, cropping.
Test the actual output, not only its preview in the working application.
If a delivery format or target display is not accessible, limit the conclusion to what was observed.
Output: a manifest of settings and controls that makes any discrepancy traceable.

## 9. Surfaces: scale, wear and response
- Set texture scale physically: a plank, brick, tile or asphalt grain has a real size; check it against a known object at camera height.
- Keep colour, roughness and relief as separate channels driven by the same story: wear and dirt collect where use, water and gravity put them (edges, bases, traffic paths, under sills and drips), not as one noise over everything.
- Break repetition of tiled textures: two differently scaled and rotated samples blended by a low-frequency mask, plus per-object variation; check the result at camera height, where repetition shows.
- Wet surfaces keep their dry material underneath (grain, joints, wear); vary wetness and localise standing water where it would collect. A uniformly mirror-like plane erases the material.
- Glass needs depth: thickness or a frame, reflections, and something behind it (an interior, a backing with parallax). Refraction in front of an emissive display scrambles its content; a clear coat on the display often reads better.
- Grade in scene-linear space: render linear EXR, grade before the view transform, and keep the EXR to correct exposure without re-rendering.
- Order of a linear grade: energy-preserving multi-scale glow, vignette, exposure, then saturation and contrast around a mid-grey pivot (about 0.18 in linear), and the view transform last. Grading a display-referred PNG with an inverse gamma is only an approximation and limits the grade.
- EXR in Python: the `OpenEXR` package reads and writes channels directly; some OpenCV builds lack the EXR codec (check `cv2.haveImageReader`). To apply a view transform outside a render, load the EXR in Blender (`--factory-startup`, `bpy.data.images.load`), set `scene.view_settings` (view transform, look, exposure) and write it with `image.save_render(path, scene=scene)` as 16-bit PNG; compare several looks on the same frame.
- Surface breakup: fine noise in roughness, a few low-frequency brighter patches and very fine dust in the colour. It stays discreet in a wide shot, so judge it on a 1:1 crop.

### Materials by property
Judge each material on a full-resolution crop against the photo, one factor at a time. Look for the property, not the name of the subject.
- **Satin surface over a scattering core** (skin, wax, light leather): weak small-scale subsurface and a moderate coat of variable roughness. Strong subsurface plus strong coat gives a plastic look. Vary the tint with exposure or height, broken by noise, and keep matte areas.
- **Thick, saturated, scattering material** (coloured wax, translucent rubber): low subsurface with a short radius dominated by its own colour, otherwise the tint washes out. A base colour that is too light drifts pale: lower its luminance and compare the median of a crop with the reference.
- **Viscous material that flows or covers** (lava, molten wax, mud): one continuous sheet, with runs grown in the same grid, wider near the tip and thick like a drop. Separate drops placed on top read as add-ons. If the resting height varies, extend the edge with a skirt that dives under the support, so neither gap nor shadow line shows.
- **Granular or fibrous aggregate** (soil, pressed board, felt): relief at two scales, flattened, with narrow crevices and amplitude that varies by zone; dome-shaped lumps read as glued beads. Give fibres a noisy local orientation, since warped ridged noise looks like fingerprints. Coat only in wet patches.
- **Dark material that turns grey or plastic**: lower the base specular first and limit the coat to the truly wet or oily zones; a broad specular veil washes out dark hues under a large light. Compare with and without specular before touching the colour.
- **Thin translucent membrane** (petal, wing, paper): a noisy periodic wave at the edge, veins or folds that fade toward it, some translucency. Above a dark element it tints it by bounce: reduce translucency and colour for rays other than camera rays. Lay part of the pieces so that the camera sees faces and not only edges.
- **Striped or layered band** (wood, rock, laminate): variation along one dimension across the width, altered zones, marked relief, moderate waviness; too much waviness reads as a ribbon.
- **Porous material** (foam, sponge, pumice): cells at two scales warped by noise, light walls and shaded bottoms, peaks stronger than hollows. A pale low-contrast photo reads as sand or cork.
- **Gel or liquid resting in a hollow** (resin in a mould, water in a basin): generate its surface with exactly the same sampling as its host, as host + offset; two different grids give white fringes. Hide the shell by lowering the bottom, never by raising the surface.
- **Section with a radial structure** (trunk, cable, bone): carry the tint in a normalized-radius attribute and use a continuous polar embedding (r, cos, sin), which has no seam. Small inclusions in colour only; in relief they read as drops.
- **Cut through a layered material** (trunk, laminate, cable): treat outer walls and cut faces separately through mesh attributes. Walls keep their own surface, with a transition where the core shows through; cut faces get the internal structure. The visible difference between the two, more than subsurface, shows that the object was cut.
- **Printed, burnt or worn marks**: one mesh attribute drives both relief and material, along a noisy axis, with interruptions.
- **Light, translucent material rendered with a transparent film** (ice, gel, mother-of-pearl): transmission and a strong coat see the empty background and come out as grey metal. First render the object against its real background, which keeps true refraction. If the layer must stay separate, replace transmission with a short translucency, reduce coat and specular, and judge the plate over its real background, not over black or a checkerboard. Deliver the fix as an idempotent script limited to that material.
- **Tells to look for in close-up**: wax (roughness too uniform), varnish (coat too strong), glaze (a matte surface under one broad continuous reflection: compare extent and sharpness of highlights, not only colour), modelling clay (no layered translucency), one uniform saturated hue (no variation from core to edge).

### Textures and projections
- Photo texture on the side of a volume: a box projection with the wrong proportions, or an unwrap around the axis, stretches grains into fibres. Keep the width/height ratio of the image in the scale and judge at 100 %.
- Check the pixel size a texture generator really returned before planning a close-up on it.

### Replacing a build function
Run the new function with the old parameters first and check that the render is identical, then change one factor at a time. A fuller geometry under a pose computed by rays can create interpenetrations: run the overlap check again and adjust the clearance of the pose.

### Light recipes
- Value hierarchy: lower fill, bounce, wall lights and world intensity before adding key. Place rims per shot from the camera→subject axis (behind the subject, on either side) rather than one fixed rim for the whole film. On an animated light, keep the cues and apply the gain to its keys and handles; setting only the energy value is undone at the next frame change. Remove animation only in an authorized static bench.
- Catch light in an eye or glossy face: a small area light near the camera, slightly on the key side, invisible to camera and diffuse rays (specular only), aimed at an area props do not hide. Its reflected luminance follows energy per area: shrink size and energy together for a sharp, unburnt point.
- Light volumes (steam, haze): a box with a volume shader whose density is a radial falloff around a wavy axis × a vertical profile × thresholded noise, with shadow visibility off if it must not darken the set. Animated 4D noise evolves at (W speed x scale) per second: keep that product low, move the domain slowly and curl it by domain warping. Project its position into the camera (`world_to_camera_view`) and check occlusion by the subject before rendering.
- **Reflections that do not show.** Render each light group alone. Faces turned to the camera reflect nothing when no source sits near the camera axis: add reflection-only sources (diffuse off) linked to the material, and a relief of its own on the coat at two scales, broad for patches and medium to break them. Measure the share of bright neutral pixels against the photo, per material. Fine grey sparkles raise that measure without looking wet or oily, and they shimmer in motion: match number, size and softness of the highlights to the reference.
- **Reflection sources set per framing family.** A large reflection-only source that gives good patches in a wide shot covers a whole run in close-up and reads as lacquer or metal. Keep two settings (tight, wide), switched by constant keys at the cut, and the same one on both sides of a match without a cut. Compare two strengths on a close-up AND on the final shot: too far the other way, the material turns matte.
- **Back light that burns a white patch at grazing angles.** Separate a large source without reflection (light, steam) from a thin strip seen only in reflections (the edge line).
- **One material too pale under the key in wide shots.** Exclude it from the key through a receiver collection that lists only the excluded objects, and give it a weaker, smaller copy of the key linked to it alone. In Python the link state is set on the items of the receiver collection; check it after reopening.
- **Rims on a dark background.** Link them to the subject and narrow the spread of area lights, or they light the wall and the floor. Lower top and fill before touching the key.
- **Emissive screen or display.** A pane that refracts in front of it scrambles its content: put a clear coat on the display material instead.

## 10. Detailed set: prove the level on one frame
1. Pick a representative framing from the references and its depth planes: foreground, midground, background. Decide which details must read at delivery resolution; concentrate richness in that frame instead of building a large simplified world.
2. Separate the detail scales: masses and silhouettes, construction relief (openings, trims, insets), props and vegetation, then surface wear. Geometry the camera sees at meso scale is modelled (with `three-d-modeling`), not painted.
3. Choose procedural construction and library assets by the quality actually visible; record licence, URL and file hash of every download. PBR surfaces and detailed props can complement scripted architecture without invalidating a procedural demonstration.
4. Match sky, key light and practical sources to the chosen mood, and check on the image that each practical lights something. Document art-direction cheats (for example a sun disc offset from the key light's direction) instead of presenting them as physically exact.
5. Render a draft, examine full frame and crops, fix composition and materials before raising samples. A clay render confirms real relief; object or triangle counts never prove image quality.
6. Deliver the still and its reproducible scene, then wait for approval when the still is a milestone. Freeze it before the next stage (`procedural-blender-animation/references/visual-quality-contract.md` §7).

## 11. Integrated effects: readability and budget before the full sequence
1. Start from the real scene and its current clock, with versioned assets, paths, cameras and caches. Check first that the data are evaluated at the chosen frames; a positive count does not prove they are visible.
2. At constant framing, compare camera projection, occlusion, size in pixels and contrast against the background. Only then isolate shader, light, density or anisotropy. Do not move an effect toward the hero when its cause lies elsewhere in the set.
3. Check whether drops or particles are already stretched analytically from the shutter. Compare that family with and without motion blur: a second blur can cost a lot and weaken the streaks. Do not switch blur off for the subject or the camera.
4. Render a witness at delivery resolution, then a clip of about 3 s, before any full sequence. Do not deduce full-size time from a proxy without a control measure. One render at a time on the compute device (`procedural-blender-animation/scripts/gpu_lock.py`); give the others CPU work.
5. Estimate by family: T = sum(frames of the family x measured time per frame) + loading + encode. State resolution, sampling, active caches, cold or warm start, peak memory and outside load. Measure again if paging or a concurrent job changed between A and B. If only the heaviest shots were measured, present the uniform extrapolation as a risk scenario, never as a forecast.
6. Hand over a replayable look module with its parameters, input hashes and A/B evidence. State the order: initial look, integration of effects, then the post-integration hook if lights or collections are created by the integrator. Make hooks idempotent, record their targets and check light-linking members after reopening. An old clip or a scene edited by hand does not qualify the new version.

### Diagnosing an effect in the frame
- **Rain or drops missing from a reverse angle.** Project the emission domain into each shot camera before changing the shader: a volume that follows the hero can sit entirely behind the camera. If needed, propose a local window over the event, anchored to the same world weather field, and check the cuts.
- **Sub-pixel drops.** Measure their projected width at final resolution on a 1:1 crop. Try a minimum width driven by the active camera with opacity compensated by coverage, rather than more particles; keep any artistic gain separate, since points that are too bright read as snow.
- **Incoherent volume streaks.** Establish the unit of the exported velocities (cells per second, metres per second or displacement per frame) by measuring a displacement of the cache. Convert with the real voxel size and frame rate, then apply the story time / render time ratio for a slow motion. Do not copy a velocity scale when the domain or its resolution changes.
- **Intermittent effect that leaves a black silhouette.** Zero emission is not transparency: check opacity and visibility between pulses, and the transitions on consecutive frames.
- **Flash that reveals artefacts.** Isolate its contribution to drops, set and particles. Light linking can keep its effect on the source without burning the nearest drops; check defocus discs, surfaces and faces before raising samples.
- **Costly but invisible mist.** Compare the shot with the volume hidden, then at zero density; measure time and image difference. If the gain is proven, set a level of detail per shot, not where the volume carries the action.
- **Hidden fire or capped plume.** Compare projection, obstacles, height of the active volume and persistence until the cut. If more density only gives a dark mass behind an obstacle, stop shader variants and send a staging/simulation diagnosis; an extra light does not create a visible flame. See `procedural-blender-animation/references/physics-simulation.md`.

### White flames, glowing smoke and close-ups of an emissive volume
1. On one frame, isolate the volume's emission from the fill lights. If hiding the volume removes the glow and changing a light does nothing, fix the emissive shader first.
2. Inspect the evaluated graph and its keys: range of the flame or temperature attribute, non-linear transfer, gain, ceiling, then view transform. A ceiling never reached changes nothing. Reduce the gain and concentrate emission in the hot core before changing global exposure. A white core during an impact is acceptable only if its duration is intended.
3. If smoke is bright despite soot, compare internal emission alone, then with the fire lights. When emission already lights the volume, try excluding it from the support lights while they still light the set. Declare the cheat and apply it after the lights exist.
4. Check again in close shots with their real depth of field: a structured fire in a wide shot can become a flat blur behind a face. Make any per-shot attenuation explicit and replayable, and test a clip that crosses the cut.

### Procedural flames in a volume (hearth, torch)
- **A wall or blurred columns**: seen from the front, the volume integrates the whole depth, with density wherever noise passes the threshold. Use a sparse 2D fuel mask whose influence decreases with height, ridged noise for crisp tongues, domain turbulence that grows with height and a narrow density threshold. Judge a close-up AND a wide still.
- **Colour**: a ramp taken from the reference or the fuel (dark red to warm white for wood, blue for gas) driven by heat = core x (1 - height). Too much emission turns pale or white under a neutral transform.
- **Speed**: pre-scale the coordinates and keep the noise scale at 1 so that the fourth dimension reads in units per second; measure optical flow on the flame pixels, in frame heights per second, on the reference and on the render at the same framing.
- Lights attached to flames a few centimetres from a subject burn it and its support quickly: start very low, and flicker with incommensurable sines.

### Haze cards and scattered sets
- Never put a low horizontal haze plane in front of a low camera: hard bands at the foot of objects make them float. Use vertical cards that fade to zero at the ground, with all four edges softened where they cut a hill or a wall. "It floats" or "dirty texture" often comes from that and from missing shadows, not only from real gaps: measure both.
- Place scattered elements by ray casts on the real terrain (several rays over the footprint, sunk according to slope) and reject a ground hit that is implausibly low. Consume the same random draws for rejected elements so that the layout stays stable.
- Preview cost: measure shadows and subdivision separately. In a large scene shadows can cost more than everything else; for a character made of rigid parts, bake the subdivision once at build time.

### Outlines and heavy post-processing
- Outlines in post: silhouettes from the second derivative of 1/depth (no lines on grazing planes), object edges from the object identifier pass, filtered by a list of inked objects. Purely emissive or blended materials may write nothing, or noise, in normal and custom passes. Cryptomatte needs a 32-bit EXR, since 16-bit storage destroys its identifiers; when reading a multi-part EXR, name the part explicitly.
- Move heavy full-resolution post out of the render process: EXR plus a companion file written last, and CPU workers that claim a frame by atomic rename. The render device no longer waits.
- Keep linear EXRs for witnesses that need grading; do not impose them on the whole sequence if the delivery chain does not read them.

## Set extents and light placement
- Low and grazing angles reveal the ends of the backdrop, the floor and the world. Check the set's extent through every camera, not only the wide shot.
- Enlarging the set can bring lights close to a wall and create hot spots. Re-check light placement after any change of set scale.

## Diagnostic tree
- Does the subject read poorly?
  - Test values and hierarchy at constant framing/pose.
  - If geometric occlusion: ask staging/animation; do not move the subject yourself.
- Does the material look inconsistent?
  - Also under a neutral control: isolate shader, texture scale, UVs and normals with the relevant owner.
  - Only under one light: isolate direction, size, intensity and exposure.
- Is the still clean but the motion unstable?
  - Compare neighboring frames and real-speed playback, then without denoise if possible.
  - Varying noise: compare sampling; flickering detail: examine frequency, filtering and resolution.
  - Smearing or detail loss: isolate processing, blur and transparency according to the features present.
- Does the export differ from the preview?
  - Compare color management, alpha, composite order and encoding with identical controls.
- Is the cost incompatible with the budget?
  - Measure what dominates; propose a visible trade-off to the pilot instead of silently lowering the target.

## Neutral evaluable exercise — NOT EXECUTED
Create a test bench with three abstract surfaces whose behaviors must be distinguishable.
Choose palette, PBR/NPR/hybrid style and lighting from a written intent, with no imposed style.
Declare scale of detail, readability criteria, invariant parameters and local budget.
Produce a control, two variants with isolated factors and a short animated clip revealing a temporal risk.
The animation may come from an authorized test rig; no character acting is required.
Evaluate material distinction, value hierarchy, consistent scale, detail stability
and match between the composite and the available encoded output.
Record sampling/denoise; DOF, blur and light linking may be excluded with a reason.
Evidence: bible, manifest, comparisons, playback with timecodes and cost measurement.
`PASS` requires criteria actually examined; defect `REVISE`, missing dependency `BLOCKED`.
Without playing back the media, temporal stability is `NOT_OBSERVED` even if the stills are sharp.
Initial status: exercise proposed, not executed; no render or Blender result is claimed.
