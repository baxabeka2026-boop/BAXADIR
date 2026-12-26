# Production lessons

Gestures and pitfalls met in production. Every lesson is conditional: check that it applies to the current project.

## Organising shapes, materials and shots
- **Do not let shapes block the whole project.** As soon as the scene interface is frozen and proven (names, dimensions, camera, reference frames), even if the shapes still need a pass, launch in the same dispatch every role that only depends on that interface: art direction and titles, directing on the current version as a stand-in, collection or generation of textures and a material bench, preparation of the physics scripts. Only contacts, the definitive simulation and the final application of the look wait for frozen shapes. Each deliverable re-applies by script to the next version.
- **Bound the shape rework:** after the first version, a single batch of corrections, limited to the defects visible in the planned framings; then freeze and note the reservations. Before that freeze, have the independent critic make a short review of the shapes in the planned cameras (silhouettes, close-ups, separate parts): a shape defect discovered only on the excerpt costs new geometry, a new simulation and a new review. Group the corrections before a full rebuild, and recompute only the parts touched and those that depend on them.
- **Watch the longest role of a parallel dispatch:** a grouped dispatch may hand control back only at the last delivery, and simulation often outlasts the other roles. Give it a time limit and a stop criterion, check a few critical instants between two settings and run the full verification only once at the end; ask it early for a usable provisional version. If the tool allows, send that role separately so that integration and the shots that do not depend on it advance meanwhile.
- **Match the close-ups to the materials that really succeeded.** When directing and look development work in parallel, the breakdown chooses its macros before knowing the materials. At integration, confront each close-up with the written reservations of lookdev and with an image at final quality: hold the strongest subjects; widen, shorten or replace those lookdev advises against, before editing the excerpt. A weak shot placed right after a successful opening breaks the film's effect, and a reframing costs far less than a material to redo.
- **Change a shape already consumed** by delivering a new version, then re-run the contacts and simulations that depend on it; a pose computed on outdated geometry is wrong without a visible error.

## Learning from a project without copying it
- Take the current project's brief and references as the source of intentions and constraints.
- Keep lessons in the form **symptom → possible cause → diagnostic method → validation criterion**. Do not keep, in the general method, a history of fixes, solved poses, or the colours, angles or timings of an earlier film.
- Distinguish an earlier in-house production (never an implicit model, acting template or gag library) from a reference the client explicitly chooses for this brief: that one may define character, proportions, art direction and visual standard. A new shot requires a new action or staging, not necessarily a different character or style.
- Reuse a tool or asset only after auditing its relevance, availability and rights. No script, palette, time of day, set type, lighting, face type, shot count or rig chain is inherited without justification.
- Store project-specific decisions in the project folder, never as universal prescriptions of the skill.

## Advice by activity
The gates of the pilot's `SKILL.md` set the order; this is the detail of each activity.

### Frame the result
Write the brief with confirmed choices, assumptions, exclusions and success criteria. Distinguish new work, continuation and revision, and creative proposal, still, animated preview and final film. Follow the requested order of work: if the client wants the visual level of the set before the story, treat that milestone without turning it into a narrative rewrite. Discover the environment on the machine: software, versions, engines, hardware, encoders. If the project exists, read its documentation and actual state before changing anything. Estimate preparation, iterations and rendering separately from a local measurement, not from an old production time. Identify now the real means of video playback and listening; if a perceptual review must be human, name that reviewer and prepare a complete preview before the final milestone, instead of silently carrying NOT_OBSERVED from stage to stage.
**Output:** workable brief, clear scope, stop points and reviewers.

### Translate the references into criteria
Analyse separately motion, apparent rig, camera, art direction, materials and editing, and keep observation, hypothesis and proposal apart: a render proves neither the software, nor the rig, nor the construction method. Define the finish with observable criteria, fidelity tier and asset sources (`references/visual-quality-contract.md`). For a detailed target, reserve bare primitives and low-poly assets for labelled blocking, unless that look was requested; do not promote them to a final by adding bloom, blur or samples. Choose between careful procedural modelling and authorised assets with verified provenance: "procedural" does not mean "everything made of cubes", and sourced assets, scans, PBR textures and HDRIs are legitimate.
**Output:** visual and temporal goals specific to the project, agreed with the client where they change scope.

### Validate design and feasibility
Define the action, key poses and necessary transitions. A storyboard to approve before production is real illustrated boards (numbered shots, durations, action, expression, camera, transitions, motivated effects), not a text table or a collage of one old angle; give that mandate to a separate author when an independent design is requested. Count shots, frames and durations from one structured source, label drawings and proxies as previs, and wait for explicit approval before animation, final simulation or video render. Choose the rig from the capabilities these actions require, and test ranges of motion, deformations, contacts and risky framings before full animation.
**Output:** readable poses and passed capability tests, or an explicit adaptation of the design.

### Build the motion
Block so intention and duration can be judged. Design the overall motion and the supports before the detail. Work on paths and spacing; then add useful secondary actions. Do not confuse fluidity with smoothing or constant jitter. The first frame of a shot built on an approved still matches that still within a stated tolerance.
**Output:** a complete, low-cost animated preview of the modified shot, at delivery speed.

### Critique, then fix
Examine still poses, real-time playback, slow motion and consecutive frames at risky moments. Keep the technical audit separate from the artistic review. Fix intention, weight, paths, contacts and framing first; embellishments must not hide these problems. A stage whose required criteria still fail is "delivered for review" or REVISE, never "OK" because the files exist. Check text margins on the whole encoded frame and the actual reading time of on-screen text before a costly render.
**Output:** blocking defects resolved and remaining limitations documented.

### Validate the look and the effects
Test palette, light, materials, outlines and compositing on representative stills, then on an animated excerpt. Check readability and temporal stability at delivery size. Impose no universal background, contrast, shader or colour treatment.
- **Changing the look of a film already rendered** (background, palette, light): render two variants plus the current look on the same still, in the film's exact camera and framing (otherwise the client compares framings, not looks), side by side and labelled; let the client choose; apply the choice to the whole film behind a switch (for example an environment variable) that keeps the old look reproducible; announce the re-render cost before launching.
**Output:** effects and look approved on the micro clip, with measured cost.

### Render, assemble and deliver
Measure the cost on representative shots with the explicit final profile, then weight by their frame counts; do not apply a benchmark to a version left on other samples or settings. Gather the approved modules in an ordered recipe and render a witness from the reopened release before the long computation. Then launch a supervised, resumable chain: render in batches, encode only when the sequence is complete, assertions on the media, then a share version. The craft agents deliver their elements and evidence; the pilot keeps the handle and the responsibility of the long job, so that its survival does not depend on an agent that finishes. Follow `three-d-finishing/references/workbench.md`. If an agent is still producing, repeat the checks on the file present after it ends: it may re-encode after a last review, and the earlier check then concerns a replaced file. Deliver the actual file, the sources that produced it and a short report: verified, limitations, changes.
**Output:** a readable, checked final media file, with reproducible sources and settings.

## Short tests: visible proof before finishing
- To establish a new visual target, propose an explicit progression: set alone as a still, then subject and main prop integrated in the planned framing, then a short motion. If it is accepted, wait for the opinion on each still before animating; agreement on the set validates neither the character, nor the vehicle, nor the contacts.
- After a still is approved, keep scene, dependencies and witness image in an immutable version (`scripts/approval_manifest.py`). Add the next batch in a copy and compare its initial state with the witness at comparable framing and settings, so that moving on to motion does not silently redo the approved proportions, materials or light.
- When the client wants a quick check of the chain, produce a micro-shot at the requested duration with one readable action and the minimum number of shots. Do not turn the trial into a full production.
- **When a finished film misses its effect**, neither redo it entirely nor pile up fixes: first propose an excerpt of about 3 s that concentrates the strongest moment and the priority corrections. If it does not provoke the intended reaction, redoing the rest would be useless. Have it rated with the same criteria as the previous version. If the rating improves without reaching the threshold, correct the excerpt before extending the method, and approve a few stills at final quality first (start, worst image named by the critic, strong moment, end): if they do not work, animation will not save them. The client can lift these stops: then carry on, keeping only the internal check of each shot. From excerpt to film: `references/agent-contract.md` § Extending an excerpt into a full film.
- Set separate criteria before delegating: fidelity to subject and art direction, rig capabilities, motion quality, contacts and media compliance. Technical success of the chain does not prove visual quality equivalent to the reference.
- If the test covers the character and art direction of an explicit reference, keep their visible invariants: reduce resolution, sampling and set dressing rather than removing what the client wants to judge. A grey scene is an intermediate diagnostic, not the test.
- Check representative poses in the planned framing before rendering the preview (silhouette, proportions, face, colour masses, readability); fix structural deviations or declare them, never hide them behind grain, outlines or effects.
- Make the requested roles actually contribute and integrate their outputs; an assignment of personas or unintegrated files is not a proven chain.
- Deliver the actual preview with criteria observed, defects and checks not performed. For a trial requested alone or a milestone that requires agreement, stop for approval before costly finishing. If the next stages are explicitly pre-authorised within scope and budget, send the report and continue after internal review.

## Walk, run, jump: a reproducible chain
1. Character: audit (`references/imported-characters.md`) or built model; qualified control rig (`three-d-rigging/references/control-rig-recipes.md` and `three-d-rigging/scripts/`). If the project will reuse the rig, save it as an asset with its script, tests and notes.
2. Reference: a licensed capture of the requested gesture measured with `three-d-body-animation/scripts/cycle_fit.py`, or the typical values of `three-d-body-animation/references/mocap-locomotion.md`.
3. Motion: retarget if the morphology is close; otherwise a procedural plan fed by the measurements, with a "measured → kept/changed → why" table fitted to the anatomy.
4. Contact and extension probes, profile and camera contact sheets, an animated preview of a few seconds, then client approval before finishing.

Transfer details:
- Between two skeletons whose rest poses are close, transfer by world rotation delta (`R_src(f) @ R_src_rest^-1 @ R_target_rest`) to the rig controls. Keep the legs in IK: feet placed from the capture, poles aligned on the bend plane of the source knee, pelvis and foot positions scaled by the height ratio. Stay at the source frame rate to avoid resampling.
- After a retarget, feet and toes of a different length can pierce the floor during push-off: measure the real mesh tip (end bones rarely match it) and raise the foot control, frame by frame, by the measured deficit at heel, ball and tip.
- Human capture as inspiration for a non-human character: extract a normalised cycle (stance/flight ratio, phase and amplitude of bounce, side shift, yaw, arm swing, heel and toe angles), then reinterpret and exaggerate it for the anatomy. Place the supports first; the body follows the sliding average of the feet, which avoids jerky momentum and sliding.

## Efficiency without skipping validation
- Group coherent changes and check the affected moments first.
- Lower resolution, samples and complexity to judge motion; do not replace the animated preview with a few stills. A purely static retouch can be validated on stills if it affects neither motion nor temporal stability.
- **Never validate an iteration on a full final re-render.** Preview ladder: Workbench playblast (framing, cuts, rhythm) → simplified EEVEE (light) → Cycles draft (low resolution, few samples, denoised, no motion blur) → final once, only on the modified shots. Measure the time per frame and look at two images of each level on the real scene before choosing: the theoretically lightest level can be slower or unreadable (`three-d-mise-en-scene/references/blender-recipes.md`, render levels). Keep renders as cached image sequences so that an edit change needs no render.
- A procedural scene loses in Workbench its node-driven colours and its object-coordinate textures (a lit display, a logo). EEVEE with `render.use_simplify` and a reduced render subdivision keeps them, and is often much faster when Subdivision evaluation dominates the cost. Check on a still that textures masked by a radius or a distance survive the reduced subdivision.
- Render an animated preview with one animation render over the range rather than a loop that sets each frame and renders a still: the loop resynchronises the whole scene at every frame. For a following camera, bake its keys first; follow the body bone, not the root, if locomotion moves the body.
- No historical iteration cap turns a blocking defect into an acceptable result. Before a long render or an out-of-scope overhaul, get approval; if the budget cannot reach the target, propose an explicit scope reduction, not a quality that is only claimed.

## Pitfalls
### Physics and effects
- **Simulate a fall when the viewer can follow one body and its contact** (gravity, impact, bounce, deformation, stable rest; coupled if the support is soft): keyframed, it reads as an object placed without weight. For many or very thin bodies, use ballistic motion with a checked contact and rest. List the falls from the animatic and give them to the physics role before the final render (`references/physics-simulation.md`).
- For an effect governed by a force, define source, scale, direction, trigger, evolution and dissipation before choosing simulation or artistic approximation, and test it in the final view with its light, shadow, contact and reflection. Spheres, sine scaling, noise and bloom are not an explosion, a smoke or a weather effect unless that stylisation was asked for and approved.
- An effect added to the set needs a visible, consistent cause: vapour leaves a surface that is visibly hot, dust leaves an impact, wind comes from a source and blows the same way on every object it touches.
- To test an effect or an animated look, render an excerpt of about 3 s of a representative shot, not the whole film.

### Reuse and files
- Reusing an asset from an earlier project: identify the LAST version the client approved from what the last final render consumed (render scripts, logs) and from file dates, not from a folder name ("merged", "final"); add the fixes applied only in the film's scene. Write that path in the brief, with the list of forbidden versions, before launching the agents.
- Rendering a copy of a .blend outside its original folder breaks its relative image paths, which show as magenta. Rebase them on the original folder at load time and list the missing images before rendering.

### Poses and motion
- A correct pose at the extremes does not guarantee a collision-free transition; a correct minimum distance proves neither the contact surface nor the orientation.
- A more complex rig, extra frames per second or more samples do not fix an unreadable intention; springs, noise and head jitter replace neither rhythm, weight nor acting.
- Raised arm when the head is wide relative to the reach of the arm: try leaning body and head **away from** the arm, so that the hand clears the head and the line of action stays one continuous curve; leaning toward the arm can stick the hand to the head. Check the silhouette in the shot camera. The anticipation goes the opposite way to the target pose, and the gesture follows an arc around the shoulder, not a straight line between two keys.
- A stepped control that selects one shape among several (eye shapes, mouth shapes) needs CONSTANT interpolation: a tween scrolls through every intermediate shape during a blink.
- Judge squash and tilts on a full-resolution image: a sheet of thumbnails makes a correct pose look crushed or unreadable.
- Before a close pass near the set, probe the evaluated bounding boxes of the parts involved against the trajectories: the camera compresses distances, and a near miss can look distant or pass through.

### General
- A procedural build of single boxes with noisy materials reads as a greybox; procedural does not mean primitive (`references/visual-quality-contract.md` §9).
- A numeric value that worked in one project is not a universal rule: units, proportions, frame rate and style matter. Conditional Blender recipes: `references/techniques.md`; do not turn a version-specific API or a trial value into a rule.
- Green probes, a passing linter or a decodable file never excuse you from looking at the render; a beautiful still never validates motion.
