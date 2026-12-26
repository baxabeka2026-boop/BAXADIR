# Shared contract between 3D crafts

This contract governs collaboration, not the style of the result. The current brief and the scene conventions are authoritative. Each specialist loads its craft skill; the pilot remains responsible for consistency and integration.

## Available skills
| Need | Craft skill | Default ownership |
|---|---|---|
| Design, storyboard, framing and animatic | three-d-staging | Shot breakdown and working cameras |
| Measured directing: framing, cuts, speed and retiming for the whole film (a single pass) | three-d-mise-en-scene | Final cameras, re-applicable staging script, proposed shots and speeds for `film.json` (the pilot merges); EDL, variants, audit and blind test only if the client asks to compare |
| Resting contacts between separate pieces (settle simulation) | procedural-blender-animation (`references/physics-simulation.md`) | Settled rest poses on frozen shapes |
| Silhouette, surfaces, topology, asset preparation | three-d-modeling | Source geometry and mesh conventions |
| Joints, controls and deformations | three-d-rigging | Rig, constraints, drivers, interfaces |
| Body acting, weight, paths and rhythm | three-d-body-animation | Root, body and limb animation |
| Gestures, grips, fingers and contacts | three-d-hands-contacts | Fingers and interaction contract; wrist/IK only when explicitly assigned |
| Palette, materials, lighting, render look | three-d-lookdev | Shaders, lights and agreed look parameters |
| Editing, compositing, sound and export | three-d-finishing | Assembly and derived media |
| Independent critique and non-regression | three-d-quality-review | Read-only report, no fixing by default |

### Component owner
By default the work is split by **visible component** (a character, a mechanism, a set element, a material, an effect), not by craft. The owner holds the shape, material and own motion of its component, loads the skills it needs, and delivers an `apply(scene, shot_id)` module. The table above then says **which skill to load**, not which agent to create.
- A single owner for the whole film keeps: scene interface, global light, directing, assembly, titles, critique.
- Two components that touch: name the one that deforms and the one that acts as the obstacle, and freeze the contact zone in the interface.
- Two components where one covers, replaces or uncovers the other during the action: freeze a **visibility handover** in the interface (frame where the first starts to be hidden, frame where it is entirely hidden, which one withdraws last). The component underneath stays complete until the one above covers it. Otherwise each withdraws on its own clock and leaves an empty gap on screen.
- A transformation that spreads: provide a single progress function of the distance to the source, and check on the assembled scene that the order reads clearly from the source. Any exception (elements delayed to close an opening) stays rare and declared, otherwise distant zones seem to finish before the source.
- Go back to a split by craft when the same knowledge covers many small elements (scattered set, crowd, props) or when a character needs a real body or hands specialist.

A role is not necessarily a separate process. For simple work, the same agent can load several skills in turn. An independent critic role remains useful for risky milestones; do not multiply agents without clear dependencies.

## Agent workflow
The order of stages and the gates are in the pilot's `SKILL.md`. Activate only the roles the project needs (no rig for a rigid product, no title design without a brand). Roles leave together as soon as the scene interface and the blockout exist. A simulation that creates the shape starts at once and only waits for frozen **obstacles**; only the contacts between components and the final application of the look wait for frozen shapes.

| Gate | Roles | Parallel | Output | Client approval |
|---|---|---|---|---|
| 0-1. Brief, tools, components | Pilot | No | Brief, references generated when missing, preflight report, component table | References = look lock |
| 2. Interface and dispatch | Pilot | No | Scene interface checked by a script, blockout, shared time module, `film.json`; commit | Blockout still, if planned |
| 3. Components and animatic | **Component owners** (shape, rig, material, own motion) · **Physics** · **Global light** (`three-d-lookdev`) · **Directing** (`three-d-mise-en-scene`: one pass for the whole film, animatic, re-applicable staging script, shared timeline) · **Body and hands** on the agreed interface · **Titles / brand** when the brief has a brand (`three-d-finishing`) | All together | Hero stills compared with the references · animatic · titles and compositing script | Look stills · animatic |
| 4. Proof | Pilot integrates, independent critic (`three-d-quality-review`) | Critic read-only, at every milestone | Excerpt, longest-held shot, per-element verdicts, located defects | Short excerpt or full preview |
| 5. Film | Component owners, directing, pilot | Per shot | One final scene per shot, check images (interpenetration, framing, focus, cost per frame) | If planned |
| 6. Finishing | Render, titles, sound, encode (`three-d-finishing`) | Per shot | Delivered media and sources | Delivery |

- **Directing is mandatory for any animated shot:** cameras, framing and rhythm are designed by that role, not set by eye by the pilot. It produces one staging for the whole film; variants or a blind test only when the client asks to compare versions.
- The staging script is applied to the latest approved look at integration, so the look keeps improving without redoing the staging.
- A shape changed after others consumed it goes back to its owner, is delivered as a new version, and the contacts and simulations that depend on it are re-run: no settle is trusted on outdated geometry.
- **Several agents that modify the same build sources:** each copies the frozen sources into its own folder, puts its changes in new modules or listed functions, and lists precisely what it modified. The pilot merges three ways with the frozen sources as the base (`git merge-file -p --diff3 <copy A> <base> <copy B>`), resolves the conflicts (imports, output path), rebuilds, then re-runs contacts, interface and check images on the merged scene. Expect cross regressions: a layer thinned by one agent lowers the stack and creates an interpenetration between another agent's pieces; fix it through the settle clearance, not by moving the pieces, then check again that the gaps under the pieces stay invisible. If a text replacement fails, check the line endings of the files.
- **Parallel agents on one render machine:** a single lock for the project, taken only through `scripts/gpu_lock.py` and never written by hand, serialises any GPU render or simulation longer than a minute; small checks run without the lock on cropped regions but slow down while a render runs (lower the samples and say so). The same lock protects **shared files**: a role delivering a new version of an asset library works on a copy and replaces the shared file only when no lock is held; the render chain takes the lock **before** building the scene and keeps it until the end of the render, otherwise the scene mixes two versions of the library. Nobody edits sources that a running render is reading.
- **A lock that outlives a killed command:** an agent whose command times out holds the card for nothing while the others wait. Launch every computation with `scripts/gpu_lock.py run`, which releases the lock in every case and takes over a lock whose process no longer exists.
- **Assemble and render in the same pass under the lock**, even for a simple time measurement: a scene prepared then left waiting is stale as soon as a role edits its module, and the render refuses it after the whole wait. For several shots, chain assembly then render shot by shot, freeze the sources those shots read until the end of the batch (cache rebuilds included), and check the exit code of each shot: a refused shot does not stop the next one, so the batch seems to progress.
- **Publish a cache under a name tied to its content**, with a small manifest written last that names the file to read: a rebuild then never changes a cache a render is reading.
- **Disk budget per role:** per-frame volumes, saved scenes per shot and intermediate editing passes fill a disk faster than the final frames. Measure free space before dispatch, set a cap per role, check it at each delivery and before the long render, then propose a costed cleaning list to the client; delete nothing without agreement.
- **Cleaning, once agreed:** (1) measure per folder and per file type; (2) search the scripts of the delivered version for what it still reads, because a trial folder sometimes holds source data; (3) list by script only the files that can be regenerated and are not under version control (simulation trials, intermediate passes, trial scenes, automatic copies), with named exceptions; (4) dry run with a total per reason; (5) delete, keep the list, then decode the delivered films and recount frames and final scenes. Keep films, sources, final frames and scenes of the current version. Stay within the project concerned: report other large folders with their size and let the client decide. Measure real free space again afterwards: files moved to a recycle bin still occupy the disk.
- **Machine shared with the client:** before a batch, and as soon as a computation becomes abnormally slow, look at which programs occupy the graphics card and its memory. Never close a program you did not start: tell the client that the two workloads compete and let them choose. Give `scripts/gpu_lock.py` the free memory required (`--min-free-mb`): it refuses the card if another application fills it; plan a second lock file for CPU rendering. Fallback: a cropped CPU render, few samples and a limited thread count, often enough to judge a material or diagnose an edge; announce a longer delay while the card is taken.
- **Second pass on shapes other roles already consume:** move the vertices without changing their count, their order or the UVs, and deliver these positions early with a signal file. Materials, caches and deformations stay applicable, and the other roles progress on the old shape meanwhile.
- **Asset library consumed by directing:** one collection per asset, with a root empty of the same name (origin, base at z = 0, hero face toward -Y), every animatable property as a custom property on that root (internal drivers), and a sheet per asset (dimensions, real pivot, unit = single element or group, properties). The staging script automatically replaces each proxy with the collection of the same name as soon as it exists, so the animatic starts before modelling ends.

## Project folder and task contract
Choose a lightweight, project-specific convention to keep:
- the versioned brief;
- conventions and interfaces;
- sources for assets, rig and actions;
- validation reports and the corresponding media;
- the handoff for each work package.

Do not impose paths from a past project. The pilot gives agents the actual paths and their owner. A scene interface must be discoverable and documented, not reconstructed from an assumed name.

## Minimum inputs for each task
- Identifier of the project, shot, variant and brief version.
- Concrete goal, scope and exclusions.
- Exact sources: version/hash/commit when available, and approved files to preserve.
- Available elements: media, rig, geometry, cameras, audio and reports.
- Conventions: units, frame rate, frame range and inclusivity, sub-frames, world/local, axes, handedness, names actually present.
- Controls and files the agent owns; forbidden controls and files.
- Tolerances and success criteria set for the project, not from trial values.
- Deliverable, format, destination, budget and rule for returning to correction.

## Extending an excerpt into a full film
When an excerpt has established the method and the client asks for the film, neither start over nor stretch the excerpt:
1. **Launch directing at once**, even if the effect roles are still finishing their pass: it reads their entry points without touching them and only needs the time interface. It returns a breakdown, an `f(shot, frame)` module, an animatic of the whole film with its title, and an editing script tested on the animatic frames.
2. **One independent scene per shot, in local frames**, assembled afterwards by a script that stops and names the missing frames. A weak shot is redone or removed alone, and an interrupted render resumes per shot.
3. **Reuse the excerpt's shots as they are**, then build the others from frozen states (first frame, widest opening, final rest) or an extended chronology. Caches computed frame by frame (strands, volumes, liquids) can be neither slowed down nor sped up in the edit: choose the durations before computing.
4. **Check what disappears or freezes outside the original range:** a per-frame mesh no longer exists after the last computed frame, and a rewritten cache must be distinct per shot. The final shot, often the longest, is the first exposed: compute its continuation first, with no jump in position or velocity at the join.
5. **One needs document per role:** local frame ranges, starting state, motions to import, essential / bonus, fallback if time runs out, priority order. Send it to the agents that built the excerpt, with a fresh `apply(scene, shot)` entry point per role that does not overwrite the excerpt's data.
6. During that computation the pilot writes the assembly per shot and the chain scenes → check stills → resumable render. Look at at least one final image of each shot before the long computation. A saved scene keeps the settings of the moment it was assembled: reassemble every shot after the last delivery, then check that each scene is newer than every module it applies. `scripts/assemble_shot.py` and `scripts/render_frames.py` enforce these refusals (missing module, draft scene, stale scene); without them an old scene left in the folder goes to render without an error.
7. **Render as soon as a shot is validated** while the others are being assembled, the signature shot at the head of those remaining. If a material or dosage defect persists after a role's delivery, a short override by the pilot (a module applied after the look, tested in two or three variants on the same images) costs less than sending it back.
   - **Excerpt accepted with non-blocking fixes:** do not hold back the whole film. Put the shots concerned at the end of the batch and give each fixer a deadline. They work on copies and replace in one go only the data of their own shot; a shared module edited during the batch also makes finished shots stale. Just before launch, recompute what was chosen or baked from the acting or the camera (elements cleared behind a hand, masks, held objects) if either changed since.
   - **Check each shot as soon as it is rendered, not at the end of the batch:** apply grade, texts and sound, look at a spaced sheet, consecutive frames around cuts and action, then a few full-resolution frames. Sort the defects: those of the edit are fixed without touching the render; the others are prepared on CPU while the batch goes on, and the shot is redone at the end, with the added time announced. As soon as a continuous part of the film exists, have the non-author critic judge it too, naming the defects already known, so that its requests join the same redo.
   - **Redo a whole shot, even for a few frames:** changed data gives a new scene build, and `scripts/encode_film.py` refuses a shot that mixes two. Save the new scene where the old one was, since finishing masks computed from it must match the new frames, and keep a copy of the replaced frames.
   - **Carry any retouch made on baked data into the script that produces it**, or write in the role's report which command would erase it: otherwise the next full bake silently restores the old defect.

For a new version of a film already delivered (rhythm, framing), write a contract listing the validated corrections, the shots that do not change and the full order of application: the roles start at once on the unchanged shots and wait for a signal file for the others. Retiming technique: `three-d-mise-en-scene/references/blender-recipes.md`.

## Statuses and decisions
- **PASS**: the explicitly listed criteria are met on the evidence actually observed.
- **REVISE**: defects identified, corrections needed; attach frames/timecodes and the resolution criterion.
- **BLOCKED**: missing dependency, capability limit, conflict or decision required.
- **NOT_OBSERVED**: evidence not available or not examined. This is not an implicit PASS.

An agent can produce a measurement PASS and a visual NOT_OBSERVED. The pilot does not turn these statuses into final approval without the necessary evidence. The word "validated" always states its scope and medium: fixture, pose, track, preview or final media.

## Control contract and space switches
- List the owner of each control family over each range where it is shared.
- The hands specialist proposes the contact and the shape; the body animator adapts mass and limbs; the rigger provides the capabilities. The wrist or IK target cannot be written by several agents at the same time.
- Define who drives a prop before, during and after a grip; plan the transfer and pose matching if the driver changes.
- Fixes proposed outside one's ownership are requests with evidence and criteria, not silent changes.
- Before parallel writes, freeze the minimal interface: functions and return values, dictionary keys, names of the objects, bones and controls the pilot's tools consume, types, units, world frame and subject orientation, neutral poses, rotation modes, the phase or beat table, ranges and the owner of each channel and file. Body and hands can prepare their modules against this contract; neither should guess the rig's private implementation. Without it, each agent passes its own tests on a fixture and the assembly breaks.
- **Executable time interface:** when several crafts animate the same action (moving pieces, deformation, effects), deliver a small module of pure functions `f(frame)` (events, displacement of each layer, deformation profile, camera) that everyone imports and only the pilot modifies. A text description is reinterpreted by each role and the contacts no longer coincide. Before dispatch, apply it to the common base scene and look at a Workbench sheet of the key frames, first and last included, in the film's cameras: check that the subject stays in frame at the extremes, is large enough, and that the zone where the effect must be seen is not cut. Fixing it now takes a minute; after dispatch it invalidates every role.
  - Also put in it what several roles share in space: rest dimensions, reference surface, pivots, openings to keep free, paths, source and speed of a transformation, rest-to-world mapping. Each role builds at rest and calls the same pose function.
  - Give the module a numeric self-test: largest jump per frame, advance of repeated parts as a fraction of their pitch (beyond half a pitch they seem to move backwards), length of the paths, number of cycles. These defects do not show on stills. For a cycle whose rate varies (beat, rotation, step), compute the phase with the exact integral of the frequency, piece by piece: a coarse numerical integration straddling a rate change has a different error at each frame and makes the part tremble. Check that the phase is monotonic and that its advance per frame matches the planned rate in each shot.
  - On the sheet, also check that a part at rest does not hide the hero zone and that nothing exceeds the common envelope.
  - Forbid Python handlers in the modules: the scene is saved then rendered in another process, where they no longer exist. Animate with keys, simple drivers, Geometry Nodes or a cache.
- In the same contract, fix one `apply(scene, shot_id)` entry point per role, replayable without duplicates and testable alone on the base scene, the order of application at integration (for example look, motion, deformations, final look hook, volumes), written in a single assembly script held by the pilot, and the owner of each deformed mesh (one per object, with the tolerance allowed at contact surfaces). Set that tolerance from what is visible in the framing: an envelope check that is too strict refuses the assembly for an invisible overshoot. Widen it only after looking at the zone on the image, and record the measured value.
- Without slow motion or speed-up, give each shot scene the film's own frame numbers (`local_start` equal to `start`): voice, events, interface and file names then share one clock.
- **Planned value, then published value:** for a point one role produces and another consumes (grip, attachment, contact surface), the interface first gives a forecast; the producer then publishes the real path in a file, half frames included, and the same function reads it as soon as it exists. The consumer starts at once and rebuilds with one command.
- **One subject animated by two agents, split by shots:** the pilot writes the `apply` switch toward two files, each with one owner, and fixes the energy level and acting rules in the contract. If both rely on one pose library, a single agent edits it, by additions compatible with the other's shots. Name an owner for each cut between two shots: each agent sees only its own frames, and nobody's sheet shows the jump.
- Prefix scene objects and helper files per role: two helper modules with the same name replace each other without an error in one process. Never name a script after a standard module (`inspect.py`, `random.py`): it breaks the imports of everything run from its folder.
- For a shared hand control, state separately the ownership of the target position, its orientation and the fingers. Document the offset between control, wrist and surface point; a hand reference frame must not carry a hidden orientation offset.
- Distinguish markers from real surfaces: associate each contact marker with an evaluated geometry and a verification method. Exclude purely visual outline shells from physical probes; otherwise a line thickness can produce a false penetration.
- A modified interface invalidates the evidence that depends on it; the pilot lists the checks to rerun. Before rendering the full animation, run a short integration test that calls the real modules, sets a representative state and checks their joint evaluation.
- Define the source of truth and derived outputs: source keys must not be lost during a bake or a merge.

## Minimal contact contract
For each contact:
- identifier, function and interacting parts;
- range/states: approach, establishment, hold, release, exit as the action requires;
- target surface/frame, local anchor and method of carrying it into world space;
- expected orientation and directions used;
- support/grip area and justified tolerances;
- intended or forbidden sliding, and the expected relative path where relevant;
- evaluation method: geometry, points, visibility, exporter and sampling;
- control ownership and required visual evidence.

The audit provided by three-d-hands-contacts checks supplied point tracks, normals and clearances. It proves neither the extent of contact nor the absence of collision across the whole mesh.

## Dependencies and milestones
The general order is that of the pilot's gates; material and light start with the first shape. Real dependencies remain:
- the rig proves the required ranges before detailed animation; hands and look can specify their needs early;
- body, contacts and framing are confronted on the poses before the transitions;
- contacts are checked again after any change of mass, scale or parenting;
- the final simulation of a carried element waits for the validated motion of its carrier;
- costly rendering waits for the critique of the animated preview (lower resolution and samples).

A failed milestone goes back to the owner of the problem, not necessarily to the last agent in the chain. QA can step in at any stage; do not wait until the end to surface a structural defect.

## Mandatory handoff report
- Sources and versions actually read.
- Changes and outputs written, with exact paths.
- Status, criteria, observations and evidence.
- Measurements and checks run, results and coverage.
- Observation limits and untested risks.
- Modified dependencies and regressions to rerun.
- Next role, expected action and decision needed.

Each craft has a local handoff template; keep these common fields even if the details differ.

## Integration by the pilot
How to brief, watch, redirect and resume agents: `references/delegation-and-reporting.md`.
- **While the agents work**, write and dry-run the integration scripts: scene build, probes evaluated over the whole action (sub-frames included), render, encode, contact sheets. Agent fixtures do not see the real volumes: an integrated probe can reveal a hand passing through a support while every isolated test passed.
- Read the handoffs and check the announced outputs before saying a task is done.
- Keep approved versions; integrate in a controlled variant.
- Compare the elements that are supposed to stay identical.
- Rerun interaction tests and the visual review on the merged scene.
- Each agent's unit success does not prove the assembly succeeds.
- Do not confuse creating skills, software tests, 3D exercises and demonstrated artistic level.
