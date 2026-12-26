# Workbench: measured directing in one pass

Short run sheet for the directing role. Script paths are relative to the skill folder.

## 0. Prepare
- Python 3 with PyYAML for `edl_check.py` (JSON inputs need nothing more); numpy, scipy, pillow and opencv-python-headless for `measure_video.py`; ffmpeg on the PATH for audio and for `blind_pack.py`. Use a project virtual environment.
- Work in your own folder on a copy of the frozen inputs: shapes, scene interface (object names, rest positions, camera rig, lights, colour management), brief, and the staging intent/beats/storyboard when `three-d-staging` produced them. Never write in the shared scene.
- Measure the assets before placing cameras: height, footprint, origin, which way the front faces (compare the screen or face centre with the head or body centre). Every world coordinate and framing check depends on it; verify an orientation hypothesis before building on it.
- Get the feasibility envelope from the pilot: possible and costly actions, number of expressions, available set pieces, shot-count range.
- Measure render cost on 3 representative frames before any estimate.

## 1. Contract and events
- Write the contract: main effect, duration budget, format and frame rate, invariants, non-invariants, and the comprehension key (questions + expected answers) **before any render**.
- `events.yaml` from the brief and the beats (and from the project's timeline functions when they exist: they give exact source windows).

## 2. Design the staging
1. List 2-4 candidate takes per event (geography / action / detail or reaction; fixed / moving) plus a plain solution; render each on its event window at low resolution (about 1/3, few samples).
2. Measure readability (masks or salient region), contrast and motion; fill the score table.
3. Commit to **one** EDL. Give every shot, cut and retime a named effect and a falsifiable prediction. Run `scripts/edl_check.py` until zero errors; justify each remaining warning.
4. Export the render map and the shared timeline (`--export-map`, `--export-timeline`).
5. Write the staging script from `templates/staging_script.py`; run the framing check script (pinhole projection of the key positions) and run the staging script twice to prove it is idempotent.

## 3. Animatic and review
- Render the animatic through the map at the cheapest level that shows what is judged.
- `scripts/measure_video.py` on the animatic; inspect every cut (last/first frame) and every retime frame by frame; check each prediction.
- Fill `templates/director-report.md` and `templates/handoff.md`; the pilot reviews and submits the animatic to the client. No final render before approval.

## 4. After approval
- Revisions are local: edit the EDL or a take, re-run `edl_check.py`, the framing check and the staging script; keep every version reconstructible from its EDL.
- At integration the pilot applies the staging script on the latest approved look; check the camera matrices and marker frames match the approved animatic.

## Remake of a reference video
The client supplies a third-party video to remake in the same spirit: it gives breakdown, rhythm and grammar, not the brand.
1. Obtain the media through an authorized route, keep a local copy and extract the soundtrack. Detect cuts with a scene-change filter at a normal threshold, then at a lower one for soft cuts, and confirm them on time-stamped sheets; note the time offset of each sheet.
2. Write the locked breakdown: shot, time, frames, content of the remake. Boundaries follow the music, so keep the track intact and REPLACE excluded shots (people, forbidden elements) with shots of the subject of the same duration and energy. When a shot still reads without the excluded element, remove only that element.
3. Mark every shot where one element falls on another: it will be simulated (`procedural-blender-animation/references/physics-simulation.md`); the keyed fall of the animatic is a placeholder.
4. Rights: replace names, logos and fonts of the original brand with those of the client or a fictional one, and state that third-party music and concept limit the film to private or demo use unless their rights are cleared. Group the open questions (brand, art direction, music) in one message; without an answer choose reversible defaults and record them.
5. Layer contract, so that 3D and graphics run in parallel: flat-background shots rendered in RGBA, one 2D layer UNDER the 3D, one ABOVE it (titles, wipes, logo). Effects that replay shots (rewind, replay) are made in compositing from an image-to-image map. The timeline carries per shot the background, alpha flag, beats, events, replay map and text zones.
6. Labels attached to objects: export per frame the projected anchor of a point under each object. Graphics place text from those anchors with a guaranteed minimum spacing, never from loose framing boxes.
7. Previews respect the layer contract of the final: an alpha shot previewed opaque covers the layer below and hides its titles without an error. Fill the event names the graphics read, or their timing falls back to silent defaults.
8. The pilot assembles the first integrated animatic (real kit, layers, music, same commands as the final), looks at every text shot, every fall and every focus pull, and sends defects to their owners before the client sees it: each role validated its part on substitutes, so integration defects only appear here. Deliver it beside the reference, synchronized, and list what is still a proxy.

## Diagnostic tree
- The viewer does not know what to fear or expect? → Is the precursor event readable long enough (exposure ≥ `min_read_s`, local contrast)? Otherwise: tighter frame, more time, or a sound pointing at the source.
- The reveal falls flat? → Is there contrast before it (calm, wide frame, silence)? Was the tightest shot size wasted earlier? Can a fresh observer name what was revealed after one viewing?
- The action becomes confusing after a cut? → Screen direction, axis, scale jump, action phase at the cut.
- The slow motion feels long? → Does it reveal new information? Otherwise shorten or remove it.
- Everything feels restless? → Camera moves without a named effect; freeze shots to reserve motion for the accents.
- The film feels flat despite cuts? → Do the cuts land on action changes and sound accents, or at random?
- An insert must open onto the whole subject? → Try a continuous pull-back of the same camera before a cut (see `three-d-staging/references/workbench.md`, "Product commercial grammar").
