# FX and simulation: credible, scoped, proven before the budget

Load this when something must react to a force (wind, gravity, impact, heat) or when the brief asks for fire, explosions, smoke, dust, rain, spray, sparks, debris or speed effects. Effects serve the story: each one has a visible cause and a consequence the viewer reads. Fill `templates/fx-contract.md` per effect and keep it in the quality contract.
This file is the **decision and proof** guide: whether to simulate, what makes an effect credible, caches, cost, proofs. The solver guide (which solver, custom GPU solvers, fire, vapour, settling, integration in the film) is `references/physics-simulation.md`.

## 1. Simulate or approximate: decide on purpose
| Situation | Default | Approximation is fine when |
|---|---|---|
| Passive response to a force: cloth, ribbons, paper, foliage in wind, falling or colliding objects, debris | simulate (cloth, rigid body, particles) | the motion must be exactly art-directed, or the element is tiny on screen; test it in motion against a reference |
| Gas: smoke, steam, fire, explosion fireball | simulate a gas domain, sized to the shot | a distant or brief element; stylised art direction; a light steam wisp built as an animated volume |
| Liquid: pouring, splashing, waves | simulate if the liquid is a subject | spray and droplets as ballistic particles; surface ripples as displacement |
| A fall whose body and contact the viewer can follow | simulate, timed from the wanted impact frame | many small bodies (rain, gravel, confetti): statistical or ballistic motion, impacts where visible |
| Shapes born from a flow, fold, growth, tear or crush | simulate from the first version, even if still on screen | seen from afar: scan, sculpt or procedural relief |
| Machines, vehicles, objects on known paths | deterministic integration (`references/mechanical-motion.md`) | — |
Hand-made waves, sine noise or uniform scaling on something that should react to a force read as rigid and fake. A stylised effect is valid when the brief asks for it and the still and micro clip are approved in that style.
- When a passive element is in the brief, propose simulation yourself (the client may not know the engine has it) rather than waiting to be asked.
- Sort the whole film before production, shot by shot (clear gain, if the budget allows, keyframes are enough), and test one or two shots side by side in their own camera: `references/physics-simulation.md` section 1. Solver by need: section 2 of the same file.

## 2. What makes each class credible
| Class | Cause and source | Forces | Life cycle | Scale and timing cues | Interactions | Cheap tell |
|---|---|---|---|---|---|---|
| Fire | a fuel surface, ignited for a reason | buoyancy, draft, wind | flames emit, rise, break into smoke | bigger flames flicker slower; height tied to fuel | moving light and shadows on nearby surfaces, reflections | glowing spheres; uniform sine flicker; no light on surroundings |
| Explosion | a source with a reason (fuel, pressure) | pressure front, then buoyancy | flash, fast expansion, fireball turning to smoke, slow rising column, falling debris | large blasts read slower; debris arcs are ballistic | flash lights the whole set, dust kicked up, shadows from the fireball | coloured balls + bloom + scale-up |
| Smoke, dust | emitter at a surface or impact | buoyancy, wind, turbulence | thick at the source, thins and spreads, dissipates | billows grow with distance from the source | self-shadowing, shadows on the set, occludes the background | a sliding noise card, constant density |
| Rain | weather; consistent across the shot | gravity, wind angle | drops fall as streaks, splash, run off | streak length follows speed × shutter | splashes, ripples, wet materials, drips under edges | particles with no splashes; a wet floor with no rain source |
| Spray, splash | an impact or moving body in liquid | gravity, drag | sheet → ligaments → droplets → wetting | droplet size and arc match the impact speed | wets surfaces it lands on | droplets that never land |
| Sparks | friction, impact, electricity | gravity, drag, bounce | short bright life, cooling colour | streaks come from motion blur, not long meshes | brief light on nearby surfaces | slow floating dots |
| Debris | fracture or impact | gravity, collisions | burst, arc, bounce, settle | size distribution; heavy pieces fall first and settle | dust at impacts, contact shadows | identical cubes, no settling |
| Speed | the subject's motion | — | — | motion blur from the shutter, parallax, camera follow | the environment moves past | speed lines or shake without a stylistic or physical reason |

## 3. Story scale versus render scale
- Build and simulate at the story's real-world size. Gravity-driven motion scales with time: an object k times smaller falls and splashes in about 1/√k of the time, so a large event simulated small looks like a miniature.
- When the shot is slowed down, author everything in story time and remap time at bake (see `references/techniques.md`, time remapping). The Blender fluid domain also exposes a Time Scale setting (manual: "Low values result in a slow motion simulation"); check it against the shot's remap, never both silently.
- Check the effect's projected size in the delivery camera before tuning it: an effect hidden behind the subject or outside the frame is wasted budget.

## 4. Caches: deterministic, versioned, resumable
- Bake to a versioned folder named with the effect, version, seed and frame range; never overwrite an approved cache. Record Blender version, seed and a hash of the settings.
- Start the cache before the first frame of the shot (pre-roll: a point cache start frame one or two seconds before the shot, negative if needed) so the effect is established when the shot begins.
- Give each delivery frame one explicit cache file and story time; sub-frame samples never share a file name (`references/physics-simulation.md` section 8).
- Rebake after any change of geometry, collider placement, scale or frame range; a rebuild of the scene does not recompute an old cache.
- Determinism check: bake twice (or on two machines) and compare samples at a few frames before relying on resumed renders.
- Blender fluid caches have Replay, Modular and All types, and a Resumable option that writes extra data to resume baking (Blender manual). Choose deliberately and note it.
- Point caches of cloth, soft body, particles and rigid bodies that are not on disk are saved inside the .blend; on 5.3 an in-memory cloth bake stayed baked after save and reopen in a separate process (asserted by the recipe `cloth_cache_after_reopen` of `scripts/blender_recipe_check.py`). Fluid domains and Geometry Nodes simulation or bake nodes are not covered by that recipe: `scripts/blender_scene_audit.py` reports a Replay or unbaked fluid domain as unbaked and Geometry Nodes bakes as not observed.

## 5. Cost and level of detail
- Measure cost per frame on representative frames at final settings: volumes, refraction and motion-blurred volumes dominate.
- Fit domain size tightly to the visible effect; set resolution from its screen size, not from a habit.
- Distant effects can be cheaper approximations once the close version is approved; keep the same colour, speed and scale cues.

## 6. Proof ladder before any large budget
1. **Unit test in an empty scene:** one emitter or object and one force, bake briefly, print measurements (displacement or tip sag, spread, standard deviation of the motion, maximum jump per frame, lifetime). Sweep values in one run. Defaults often produce no visible effect; cloth mass is set per vertex in Blender (Vertex Mass), so total mass grows with resolution.
2. **Probe in the real scene:** same measurements on the evaluated objects of the integrated scene, in the file the renderer opens. For a quick motion read, render a fast-engine crop of the area as a sheet of consecutive frames (with volumes hidden).
3. **Still proof:** one key frame at final look, reviewed against the reference at the same quality target as the rest of the shot.
4. **Micro clip of about 3 s** at delivery frame rate and final look, watched in real time by the named reviewer, plus dense frames around birth and dissipation.
5. Only then the full shot. Never tune a simulation by re-rendering full beauty frames.
Criteria at each step: visible at delivery size; no interpenetration with supports; no explosion or one-frame jump; established at the first frame; light, shadow and reflection interactions present.

## 7. Tested Blender recipes (5.3; re-check on your version)
`scripts/blender_recipe_check.py` exercises these on the local Blender without rendering.
- Create force fields with the operator: `bpy.ops.object.effector_add(type='WIND', location=...)`, then `bpy.context.active_object`. A bare empty from `bpy.data.objects.new(name, None)` has no usable field (`field` was `None` on 5.3; the recipe `wind_effector` asserts "None or type NONE").
- The Wind field pushes along the force object's local Z axis (Blender manual). Orient it (for example from a direction vector with `direction.to_track_quat('Z', 'Y')`), then verify the direction on a short test bake by printing displacement.
- Bake in background: `with bpy.context.temp_override(scene=scene): bpy.ops.ptcache.free_bake_all(); bpy.ops.ptcache.bake_all(bake=True)`, then check `point_cache.is_baked`.
- Pin cloth through a vertex group set as the pin (mass) group of the cloth settings.
- Tuning cloth in wind (sweeps, damping, gusts), scoping global bakes and checking embedded caches: `references/physics-simulation.md` section 3.

Anything else (gas domains, liquid meshing, Geometry Nodes simulation zones) must be checked in the official manual and API of the installed version and proven by its own micro-fixture before it is presented as a recipe.

## 8. Settling stacked or resting objects: acceptance
The recipe (ray-cast top piece, short bounded drops, stiff proxies, bottom to top, fallback per piece, timebox) is in `references/physics-simulation.md` section 4. A settled stack is accepted on these checks:
- **Both directions:** interpenetration below a visible threshold *and* maximum gap between each piece and its support, both set from the size of the object; prove it with a side close-up before/after.
- **Every vertex, not a sample.** A piece placed from a few thousand sampled points lets a crest of the support slip between two samples and end up inside the piece above. Run the dense check after placement.
- `BVHTree.overlap` reports intersecting *surfaces*: a legitimate resting contact also shows up, and inflating or shrinking a mesh does not give a superset of the pairs. Tolerate a contact by checking that the area only moved upward in the frame of the piece below, not by comparing triangle sets.
- **If raising the clearance does not change the measured penetration depth, the fix does not reach the fault.** Typical causes: the correction only pushes points that are still near the surface (its search range is shorter than the penetration), or, on a thickened (solidified) sheet, it is driven by the wrong shell and pushes the other one in. The shell that touches the support must govern the lift.
- **The rest state is static:** no simulation modifier, cache or rigid body world left, and an unchanged render cost.
- A directed assembly stays keyframed and physics settles its rest state; a free fall seen on screen is simulated and judged with the fall criteria of `references/physics-simulation.md` section 1.

## Pitfalls
- An effect without a visible cause reads as a showreel: vapour comes from a visible hot or damp source (an engine, a bath, wet ground), wind from a direction the set explains, and all touched elements agree on its direction.
- A catalogue of effects is not a story. Tie each effect to a discovery, threat, action or consequence (`three-d-staging`).
- Glow and bloom do not make fire; they hide the lack of shape and light interaction.
- Volumes render as opaque boxes in fast viewport previews: hide them there or judge them in a real render.
- A stalled render or a frozen shot shows up as byte-identical consecutive frames: `scripts/approval_manifest.py sequence` reports such runs; intended holds are fine.
