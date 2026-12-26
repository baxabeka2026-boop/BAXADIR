# Workbench — Use-Driven Modeling

## 1. Asset matrix
Build the columns: use, requirement, test method, evidence, owner, local threshold.
Distinguish still render, deforming animation, rigid object, simulation and real-time delivery.
A use that was not requested does not justify a preventive overhaul of the whole asset.
Inventory provenance, license, attribution obligations and whether the sources may be redistributed.
If rights are unknown, isolate the asset and ask for a decision; do not assume permission.
Define dimensions, working unit, origin and transform conventions according to the project's interfaces.
Output: asset sheet with unknowns kept separate from facts.

## 2. Blockout and proportions
Build only the masses that determine readability, footprint and function.
Compare dimension ratios; avoid an absolute number with no unit or justification.
Prepare the relevant orthographic views and perspective views representative of the delivery.
Observe the silhouette as flat fills, but also the plane changes that matter to the form.
Add a size gauge or reference dimension; do not trust the viewport zoom.
Keep comparable views across versions to tell a correction from a mere reframing.
Output: reversible blockout and a proportion review before detailing.
If a specific reference defines the target, explicitly compare silhouette, mass ratios and the structure of the face or distinctive zone before detailed rigging. Having the right colors and a few distinctive features is not enough to qualify fidelity.

## 3. Blockout test at the extremes of use
Ask the rig/animation owner for a list of the ranges of motion and contacts actually required.
For a rigid object: test travel, clearances, assemblies and the closest views.
For a soft object: test the relevant bending, twisting, compression or extension, without imposing everything.
Plan for critical combinations; two axes that are acceptable separately can fail together.
Test at least one in-between pose if the use is animated and the tools are available.
Document the position or pose, blockout version and symptom; do not confuse a mesh defect with a rig defect.
A test copy or temporary deformer is allowed only within the agreed scope.
Output: risk table attributed to mesh/rig/animation/undetermined.

## 4. Topology strategy
Rigid surfaces: keep the intended breaks and flatness, check visible bevels and reflections.
Soft surfaces: organize the geometric flow around the required deformations.
Mixed zones: define transitions and interfaces instead of spreading a uniform density.
Choose triangles, quads or n-gons based on downstream operations, not on moral preference.
A model from sculpting or procedural construction needs retopology only if its use requires it.
Compare the cost of a local repair, rebuilding a zone or rebuilding the whole.
Declare the modifier stack and evaluated geometry actually delivered; the control mesh can hide a high cost.
Output: topology decisions and zones not to be modified without agreement.

## 5. Integrity and diagnostic shading
List unintended duplicates, degenerate faces, orientation, holes and intersections according to use.
Do not close a functional opening just to satisfy a generic test.
Under a uniform diagnostic material, vary the light direction without changing the mesh.
If the silhouette is good but the reflection breaks, isolate normals, hard/soft edges, then local geometry.
If the problem persists in silhouette, do not hide it with normals or texture.
Do not systematically add subdivisions or bevels: compare against the budget and viewing size.
Output: before/after captures and annotated intentional exceptions.

## 6. UVs, groups and interfaces
UVs: examine seams in the relevant views, stretching on landmarks and relative density according to visibility.
Overlaps are allowed if intentional and compatible with the required texture pipeline.
Check UVs under deformation if textures must follow a soft surface.
Material groups: provide stable IDs and named zones; lookdev defines the shader.
Do not create a dependency on an arbitrary number of materials or a single technique.
Pass on the intended texture scale, contact zones, landmarks and surfaces that must not be modified.
Any topology change that invalidates downstream data requires agreement, a version and a transfer strategy.
Output: interface inventory with no ambiguity about what changed.

## 7. Budget and variants
Ask for the relevant metric: faces, evaluated vertices, memory, texture size or measured time.
Record the configuration and context of a measurement; do not turn a local result into a general guarantee.
Create a simplified variant only for an identified use.
Compare at the defined framing, distance or screen-size threshold; look for silhouette and reflection changes.
For a planned variant transition, examine the transition itself if a consumer is available.
Output: version/use/cost/visible-difference table, not just a reduction percentage.

## 8. Delivery and handover
Keep the source mesh and distinguish editable source, evaluated geometry and export.
If export is required, do a round trip in the accessible destination: dimensions, normals, UVs, groups.
If the existing rig depends on the topology, test the agreed interface before replacing the source.
Never declare a target software validated if it was not used.
Output: versioned files, proof of opening or an explicit limitation, risk handoff.

## 9. Choosing between classic modeling and GPU simulation
Sorting question: can dimensions and a few operations describe the shape, or does it result from forces, contacts or growth?

| Shape | Method |
|---|---|
| Sharp edges, fitted parts, repetitions, surfaces of revolution | Classic: profiles, booleans, bevels, arrays, Geometry Nodes |
| Stable sculpted volume (face, isolated rock, figurine) | Classic: sculpting or a distance field, then relief and texture |
| Matter that flows, melts, stretches, sags | GPU simulation: viscous sheet or chains |
| Thin membrane that wrinkles, curls or grows (leaf, petal, skin, thick fabric) | GPU simulation: differential growth, elasto-plastic bending |
| Soft body that squashes, settles, recovers | GPU simulation: deformable body with preserved volume |
| Aggregate of grains or fibres | Distance field of thousands of elements; GPU when the count requires it |
| Eroded terrain, snow, sand, deposits | Scan or noise from afar; flow or accumulation simulation up close |

- GPU computing (for example CUDA kernels) is a means of calculation, not a modeling style: it serves to **obtain the shape through its process**. For a rigid part it brings neither precision nor speed.
- Simulate still states too: a drape, a fold or a run at rest is the end of a movement. Keep the intermediate states; they serve if the element moves later.
- Simulation gives the large and medium shape; fine detail comes from a photo texture or a relief. Do not raise the resolution to replace a texture.
- Prepare the mesh for what follows: constant vertex count, UVs and rest position kept, otherwise material and motion blur break.
- Bounded time: if two short tries do not give a recognizable shape, simplify the physical model or go back to a drawn shape, and record it.
- Without a compatible device: the built-in Blender solver, the same method on the CPU at reduced resolution, or a drawn distance field. State the delay and the ceiling of realism.

Solvers, traps and the way back into Blender: `procedural-blender-animation/references/physics-simulation.md`.

## 10. Building irregular shapes by script
Generate meshes outside Blender (vertices, faces, attributes in a data file) and let Blender assemble the scene. Each element rebuilds alone, then everything that rests on it.
- **Aggregate (granular, fibrous, crushed)**: distance field = smooth union of thousands of small curved capsules at several scales inside an irregular envelope. Keep the union smoothing very small or grains melt into wax; ridged noise breaks the look of beads. Store a random identifier per grain for colour.
- **Layer that covers a support**: distance to the support, closed then smoothed, minus a thickness, with runs joined smoothly. One mesh, exact contact. Thickness must be non-zero at the edge, or the border is ragged, and keep a minimum under a load, or the layer is pierced.
- **Shape of a run** (lava, wax, paint): width, tip and spacing come from viscosity, slope and supply; vary size and spacing between runs. Submit the silhouette to the fresh-observer test of the `SKILL.md` pitfalls.
- **Thin plate cut from a material**: irregular edge, surface distinct from core, true thickness, slight bend on its support. A thick disc with a smooth side reads as a token however well textured.
- **Wrinkled membrane**: start from a flat grid and grow the margin along the edge direction only, almost without gravity, between a floor and a ceiling. With normal gravity you get a hanging sheet.
- **Band whose edges differ in length or stiffness** (ribbon, seaweed, trim): give each edge its own growth and the band a stiff bending; keep the ends free to curl.
- **Rigid part resting on a relief**: find the lowest plane above the height map with bounded slopes. That is the stable equilibrium, at once, without a physics engine.

**Fitting a photo**: deduce camera distance, height and horizon from several cues before fixing dimensions; render an identifier pass and draw its outlines over the photo at each iteration.

**Draping by ray casts over a stack** (layer on layer, run over a ledge): push the clearance to the nearest point in the direction away from the support, not along the sheet normal, which gains nothing on a horizontal ledge. Declare a point inside only beyond a margin of the clearance; a bare sign test misclassifies points near shell edges and causes runaway or lumps. Never end a hem or a run exactly on the ledge below.

**Soft contact under a resting object**: an interpenetration that does not change when clearance grows comes from elsewhere. Check a rigid pose computed on sampled points with all vertices; for a lift computed per vertex on a thickened mesh, take the limit over both shells, since the upper one governs. Before guessing, cast a ray from the camera to identify the object seen at a pixel.

**Checks**: the nearest point + normal test gives false positives on thin parts; confirm by ray parity in several directions and compare the reported depth with the part's thickness. Replay the whole build before delivery and compare hashes: a partial cache hides a step that was not run again.

**Blender traps in scripts**
- After a boolean applied by script, the mesh often keeps an empty material slot at index 0: appending a material puts it in slot 1 and faces render without it. Clear the slots before assigning, then compare the material indices of the faces with the slots.
- In recent versions the Curve to Mesh node no longer applies curve radius by itself: connect the radius to its `Scale` input, or tubes keep a constant section with blunt ends. Check on the installed version.
- Curve with a bevel object: the X of the profile follows the horizontal normal of the curve, the Y the vertical. Describe a flat ribbon with its width in X; reversed, it stands up and goes through its support. Measure the lowest point after conversion.
- Brushed metal: anisotropy only makes sense with a chosen tangent (from a UV map aligned with the brushing). A large flat metal part under a broad key reflects only the source: break it with roughness zones and plan a dark flag.

## 11. Parts that drive each other
The owner of the mechanism also owns its motion (`procedural-blender-animation/references/mechanical-motion.md`).
- **Gears**: same module for both wheels; centre distance = module x (teeth A + teeth B) / 2 for external gears; speed B / speed A = - teeth A / teeth B. Set the phase so that a tooth falls into a gap.
- **One input**: a master parameter (angle or time) drives every part through drivers or functions of time; separate keys drift.
- **Stepped motion** (escapement, ratchet, cam): write the law stop, impulse, stop, with a short settle; continuous rotation makes it read as a motor.
- **Check**: volume intersections over at least one tooth pitch at about ten positions, subframes included, then visible play in close-up.
- **Reverse illusion**: a wheel that advances more than half a tooth pitch per frame seems to turn backwards; slow it down, frame it differently or rely on blur.

## Diagnostic tree
- Is the form wrong in silhouette?
  - Yes: fix masses/proportions or ask for brief clarification before detailing.
  - No: does the defect appear only under lighting?
    - Yes: isolate normals and hard/soft edges, then curvature and local density.
    - No: does the defect depend on a pose?
      - Yes: compare rest, extreme and in-between; distinguish mesh, weights and rig controls with its owner.
      - No: does the defect depend on a texture?
        - Yes: compare UVs, scale and shader with lookdev, one variable at a time.
        - No: examine export, units and the evaluated stack.
- Is the budget exceeded?
  - Measure source and evaluated; remove non-visible cost before simplifying the useful silhouette.
- Does a fix break downstream?
  - Suspend the replacement; get a new interface approved or propose a compatible repair.

## Neutral evaluable exercise — NOT EXECUTED
Design an abstract assembly with one rigid part and one part meant to deform.
Choose dimensions, style and method yourself; no character or legacy asset to reproduce.
Declare three uses, the relevant ranges of motion, a local budget and silhouette criteria before building.
Deliver blockout, extreme tests, source mesh and required interfaces; UVs/LODs only if justified.
Examine the form at rest, in two relevant extreme cases and in an in-between if the use is animated.
Evaluate target proportions, preservation of functional zones, absence of unintended shading defects,
measured cost and observed compatibility with the available downstream data.
Expected evidence: dimensions, comparable views, identified tests, counts and versioned source.
A single capture at rest does not satisfy the deformation test.
`PASS` only on criteria actually observed; observed defect `REVISE`.
Unavailable dependency `BLOCKED`; check not performed `NOT_OBSERVED`.
Initial status: exercise proposed, not executed; no asset, rig or export is declared tested.
