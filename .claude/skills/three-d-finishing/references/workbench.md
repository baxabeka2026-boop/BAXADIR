# Finishing workbench

Proposed methods, not universal recipes nor tests already run. Derive all thresholds and settings from the current brief. No value below prescribes a style, an asset or a set.

## Prepare a verifiable technical sheet
For each input: identifier/version, owner, project-relative path, dimensions, pixel aspect, rational frame rate, first/last frame, bounds convention, duration and handles. Keep source, timeline and output frame rates separate. Make rounding and conversion explicit if they differ; ask the pilot about interpolation/retime trade-offs.
For the composite: canvas, origin/framing, any resizing, pass type, color space, alpha and range. For the output: codec/container, profile, bit depth/pixel format, justified quality setting, color tags, duration, streams and end policy. Do not treat declared metadata as proof of the actual content.

## Editing: diagnose the cut
1. Play a window before/after the cut at real speed with enough context to understand the action.
2. Examine in slow motion and frame by frame if a jump seems unintended.
3. Compare position, motion, direction, eyeline, support and action phase on either side.
4. Check whether the ellipsis is understood and whether the sound prepares, accompanies or contradicts the cut.
5. Record timecodes and source + timeline frames; any proposed fix names its owner.

Symptom → hypothesis to verify → diagnosis:
- Action jump → possible mismatched phase → compare handles and phases, without moving body keys.
- Motion seeming to speed up → possible frame rate conversion/retime → compare settings and source/output spacing.
- Brief flash → possible gap, black, duplicate or out-of-range frame → decode every frame around the cut.
Criterion: intent readable at real speed and no unintended break in the examined coverage. A deliberate break must be approved, not automatically fixed.

## Compositing: check the interfaces
- Align passes by frame identifier, not by simple file order; detect gaps and offsets.
- Check full canvas, crop, overscan, origin, channels and any rescaling.
- Expose the path input → working space → processing → output → display. Identify baked-in transforms and tags that are merely declarative.
- Respect the semantics of data passes; do not arbitrarily apply an aesthetic transform to them.
- Identify straight/premultiplied alpha at the source. For an operation requiring unassociated color, handle unpremultiply/premultiply explicitly, with care at zero alpha, according to the actual software.
- Test edges on light and dark backgrounds, then check their stability in motion. Halo: check alpha convention, filtering, edge contamination and order of operations; none of these causes is certain without diagnosis.
- Check start/end, exposure changes and transparency passages; the absence of a problem on a still is not temporal validation.
Criterion: full range compliant, clean edges on the examined cases, approved look preserved and absence of double transform demonstrated by the graph/settings and a visual comparison.

### Titles over a 3D packshot
- Compose titles in 2D over the rendered frames, not in the 3D scene. Fix the reserved empty zone in the brief (for example the subject on one side, the other side dark) and measure its luminance (mean and 99th percentile) on the render.
- Have the 3D stage write a shared timeline file (fps, frame count, packshot start and end, cuts); a motion-design agent can then build logo, title sequence and compositing script in parallel, tested on a mock plate before the real frames exist.
- To darken the title zone without touching set materials: duplicate the key, link the copy to the subject collection, and during the packshot transfer energy from the original (set) to the copy (subject only).
- A fictional brand (name, tagline, palette) is a reversible default chosen by the pilot, stated to the client, and imitates no real brand.
- Fonts carry a free or purchased licence, and its text ships with the project.
- The copy of the key used to darken the title zone must inherit the light-linking exclusions of lookdev; a material lit by its own dedicated light is otherwise re-lit flat and shifts hue in wide shots. Check one final-quality frame per shot after the change.

### A logo or title revealed by an effect
- Render the emissive effect (flame, smoke, particles) on black and derive alpha from the brightest channel, which behaves like a screen blend.
- Keep the effect in front of the logo while it hides it, then cross-fade over a few frames to the logo in front of the effect with a soft dark halo behind the letters. If the effect stays in front, it eats a letter during the reading time.
- Check every frame of the reading window at full resolution, not only the last one.

### Matching the speed of an effect to a reference
Measure optical flow (median and a high percentile, in pixels per frame at the same frame width) on pairs of consecutive frames of the reference and of the render, on the pixels of the effect only. Aim for the same order of magnitude instead of judging speed on stills.

## Sound: timing and listening
Create a cue sheet: identifier, source/rights, timeline start/end, role, target sync, gain/automation and owner. Compare voice alone, then the mix; preserve the intent of pauses rather than filling every silence. Listen for attacks, transitions, sibilance, breaths, masking and encoding artifacts. Check sample clipping, peaks and the level metrics actually available separately; declare units, method and authorized target.

For each listening pass: file/version, range actually played, speed, channel/device if known and observations. Without accessible audio playback, mark listening NOT_OBSERVED and request an external check; waveforms and measurements do not replace it. No measured clipping does not guarantee a pleasant or intelligible mix.

### Preview an excerpt with the current mix
1. Choose a range that covers the cut to check, with inclusive bounds `first` and `last`. Note the frame `origin` that matches the start of the mix, the rational frame rate `fps` and the audio rate `Fs`; a timeline that starts at 0 is not handled like one that starts at 1.
2. Compute the absolute sample bounds with a tool: `Nin = round((first - origin) * Fs / fps)` and `Nout = round((last + 1 - origin) * Fs / fps)`. Take the samples `[Nin, Nout)` and reset the timestamps to zero. Round the two absolute bounds rather than adding rounded durations, and do not slow down again a mix that already contains the retime.
3. Render the same frames from the reopened release into a separate preview folder with a declared temporary profile. Save no override into the release and check that its hash is unchanged. Keep framing, frame rate and film time.
4. Mux only that audio range and check the exact file: `last - first + 1` decoded frames, video duration, audio stream and duration, full decode. Explain sample rounding and codec padding instead of shifting the sound to make the metadata match.
5. Deliver the excerpt with its credits, stating release, range, reduced profile and mix version. It stays a proposal to listen to until someone has listened: a correct mux proves neither the impact of the cut nor the quality of the mix.

## Export and playback check
Use `terminal` to discover the versions/options of the available tools, then run an export compliant with the contract. Assume no encoder is installed and no command option exists until verified. Use `read_file` for logs and `vision_analyze` for images that are actually accessible; these tools do not constitute listening, nor automatically continuous video playback.

After encoding, inspect the exact delivered file, not a proxy: metadata, decodability, start/end, every cut, dense passages and sync at start/middle/end. Compute the expected duration with a tool from the bounds and frame rate, then explain any difference via the rounding conventions. Check the full file when required; otherwise record the ranges not played.

### Master and sharing copy
1. When the job ends, identify the exact outputs and read the encoder report. Its zero exit code is neither an artistic verdict nor a validation of every copy. Check the master as written before making or announcing the sharing copy.
2. Read the real limit of the chosen channel. Pick resolution and quality for the copy from the content and the measured size, without stretching, implicit cropping or a frame rate change; its dimensions are not a new contract for the master.
3. Repeat on the copy the checks of streams, dimensions, frame rate, frame count, durations and full decode: a copy does not inherit the PASS of the master. If it is still too heavy, encode again from the master, never from a copy.
4. Grain: an encoder mode that preserves grain can multiply the size for a texture nobody sees at normal speed; for the web copy compare a normal mode on a still before accepting it.
5. For each file record name, version, size and hash, and attach the credits that apply. State the true resolution of the attachment and that the master is available.
6. Report separately: render finished, encodes verified, perceptual review done. A complete film can be sent for opinion while an independent review is still running, if that stage is authorized and labelled as such.

### Side by side with a reference
- Conform the reference to the film's frame rate, scale both halves to the same size with square pixels, label them, stack them horizontally and pad to a standard frame; trim to the exact frame count and use the sound of the new film. Pass the label font file explicitly, since a system font lookup may be missing.
- Check on a frame in the middle of an action that both halves show the same instant, and tell the client about visible event offsets (an impact that lands later, a shorter hold).

## Resume an interrupted render without mixing versions
1. Check the processes and their command lines before resuming: an old "running" status does not prove a render is still computing. List the expected outputs: every frame number of the contracted range and every output type (beauty, passes, previews); compare sets of frame numbers, not file counts or the last frame.
2. For each existing file: decode it (a file that exists can be truncated), and read its manifest line: file hash, render settings fingerprint, hash of the scene that produced it, software version.
3. Reuse a frame only if all of these match the current job; otherwise move it aside (never delete evidence) and re-render it.
4. Include temporal dependencies when re-rendering part of a range: simulations, motion blur across the boundary, temporal denoising, compositing and sound effects tied to those frames.
5. Run `procedural-blender-animation/scripts/approval_manifest.py sequence` on the result: missing or empty frames and padding collisions FAIL; out-of-range (possibly stale) files, wrongly padded files and byte-identical runs are only reported, so explain or remove each one yourself.
6. Count interruption time separately from work and compute time in the report; announce a new media only after the encode of the complete sequence is decoded and checked.
7. Define the ranges each fix invalidates. On ranges assumed unchanged, render a few witness frames from the new scene and compare them with the old ones, recording the difference and the justified tolerance; matching witnesses do not authorize reusing a range whose dependencies changed.
8. Check the exact encoded file, for example `ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate,nb_read_frames:format=duration,size -of json "<output.mp4>"`, then decode it fully with `ffmpeg -v error -i "<output.mp4>" -map 0:v:0 -map "0:a?" -f null -`; discover the installed tools first and compute the expected count and duration from the contract.
9. Review the boundaries between reused and re-rendered ranges on the final encode. Report "complete sequence", "encoded media", "verified URL" and "perceptual review done" separately: a technically successful resume validates neither motion nor sound.

## Guards for a long render
`procedural-blender-animation/scripts/render_frames.py` implements the resume rules for scenes built with `procedural-blender-animation/scripts/assemble_shot.py`; the rules below hold for any launcher.
1. Pin the release and the profile actually rendered: file hash, script versions, camera and range, maximum samples, adaptive threshold, denoising, shutter, effective resolution, colour. Render a witness from the reopened file without running the build again; reuse that witness in the final sequence only if profile, path and provenance are identical.
2. Size the batches from the cost of the heavy shots, the disk margin and the reporting rhythm. Log range, times, duration, exit code, invalid files and stop reason, and print a batch summary on the stream being watched: a job that only writes to a file can stay invisible to the notification system.
3. Accept a batch only if the process ends at zero, every expected output decodes at the required size and bit depth, and the log has no unclassified error. Stop on a non-zero code even when all images exist, keep the evidence and mark the batch so a resume does not silently skip it; readmit those images only after an explicit diagnosis.
4. Classify expected messages narrowly and keep the raw log. For an empty cache, check the frame index and the zero count in its manifest; pair companion lines with a justified message instead of allowing a generic substring. A probe of an unused compute backend may be ignored only as a documented opt-in, with the selected device confirmed, a zero exit code and a compliant witness. An exception found on one machine is not a universal rule.
5. Test the launcher with a clearly labelled fake renderer, away from production folders: normal exit; valid images with a non-zero code; unexpected log line; allowed and forbidden empty cache; resume after an error. A dry run leaves even an invalid image untouched: it may say what it would do, never delete or move an output.
6. Once admitted, give the long render to a supervised, resumable job and chain encode, media assertions and web copy on success only. Record the job handle, release, destination and log needed to resume; do not keep an agent waiting for hours, and do not conclude success from a successful start. When several agents share the machine, take the compute device through `procedural-blender-animation/scripts/gpu_lock.py`.

### Memory pressure and disk space
1. Note the free space of the output volume and the available memory before launch, before each family of heavy shots and after an abnormal variation. Record system memory, virtual memory and device memory separately; they are not the same reserve.
2. Budget the remaining outputs, the intermediates, the encode and a margin for the system. Do not size the margin on the final images alone: virtual memory can grow on disk during a volumetric shot.
3. After a sudden change, compare the size of the project's outputs, the memory figures and the job events before naming a cause. Free space that comes back proves neither a clean-up nor a fix; free space that drops does not prove a cache leak. Say "unknown" when the measures do not show the cause.
4. When the margin becomes too small, let the guard stop the next batch, or stop cleanly the process you own, then resume from checked checkpoints. Never delete sources or shared caches, close other applications or lower the profile silently to gain room.
5. When the render slows down, compare cost per frame, shot family, available memory and concurrent jobs before blaming a shader or announcing a new remaining time.

### Progress from checkpoints and remaining time
1. Before launch, log the release hash, the job identifier and the launch boundary in an append-only log. Older events stay but are kept apart: the stop of an earlier witness render is not a new incident.
2. Read complete events only and ignore a last line still being written. Build the set of frames validated by successful batches or explicitly re-checked, and use its union, since resumed and overlapping ranges would count a frame twice. Remove invalidated ranges; add neither the files of the running batch nor fixtures.
3. Progress = validated frames / expected frames. It is the technical coverage of the images, not the share of compute time spent nor an artistic validation.
4. In a progress note give count, percentage, any new incident and any change of phase. Give the time of the last verified point when it is no longer current; a live process or an old report is not proof of progress.
5. Remaining time = sum over shot families (remaining frames x cost measured on that family with this profile) + restarts and loading + encode and checks. Update it when heavy shots begin, name the families that are still assumed and give a range. Do not extrapolate the film from its first calm shots or from a few critical frames; replacing a cache or a profile voids the old measures.

## Self-contained Blender project and external caches
1. Inventory the dependencies actually consumed: images and tiles, volumes, sounds, fonts, clips, linked libraries, geometry caches, particle/cloth/fluid caches and Geometry Nodes bakes. Separate built-in resources, embedded data and external files; do not assume `pack_all()` covers every family.
2. Ship the external dependencies needed with relative paths, frame range, hash and scene/settings provenance. For a simulation, check both the bake state and the files consumed. If a sequence or cache type cannot be audited exhaustively, name the missing coverage instead of declaring the project self-contained.
   - Also check file prefixes built inside nodes or custom properties: they can escape the standard path inventory. Check frame indices and the hold or interpolation policy at subframes, not only that the first file exists.
   - Save the copy at its destination before assigning relative paths, relink the caches, then save again and compute the final hash: some software resolves relative paths against the file currently loaded.
   - A bundle can replay its local caches and still keep an absolute render output folder. Declare that destination; reading tests do not prove that outputs are portable.
   - Check the hashes of the whole bundle, then reopen it from another location and prove that every resolved cache path lands inside it: a moved file can still read the absolute sources that remain reachable. Do not move or hide another agent's caches to run this test.
   - Separate weak provenance references from runtime dependencies; justify what is needed by resolving and reading it rather than deleting datablocks to clean a report.
   - Hard links avoid copying large immutable caches on the same volume. Declare them as shared data, forbid any write through them (content, attributes and permissions may be shared with the source), and distinguish apparent size, real use and the size of a future archive. Detach a link before writing a variant.
   - When one cache family is replaced, spell out the set by role (kept particles, new volume, matching manifest and transform) and update prefixes, sequence names and checker expectations: a test still coded for the old cache passes as long as that cache is reachable.
3. Reopen the copy in a separate process with auto-run disabled. Check the identity of the loaded file before auditing: an empty `bpy.data.filepath` means no saved file is being examined. Use `--python-exit-code 2` so an audit script's exceptions are not hidden by a successful Blender exit.
4. Check both the exit code and a fresh report for this version; a missing, stale or partial report proves nothing. Classify every error message even when the checker returns PASS: for an empty geometry compare its header with the expected count of the manifest; for a missing simulation relation look at the active components and the data really consumed. Keep the dependency audit separate from actual replay. An audit that detects a Python driver must not run it to prove it exists.
5. Report separately: textures packed, dependencies shipped, caches replayed, render reproduced and perceptual quality observed. None of these checks alone is a global validation.

## Verifying without the usual tools
- Without a probing tool, the container structure can still be read (tracks, durations, frame count, resolution) by parsing the file directly.
- Decode a few frames back from the delivered file (start, every cut, end) and compare them with the source frames: this catches offsets, missing frames and colour shifts.
- An audio stream slightly longer than the video can be normal codec padding; check that it is padding and not drift.

## Neutral exercise — to be performed, not executed
Inputs to be provided by the operator: two authorized shots showing a continuous action or an intentional ellipsis, their approved ranges, an alpha pass if available and an optional short soundtrack. No asset is imposed.

1. Write the contract and writer, inventory the inputs; leave the unknowns visible.
2. In an authorized working copy, assemble a cut, composite if needed and place the available cues.
3. Prepare a diagnostic variant isolating one chosen defect: offset range, double transform, wrong alpha convention or out-of-sync cue. Never introduce these defects into the approved sources.
4. Export a compliant version and a clearly labeled variant, if the budget allows.
5. Compare metadata, real playback, slow motion and dense frames around the risk; listen if sound is accessible.
6. Hand over the evidence and request an independent review without revealing an expected verdict.

Acceptance: explicit contract; defect localized with reproducible frames; hypothesis distinguished from fact; fix made in the writer; export re-checked; no sound or temporal quality claimed without observation. If an input, software or listening is missing, return BLOCKED/NOT_OBSERVED on the affected check, not a fictitious result.

## Local fixes in the edit
- *Key element merging with a background of the same colour:* brighten it and slightly darken what lies just behind, with a mask computed from the final scene (same camera, same blur, occlusions included) rather than drawn by hand, and a strength that ramps in and out. Check that there is no halo and that the rest of the image does not move. Recompute the mask if the shot is rendered again.
- *Light jump too harsh at a cut in continuous action:* lift the midtones slightly on the last two frames of the dark shot and lower the exposure of the first frames of the bright one, returning to normal over a few frames. No crossfade, which doubles the action. Measure the mean grey on both sides before and after.

## Sound effects on the final animation
- Read in the evaluated scene, to the half frame, the real supports, grips, impacts, rebounds and stops, then write a table frame / sound / before / after. Gestures slip by a few frames during animation, and contacts appear that the breakdown did not foresee. Each strong action has a sound, and an intended silence lasts as long as the played stillness.
- Simulate a small speaker (mono, lows cut): an impact made only of lows vanishes there. Add midrange and duck the music briefly around it rather than raising its level.
- For a sound whose taste is uncertain (accessory voice, beep, gimmick), also deliver a mix without it at the same level: the client decides by ear, with no new render.
