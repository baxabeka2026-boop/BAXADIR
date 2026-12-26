# Workbench — staging, story and camera

## Working frame
Staging organizes what the viewer learns, when, and from which point of view.
Separate story truth, character intent and information accessible to the audience.
The pilot arbitrates conflicts between readability, style, duration and budget; staging frames the options.
Read the pilot's common contract before working on project files.
Do not replace a missing brief with a story or aesthetic taken from another project.

## 1. Actionable intent sheet
Write four lines: event, stakes, transformation, intended impression.
Add a target-reading sentence: "at beat X, we understand Y because Z is visible".
For each reference, note the observed effect, not the assumed technique.
Example of a neutral criterion: the relationship between two volumes must be readable before the change of state.
Do not prescribe a universal palette or focal length; make the choice depend on the effect.
Output: dated/versioned sheet, hypotheses separated from validated decisions.

## 2. Causal beat sheet
Use the columns: ID, initial state, trigger, action, change, viewer information, target duration.
Run a deletion test: if removing a beat changes neither comprehension nor rhythm, justify its presence.
Check prerequisites: no essential effect depends on information never shown.
Mark moments requiring a contact, an expression or an unconfirmed rig capability.
Pass these needs to the technical owner; do not assume their feasibility.
Output: beat sequence with open questions and dependencies.

## 3. From thumbnail to storyboard
For difficult beats, propose at least two genuinely different distributions of masses.
Compare at thumbnail size and in flat shapes: subject, action, opposition, eye destination.
Gauge the useful negative space by looking at the gaps separating the meaningful parts.
Test whether an overlap creates a merge, a tangent or a false depth relationship.
Draw the target pose and its function; execution and in-betweening belong to the animation owner.
Annotate each panel: eye entry, dominant event, eye exit, provisional duration.
Output: a storyboard precise enough to produce a mockup, without decoration that hides problems.

## 4. Camera and perspective mockup
Place representative volumes at project scale and keep witness positions.
Compare camera variants while holding the other variables identical.
Observe relative size, overlap, depth, close-range distortion and room available for the action.
A change in distance and a change in field of view can preserve the framing yet change the relationships.
Note the settings actually used rather than vague qualifiers like "more cinematic".
If a body orientation must change, open an interface request instead of editing it silently.
Output: comparable captures, chosen camera and reasons for rejecting the alternatives.

## 5. Focal attention
Establish the intended order of information: primary, secondary, context.
Examine contrast, size, motion, sharpness and placement as possible sources of competition.
Staging handles composition and timing; lookdev handles the agreed light and material adjustments.
Test the moments before and after the beat: a distraction can appear between two readable poses.
Evaluate at the intended size and within the intended broadcast safe margins.
Output: attention map per beat with conflicts assigned to an owner.

## 6. Continuity and editing
Draw a minimal floor plan with axes, landmarks, eyelines and expected movements.
For each cut, confront the end of the outgoing shot with the start of the incoming shot, then play the transition.
Note screen direction, subject size, action phase and point of attention at the cut.
Do not treat an axis rule as an absolute prohibition: a break must serve a readable intent.
Compare cutting early, on the change and after the consequence when the rhythm is ambiguous.
Output: continuity/cuts table with observations and motivated choices.

## 7. Animatic review
Export with documented aspect ratio, frame rate, order and durations.
Do a first viewing without pausing; note moments of doubt with timecodes.
Do a second, targeted pass to distinguish lack of information from lack of reading time.
If the observer already knows the story, flag this bias; do not present this review as a naive test.
Temporal evidence names the media, its version, the interval and the playback mode.
Without actual playback, record `NOT_OBSERVED`, even if the thumbnails look correct.
Output: short list of fixes ranked by effect on comprehension, then cost.

## Observed pitfalls: moving subjects
- A follow camera with a soft spring loses a fast subject. Check that the subject stays in frame over the whole shot, not only at its middle.
- Check the last frames of each shot: a shot that outlasts the subject's exit shows an empty frame; cut earlier or follow.
- A thin object perpendicular to the motion (a hoop, a gate) is invisible from a camera at right angles to it. Test its orientation against the planned camera on a still before designing the move.
- A shot opening on an empty set before the subject enters reads as dead time; check the first frames too.

## Product commercial grammar
- Structure: choose the event that reveals the product's value (use, reaction, light, assembly, comparison) and derive order, shot sizes and hold times from it. No fixed sequence is a default. The end shot reserves an empty zone for titles, and its duration comes from the measured reading time.
- Dynamism can come from a speed ramp around the key moment, camera moves that accelerate fast and brake long and clean, a camera that travels with the action, or a rack focus. Use a device for a named effect, not all of them by default. Study real commercials of the genre and name each borrowed device with its effect.
- Integrate a speed ramp frame by frame (source time += rate at the half frame) and keep source time continuous across cuts, otherwise motion blur smears at the cut.
- Continuous pull-back from an insert to the whole subject: interpolate the log of the framed height with a monotonic cubic and derive distance = height × focal / sensor height; dolly and zoom then read uniform, without overshoot.
- Macro focus: cast toward the subject layers only (others ignored), or take the nearest hit of a small ray bundle for the front face, then smooth over a few neighbouring frames. A single central ray jumps between recessed and protruding parts.
- "Light sweeping in the dark" opening: a glossy-only strip makes the travelling reflection and a soft spot the moving pool, both placed per frame relative to the camera target and linked to the subject; turn the main key fully off (a compressive view transform relights everything from a small fraction).
- A tall subject in a horizontal frame (tower, bottle, exploded view): a crane move along it, each part filling a good share of the width, reads better than a static wide shot where it occupies a sliver of the image.
- Parts that brush past the camera: keep the main subject visible behind them, since isolated parts lose their scale. Bend and twist them if the material is flexible, check collisions and camera distance along the whole path, and prefer one readable pass to two very brief ones.
- Two views of the whole subject in a row (sweep, then closing shot): merge them into one move that brakes and ends on the closing frame; the cut brings no information.
- Successive beats of the same kind (contacts, fits, steps): space them evenly with several frames between them. Simply speeding up the original action packs the last ones together and they can no longer be counted.

## Cinematic pass on a storyboard or animatic
Run it on the current panels or cut, before any costly render; record results in `three-d-quality-review/templates/artistic-review.md`.
- **Cause → effect:** for each beat, name the visible cause and the consequence; an effect with no cause, or a cause with no consequence, is flagged.
- **Space:** a spatial diagram exists; screen directions, the action axis and landmarks hold across cuts, or the break is deliberate and readable.
- **Eyelines:** each gaze points somewhere the viewer can follow; the next shot rewards it.
- **Camera:** every move or angle change has a motive (reveal, follow, compare, redirect); shot sizes vary with the beats, not at random.
- **Tempo:** the map shows lulls, escalation and a payoff; no stretch of equal intensity longer than the beat needs.
- **Effects:** each one serves a story function and has room to be read (not hidden behind the subject, not cut before it lands).
- **Thumbnail test:** the essential moments still read at thumbnail size.
Each item gets PASS, REVISE or NOT_OBSERVED with the panel or timecode as evidence.

## Diagnostic tree
- Is the action understood without explanation?
  - No: is its decisive event shown?
    - No: add information or revise the beat structure.
    - Yes: are its silhouette and negative space readable?
      - No: propose framing or a target pose; pass the body to its owner.
      - Yes: does reading time or a distractor mask the information?
        - Insufficient time: test a different duration in the animatic.
        - Competition: separate in time or in composition; coordinate with lookdev if needed.
  - Yes: do spatial relationships remain consistent across cuts?
    - No: check axis, screen direction, landmarks and point of attention at the cut.
    - Yes: does the rhythm serve the expected transformation?
      - No: test deleting, merging or moving a beat.
      - Yes: record the pass with the observed evidence, without generalizing it to the final render.
- A frame works on its own but fails in playback?
  - Check camera moves, transient occlusions, anticipation and continuity rather than polishing the panel.

## Neutral gradable exercise — NOT EXECUTED
Subject: an abstract mechanism must reveal a relationship between three volumes without explanatory text.
No character, palette, angle or style is imposed.
Produce an intent, a beat sheet of three to five changes, two alternatives for a risky beat,
a storyboard and an animatic of explicitly chosen duration.
Use simple shapes; the exercise requires neither a rig nor detailed body animation.
Before production, note what an observer should be able to recount and which links must remain visible.
Evaluate: recoverable causal order, distinction between volumes, absence of unintended merges,
spatial continuity at cuts and enough time to identify the main change.
Expected evidence: sheets, variants, complete media, playback timecodes and observation notes.
If possible, gather a retelling without revealing the intent; otherwise declare self-review.
Success: all pre-declared local criteria are observed; readability defect = `REVISE`.
Essential tool or input missing = `BLOCKED`; media not played = `NOT_OBSERVED`.
Initial status: exercise proposed, not played; no narrative or temporal validation acquired.
