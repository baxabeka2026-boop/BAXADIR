# Physics: solver guide

Load this once a motion or a shape has to come out of forces: wind, falls, gravity, cloth, paper, hair, water, smoke, fire, objects knocking together, matter that flows, folds, grows or tears.
This file says **which solver, how to run it and how to bring the result into the film**. Whether an effect is worth simulating, what makes it credible, how caches are versioned and which proofs come before the budget are in `references/fx-and-simulation.md`. Paths that follow mechanics are in `references/mechanical-motion.md`.

Every number below is a ratio, a file-format fact or an order of magnitude to re-measure. None is a setting to copy: scale, mass, mesh density and frame rate change them all.

## 1. What to simulate
- **Organic matter and shapes born from a process** (flow, fold, growth, tear, crush) are simulated from the first version, even when they stay still on screen, as soon as that process or the irregularity it leaves is readable at the planned size and style. Seen from afar, stylised or scattered in numbers, they are scanned, sculpted or instanced. What can be described by dimensions is modelled classically. Sorting table: `three-d-modeling/references/workbench.md`.
- **Passive motion is simulated when its visible interactions require it** (contacts, collisions, draft, advection, occlusion), then checked in the real scene. A regular wave or noise replaces neither inertia, nor contacts, nor the reaction of a material to a force.
- Procedural motion stays right for mechanical rotation (blades, wheels), the slight drift of foliage at rest, slow light vapour (a volume with animated noise), and anything the acting must direct exactly.
- **Go through the reference or the animatic before production.** For each shot, list the visible phenomena (flames, smoke, pouring, melting, soft falls, drops) and class each one: *simulation with a clear gain*, *if the budget allows*, or *keyframes or a rigid body are enough*, with the intended method and its dependencies. Test one or two shots first, current version beside simulated version, in the shot camera; generalise only the verdicts "better". Only directed gestures stay keyframed (a pop-in, a sliding tray, a tool held by an unseen hand).

### Falls and impacts seen on screen
- **Simulate a fall when the viewer can follow the individual body and its contact**: readable gravity, impact, small bounce, rotation, deformation according to the material, stable rest. A keyframed fall then reads as an object being placed, without weight. Treat numerous small bodies (rain, snow, gravel, confetti) statistically, with impacts where they are visible. Mark the falls that are still keyframed in the animatic as provisional.
- Keep the directed timing by choosing the drop height and release time from the wanted impact frame (t = sqrt(2h/g), with any slow motion applied to the simulated time), not by keyframing the path.
- When a reference sets the timing, measure its impact frame by frame instead of trusting the animatic's approximate instant. A fall that lands late is obvious in a side-by-side and costs a new simulation and a new render.
- If the support is soft (mud, snow, a cushion), couple both ways: the support gives under the impact.
- If the solver is not deterministic, plan several runs, an acceptance criterion, and freeze the cache that was kept.
- Acceptance, on a sheet of about a dozen frames from impact to rest: acceleration visible before the impact; no body resting in an unstable pose (a strip or plate standing on edge must topple and lie down); no jump after contact beyond a threshold set from the object's size; a bounce that is visible at delivery size, since a physically tiny one is not seen; a reaction of the support visible in the camera. If that reaction is hidden, move the impact to the visible side rather than exaggerating the hidden effect.

## 2. Solvers
| Need | Tool |
|---|---|
| Simple cloth: ribbon, flag, curtain, loose garment, paper | Built-in cloth + force fields (Wind, Turbulence); a GPU solver if it fails or if the matter wrinkles, frills or grows |
| Objects that fall, topple, bounce | Rigid body world of the scene |
| Dust, sparks, confetti | Particles + force fields |
| Smoke, dense vapour, fire | Built-in gas domain (costly, section 5); light vapour = a volume with animated noise; a grid solver on the GPU when the gas must interact closely with the set (section 7) |
| Pouring liquid | Built-in liquid domain (costly, to justify); GPU methods of section 6 for thin, viscous or directed flows |
| Hair, fur | Hair curves with dynamics or Geometry Nodes |
| Soft body with preserved volume | Built-in soft body for a simple case; otherwise a GPU solver to write (tetrahedra, volume constraints) |
| Erosion, snow that packs or melts, sand, deposits | No ready solver in this suite: write one on the GPU (a height field, or grains and a grid when the matter breaks loose). Plan that time in the brief, with a fallback: a scan or a procedural relief seen from further away |

No compatible GPU: say so in the brief, prove what is available with `scripts/preflight.py`, and write the fallback next to each effect (built-in solver on the CPU, coarser grid, scan, wider framing).

## 3. Built-in solvers in background scripts
The tested calls (creating a wind effector, its local Z axis, background baking, pin groups) are in `references/fx-and-simulation.md` section 7. In addition:
- `free_bake_all` and `bake_all` are global: they must not invalidate the simulation of another role. Free only the caches of the authorised batch, or work in a scene that holds nothing else.
- With `use_disk_cache=False`, check in a new process that the cache is really embedded and read back (`point_cache.is_baked`, `point_cache.info`).
- Do not apply the point-cache recipe to a fluid domain: discover its own bake API and inventory its external files separately.
- Update the view layer before baking; a changed support, geometry or frame range means a new bake.

### Tuning cloth in wind
- Default values often produce **no visible effect**. Sweep wind strength over orders of magnitude, not small steps: a light strip can stay still over the whole low range, float at a much higher value and stay taut beyond. Never carry the numbers to another scale, mass or resolution.
- Mass is **per vertex**: a value that looks small times hundreds of vertices makes a heavy object, and refining the mesh makes it heavier.
- Flutter comes from low air damping; high air damping makes the strip align with the wind and freeze. Low bending stiffness gives a soft paper that twists. Gusts (field noise plus a strength that varies over time) make it snap.
- Turbulence and an oscillating wind direction can have little measurable effect on thin cloth: tune strength, mass and damping first.

## 4. Settling stacked or resting objects
Use when separate pieces must rest on each other (a stack, a pile, a layered assembly) without floating or crossing. This is for a rest pose; a fall seen on screen follows section 1.
- **Fix resting contacts with a settle, never with offsets.** Lifting pieces to remove an overlap makes them float above their support, and the eye sees it at once.
- **Do not simulate the whole detailed stack at once.** With dense colliders and drops that are long compared with the thickness of the pieces, it diverges: pieces ejected or flipped, sheets crumpled into a ball, the top piece tilted, and each attempt costs long minutes.

Recipe that converges:
1. The heavy visible top piece (lid, slab, cover) is not simulated: lower it by ray casting until it touches on two or three supports, with a small tilt cap.
2. Rigid pieces start a small fraction of their thickness above the rest pose, with X/Y translation tightly bounded, rotation around the vertical locked, high linear and angular damping, more solver iterations, zero collision margin and few frames. Passive colliders are light proxies.
3. Flexible pieces (a sheet, a gasket, a cloth) are stiff cloth on a low-resolution proxy that drives the detailed mesh (Surface Deform), for a few frames: a slight sag under the load, not a crumple. A projection onto the support with a local weight can be enough.
4. Settle from the support outward: each piece is placed on supports that are already final, and checked densely before the next one. When flexible and rigid pieces alternate, let the flexible ones follow their support, then push them out of the rigid ones.
5. Safeguard per piece: if its displacement or tilt is not plausible, reject its simulation and place it by ray casting (lower until contact, tilt on three supports).
6. Apply the equilibrium, then remove caches, rigid body world and simulation modifiers. The scene is static again, its render cost is unchanged, and each piece stays under its animated parent.

- **Timebox the tuning** (well under an hour), then switch to ray casting: an open-ended tuning session costs hours for an invisible gain. Read the log of each attempt (displacement and tilt per object) before starting the next.
- Acceptance checks, both directions and on every vertex: `references/fx-and-simulation.md` section 8.
- **Heap of many small soft pieces, without a solver** (leaves, ribbons, offcuts): drop each piece rigidly and vertically by ray casting on the heap already placed, then drape each vertex part of the way toward its support. A mesh rigid body on hundreds of thin pieces is far slower, and the rigid drop alone piles them into a tower.

## 5. Built-in fire and smoke in a built set
1. Diagnose in the evaluated scene before baking again: source, obstacles, wind direction, domain box and the cameras of the shots concerned. Measure height, centroid and active mass of the cache over time; compare its projection with occlusion ray casts. A source hidden by an obstacle does not become visible by raising its density.
2. Test a short interval from ignition. Check whether the emitter fills its surface or its volume; in versions that expose `FluidFlowSettings.volume_density`, check its value and behaviour on a witness. A large source mesh does not mean its whole volume emits.
3. Isolate the variant in explicit collections of flows, effectors and forces, then assign them to the domain. Inventory what it really consumes: an old domain or force field left in the scene can contaminate a test built in a new folder.
4. Compare wind on and off before raising buoyancy. Look at the direction, the shelter and the `flow` parameter of the field in the version used: a field can slow the rise as well as push sideways. Keep a direction consistent with every other element the wind touches.
5. Place the domain downwind and leave useful height; size it from the path of the plume rather than keeping a cube. Compare the real voxel size and the cell count: changing the resolution of the longest axis does not necessarily refine the voxel. If the voxel changes, requalify the conversion of velocities and the cost.
6. If the source stays hidden, propose a credible spread to a nearby element from the existing cause, and get that anchor and its trigger approved. Move neither the fire nor the plume toward the camera to manufacture a visible effect. Respect the time really available before the cut: a plume cannot already have risen several metres right after ignition.
7. Qualify the test before the full bake, then deliver only the changed cache family in a new variant. Keep other simulations and sources read-only. Export a manifest: frame, story time, simulated state, file, hash, including the empty states before ignition.
8. Put the VDB back with its own matrix and its voxel-centre convention. Compare a reference point or centroid measured at bake with the one read in a new scene: correct hashes do not prove the world placement. Test the old non-effect objects too, so that the fix moved neither set nor animation.
9. Render a witness in each framing where the effect changes scale strongly (a close-up, a slow motion). A diagnostic ray march and a passing cache do not replace the final engine; hand over the colour and emission settings to lookdev without declaring the artistic quality achieved.

## 6. Custom GPU solver brought back into Blender
Use when the built-in solver is not enough (thin liquid, viscous matter, growing shapes, drops): simulate beside Blender, render in the real scene.
1. **Tool:** a kernel library such as NVIDIA Warp (`pip install warp-lang` in a separate environment) compiles its kernels itself, without a separate toolkit. `wp.Mesh` with `mesh_query_point_no_sign` and `mesh_query_ray` gives collisions and projection on the real set; `wp.HashGrid` gives neighbours. On a shared machine, run it through `scripts/gpu_lock.py`.
2. **Export the collider from Blender:** evaluated meshes (modifiers applied), in world coordinates, excluding the simulated object, as vertex and triangle arrays. Walk `depsgraph.object_instances`: elements placed by collection instances are empties, so an export that reads only mesh objects gives an empty collider around the effect.
3. **Simulate, write one file per frame** (positions), and measure each attempt (median and 99th percentile displacement, lowest point, broken share) before rendering anything.
4. **Read back in Blender:** rewrite the vertices of an existing object (`foreach_set('co')`, world to local through the inverse of `matrix_world`), frame by frame, then render. A new object must be linked to the scene collection, or it is neither evaluated nor rendered, and must take over the light linking of the object it replaces (copy `link_state` by index of `collection_objects`).
5. **Test two stills (middle, end) before the clip**, in close-up and in the wide shot.

### Method by material
| Material | Method that works |
|---|---|
| Fluid liquid (water, oil, blood) | PBF particles + XSPH viscosity + cohesion; surface by Geometry Nodes (Mesh to Points, Points to Volume, Volume to Mesh, position blur) |
| Viscous sheet (lava, wax, melted plastic) | **No particles** (lumpy surface, even smoothed). Simulate the vertices of the existing mesh: elasto-plastic stretch and bending links, implicit viscous drag `v/(1+k*dt)`, adhesion to the support. The mesh keeps its UVs, Solidify, Subdivision and approved material |
| Organic wrinkling (leaf, petal, coral, skin) | Differential growth on a flat high-resolution sheet: a growth map (zones that grow little, a lot or not at all) and a stiffness map (veins, seams, frame) taken from the reference; the surface buckles by itself. Short **and** long range bending (vertices next to each other and several cells apart) sets the size of the folds; soften the margin only if the edge must frill |
| Thick matter poured as a thread (resin, paint, syrup) | **No PBF**: it breaks into droplets and spreads like water; XSPH is not a viscosity and has no yield threshold. Viscous thread: a chain of points emitted by a nozzle, fixed volume per point (radius = sqrt(V/(pi*l))), Trouton stretching solved **implicitly and directly** (tridiagonal system, Thomas algorithm in one GPU thread; an iterative relaxation does not carry the tension and the thread falls almost freely), viscous bending, adhesion, a point frozen after a short time at rest on the support (the threshold). Surface: smooth union of elliptic capsules, marching cubes, Taubin smoothing. Slight folds appear when the outflow is a little faster than the nozzle |
| Dense liquid on a directed path over moving solids (molten metal, mud, mercury) | Dense MLS-MPM (pressure from grid density, surface tension by curvature), one distance field per moving solid. Guide only the velocity component the path needs, and check that the stream stays continuous behind its front; make wall friction time-step independent (exp(-k*dt)). Surface: particles, blurred grid, marching cubes, Taubin, possible on the CPU in parallel. One object per frame with a `velocity` attribute in units per second |
| Thin flexible plate that falls and drapes (leather, felt, rubber sheet) | Do not simulate the fine mesh with a Jacobi PBD: it stretches or diverges. Simulate a coarse grid cut in the plate, rebuild the fine mesh by bilinear interpolation plus an offset in the local frame of the cell, then push the fine vertices out of the support. Add static friction to the contact, or plates slide off. Atomic sums make the run non-deterministic. Hide the original instancer on that shot only. **Stiff and creasing rather than cloth:** high bending stiffness and plasticity, so the fold stays. A plate that stays planted upright comes from contact corrections that throw it back up: cap the outgoing speed those corrections create, stop the rim of the support from lifting the body, freeze shape and position once at rest |
| Many light pieces falling on a heap and followed by the camera (dead leaves, ribbons, paper) | In a thin dense heap, soft PBD sheets stand up and jump, and small rigid bodies are unstable at that scale (ejections, even with collision collections coloured by overlap). Stagger the releases too: bodies released together from overlapping poses start interlocked and hang in the air. What works: procedural motion with physical parameters, anchored on the lying rest pose of the staging. Ballistic fall to the contact instant, tumbling that damps to zero at contact, a strip that arrives flat and bends to its rest pose in a few frames without ever going below it, a small ballistic bounce, then exact rest. Say frankly that strips do not collide with each other. Measure the angle of the long axis with the horizontal, the 99th percentile jump after contact and the residual motion on the last frame |
| Viscous matter stretching between two parting surfaces (glue, resin, mud, molten glass) | Viscous chains with preserved volume: thinning by stretch, gravity, break, then retraction. Vary widths and break times, and blend the roots into the source surface instead of planting tubes. A continuous film hides what lies behind it: decide in the brief whether it must open, and if so start holes early, at unequal sizes, stretched along the pull. A broken thread retracts and falls. Prefer a fixed topology to keep motion blur, and carry over the attributes and light-linking membership the original material expects |
| Spread paste with a yield threshold (plaster, mortar, thick paint) | Height field on the support (base height by ray casting): the blade scrapes at its plane and carries the surplus conservatively (one sequential pass per row, along the gesture), Bingham thin film outside the blade (it flows only when rho*g*h*slope exceeds the yield stress, with a stable time step recomputed). Check that volume is preserved; freeze after the pass. Restart marks = sawtooth chatter plus blade roll |
| Droplets and beads on a surface (dew, sweat, condensation, oil) | Sow on visible faces, project onto the surface, slide when slope times size squared exceeds a threshold (pinning), merge with preserved volume; instance a prototype drop oriented on the normal |

### Pitfalls
- **Slow down and localise thick flows.** Melting matter sags and forms a few thick runs; it does not flow as a curtain. Melt unevenly (a weight per vertex: a few running zones, the rest much more viscous); a uniform setting slides the whole edge at once.
- **Dose by the role of the shot.** Light when the simulated matter accompanies another action; frank and readable at delivery size when it is the main moment. Compare the silhouettes before and after the event: if they are the same, the matter reads as rigid.
- **Soft body under load** (tyre, cushion, clay): displaced matter appears **during** the compression, with an obvious difference between the contact frame and the frame of maximum deformation. Show the approach, give the contact itself enough frames, and let the residual motion die out naturally.
- **Viscous or flexible shell between two solids:** decide the contact distance **per object** (thickness included for the support, a hair for the others), never from the direction of the normal: a bumpy surface has normals in all directions and the shell explodes. Export an object index per collider triangle. End with a cooling (viscosity raised strongly, plasticity off), then a rest, to freeze a stable last frame, and check contacts on the integrated file.
- PBF: the artificial pressure (`scorr`) of the original paper assumes normalised lambdas; in other units it scatters the fluid into dust. Test the kernels on a lattice at rest (expected displacement zero), then a noisy one, before the scene.
- Emit a jet at rest density (rate = section x speed / spacing^3); a denser random sowing explodes into mist.
- Tunnelling: cast a ray along the step of each particle and cap its speed, or it crosses thin surfaces and ends metres away.
- A particle touching a thin shell must be pushed back to the side it is on (sign of `dot(p - cp, n)`): both faces are outside.
- Tool animated by the simulation (trowel, nozzle): check in the shot camera that it does not hide the effect. A blade that pushes forward hides everything it spread when seen from above; pulling it (low trailing edge) reveals the layer behind it. Give the tool mesh exactly the pose (yaw, pitch, roll) of the scraping blade, or it interpenetrates by about roll x half width.
- A physically right simulation can read flat next to a drawn procedural: compare side by side in the shot camera and say so. The first gain of a simulation is the contact and the gesture.
- Micro-droplets vanish below a few pixels or under a shallow depth of field: they are worth it only in close-up. Elsewhere prefer a wet or oily film in the material.

## 7. Grid fire and smoke on the GPU, rendered as OpenVDB
Use when fire must interact with a set (flames through an opening, around an obstacle) or when a procedural flame moves without physics. Stable Fluids solver on a MAC grid: bounded MacCormack advection, warm-started red-black SOR projection, buoyancy, vorticity confinement, combustion turning fuel into heat, soot and a short-lived `flame` field. Obstacles are the voxelised mesh. VDB files are written with the `openvdb` module bundled with Blender when present; the shader is a Principled Volume (Blackbody on `temperature`, emission on `flame`).
- **Voxelising needs consistent outward normals.** A scripted asset can have flipped faces; the winding number then sees hollow objects, and can close the openings of a perforated object at some resolutions. Recompute normals at export and check the open fraction per plane of a perforated object before simulating.
- **Threshold the `flame` field in the shader:** tiny traces added over the whole thickness make a veil or a red disc. Judge emission on a projection of the data, not only on the render.
- **Guide by relaxation, not by force.** A target force applied to all the air contradicts incompressibility (runaway speeds, deformed shape). Relax only the wanted component, on the hot gas.
- Emission driven by temperature alone gives a wall of glowing smoke. Tongues come from a short reaction field and discrete, short-lived puffs of fuel.
- High-speed macro shot: simulate in slow motion (physical time per frame = 1 / fps / slow-motion factor) and set that factor from the on-screen speed measured by optical flow with a frozen camera. A camera move falsifies the measurement and depth-of-field blur underestimates it.
- An air pocket fully closed by obstacles makes the pressure diverge: leave a tiny leak and cap the speed.
- Estimate memory as cells x fields x bytes before launching, and measure seconds per frame on a short run. SOR does not converge on a sudden expansion source (an explosion): plan a multigrid or preconditioned conjugate-gradient solver.

### VDB sequences in Blender
- File number = frame - `frame_start` + 1 + `frame_offset`. Check it at the first, middle and last frame.
- Camera-bound markers impose their camera at render: unbind them to render a cache from the camera of another shot.
- **With a second view layer and persistent data**, the renderer can keep the grid of the first frame and the volume stays frozen without an error. Create one volume object per frame, visible on that frame only, and compare a frame rendered in sequence with the same frame rendered in a new process.

### Vapour and light smoke in front of a heavy subject
- Render it in a separate layer, subject and set as holdout, composited in linear before the view transform: in the main image the volume can multiply the time per frame. Light it with lamps linked to it alone, because the backlights linked to the subject do not reach it.
- **An edge of the subject that looks eaten or transparent** is often vapour passing in front of a dark zone, not a geometry fault. Decide on a small crop of the same frame: without the volume, then with the suspect object in flat emission to see its real silhouette. Fix it by keeping sources and density behind the subject, and measure how much the volume lightens the inside of the silhouette, at the edge and not only on average.
- Give vapour the signature of its cause, taken from a reference: water vapour from a hot or damp body (a hot spring, a machine under rain) is usually wide, soft and dissolves as it rises, while combustion smoke keeps sharper, darker curls. Check what its silhouette suggests out of context: isolated lumps, columns or curtains are read before the vapour is. Judge it on the shot where it stays longest on screen.
- Lowering the gain does not spread lumps: distribute the source behind the whole width of the subject and simulate again. If the shape is right and only the amount is wrong, dose the vapour layer in compositing, shot by shot, without a new simulation.
- On a held shot, measure the visible amount frame by frame over the whole duration, not on three or four stills: an irregular source leaves gaps where the vapour almost vanishes. Keep a continuous minimum flow under the puffs.

## 8. Clocks, sub-frames and cache files
- Separate the computing samples (which may include sub-frames) from the whole delivery frames. Never round floating samples to name caches: two samples can overwrite the same file and shift the delivered physical state.
- Keep sub-frames for keys, forces and paths; set one explicit mapping between whole frame, story time and cache file (PLY, VDB or other). Sequence durations use the real number of delivery files, not the number of computing samples.
- Before integration, test half frames, excerpts with a non-zero first frame, holes and duplicates. In a new process, read back states at the right frames and compare metadata or hashes with the expected story time. Declare a hold when no cache interpolation is implemented.

## 9. Grafting a simulated relief onto an approved pose
To replace the fine relief of an object already placed without overlap (sheets of a pile, leaves, upholstery panels):
1. Resample the original pose on the grid of the high-resolution mesh (same u, s parameters) and remove its fine relief (high-pass, with a Gaussian blur wider than the relief).
2. Add the high-pass of the simulated shape, expressed in the local frame (u and s tangents, normal), faded where the object is covered.
3. Rebuild the high-resolution object with the original build function (same UVs, attributes, thickness group) and give it only the new positions.
4. Fix overlaps by **real triangle intersection** (`BVHTree.overlap` between the evaluated mesh, thickness included, and its neighbours): pull locally toward the original pose (`P = O + a * (P - O)`, softened mask), iterate, then run the official check. An inside/outside test per point from the nearest point and the sign of the normal gives false positives on thin objects and does not converge.
- `libraries.load` replaces in place, by objects, the names of the list assigned to `dst.objects`: pass a copy (`list(names)`).

## 10. Integrating a simulation in an animated film (moving layers)
1. **Animated deformation = Mesh Cache `.pc2` first in the stack** (before Solidify and Subdivision), with positions converted to the LOCAL frame of the object: the effect follows its parent, and UVs, thickness and material are unchanged. Stretching a short simulation over a whole film (`frame_scale = (n_samples - 1) / (n_images - 1)`, linear interpolation) can stay credible for a slow sag, and avoids simulating every frame.
2. A Mesh Cache driven by a property: Factor mode, `eval_factor` through a driver. Convert each layer in **its own** local frame; Python lambdas created in a loop must bind the matrix as a default argument, or every layer takes the last one.
3. **Overlaps of a monotonic deformation:** measure them on the most deformed frame, reduce the amount locally as in section 9, then rewrite ALL frames `P_t = P_0 + a * (P_t - P_0)`. Disable Subdivision during the test so that evaluated triangles map to base vertices (`index % N`).
4. **Collision of a solidified shell:** the contact distance of the base vertex does not protect the opposite face. Include the thickness in the offset, or correct with step 3.
5. **Droplets on parts that touch or separate:** sow them only on faces with free space around (no neighbour within the radius plus a margin, a free ray along the normal). On a face that meets another part they cross it at rest or during the motion. Keep procedural droplets already approved in motion rather than replacing them everywhere.
6. **Checks before the final render:** the assembled subject at the first AND the last frame (maximum effect), then the full animated check. A PASS at rest does not hold for the animation.
7. **Hard jump at a cut with motion blur:** put both keys between the frames, outside the shutter, and far enough apart that Blender does not merge them (about 0.02 frame or more). Merged keys make the object slide during the shutter and double the last image of the shot. Read the evaluated position at several sub-frames around the cut, then render the two neighbouring frames with blur.
8. **Faces revealed by an opening:** a rising piece shows the back of the others, which nobody worked on (a burnt edge, a fragment that seems to float). Look at the most open frame at full resolution, identify the suspect object by casting rays from the camera through the layers, then fix a copy of the cache on the range concerned, without touching the delivery of the role.
9. **Cache rewritten by the application script** (drops or liquid following the deformed surface): replay that script on the integrated scene just before rendering. The delivered cache may come from an isolated test, and an older scene file always reads the last one written.
10. **Measure the cost per frame after integration.** High-resolution meshes read at each frame, hundreds of refractive drops and Mesh Caches can double the render time: recompute the estimate and announce it before launching.

## 11. Tuning loop
Follow the proof ladder of `references/fx-and-simulation.md` section 6: empty scene, probe in the real scene, motion preview, still, then a clip of about 3 s. Never tune a simulation by launching full beauty renders again.
