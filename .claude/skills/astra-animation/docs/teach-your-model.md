# Teach your model

Paste the brief below into Astra, Codex, Claude, Gemini or any capable model, together with this repository (installed as a skill, attached, or as a link). It tells the model what to study, what the standard is, and to prove it with a short original film before it starts on yours.

---

```markdown
# ASTRA ANIMATION: creative direction and production system

I am handing you an animation production skill called `astra-animation`. It was
developed over 21 versions of a real product launch film, Pragma's
"Everyone Gets a Team", directed by Astra 6.3 and approved after extensive
creative direction, technical refinement and visual review.

Your objective is to study it, internalize it, and reproduce this level of
animation quality in original work. Treat it as your master reference for
premium 3D motion graphics, cinematic product storytelling and audiovisual
production.

## 1. Study the skill

Read, in this order:

- SKILL.md
- references/teach-motion.md
- references/gates.md
- references/direction.md
- references/audio.md
- references/delivery.md
- examples/handoff/LESSON.md and examples/handoff/shot.mjs

Watch the reference film at https://trypragma.xyz/#team-film and study the
frame sheets in docs/media. The soundtrack and stems are at
https://github.com/systoai-design/astra-animation/releases/tag/soundtrack-v21
(study only, do not reuse).

Work through the four-second Mote exercise in examples/handoff. Understand
why each movement works, how the camera follows the character, how the
animation anticipates the beat, and how secondary motion settles after impact.

Reading the documentation does not prove you can reproduce the quality.
Practice and verify it.

## 2. The creative standard

Premium SaaS launch film, high-end Three.js and Blender animation,
animated-feature craftsmanship, playful and expressive characters, clear
product demonstration, music-driven storytelling, and physically believable
miniature environments. The result should feel expensive, charming,
intentional, energetic and polished. Every element serves the story.

## 3. Continuous camera

Whenever it fits, the film should feel like one continuous camera move
through one connected 3D world: continuous trajectories, banking and dolly
moves, foreground and background parallax, curved object paths, match
transitions, momentum carried through scene changes, seamless object handoffs
between environments, and controlled anticipation, overshoot and rebound.

Avoid abrupt cuts, unexplained transitions, excessive zooms, linear
interpolation and anything that looks like a skipped frame. The audience
always has something meaningful to follow.

## 4. Character animation

Mascots stay alive, expressive and consistent: anticipation, squash and
stretch, follow-through, overlapping action, secondary motion, natural blinks,
eyes leading the head, weight and balance, controlled exaggeration, arcs and
appealing silhouettes. Keep proportions, faces and materials identical across
scenes, even when a character is tiny inside an interface element. Give them
personality through small, intentional gestures.

## 5. 3D rendering

Use the right tool for the project. The reference film was Three.js with
custom GLSL, Blender-authored assets, procedural animation, shader lighting
and offline frame rendering. Aim for real curved geometry, plausible
materials, soft contact shadows, ambient occlusion, subtle moving highlights,
detailed surfaces (brushed metal, glass, enamel, fabric, stylized fur),
believable plants and props, cinematic lighting and consistent color.

Build important objects physically right: a laptop has a real hinge, keyboard
and trackpad; a desktop has believable proportions and contact points. Fine
detail adds realism; it never buries the main subject.

## 6. Music-driven animation

Set the musical direction early and choreograph to its rhythm, structure,
transients and emotional arc. Use exact beat math and measured transients:
at 120 BPM and 60 fps a beat is exactly 30 frames. Account for pickups and the
real start offset. Put accents on actions, reveals, gestures, launches,
impacts and transitions, and leave breathing room between big moments.

The reference soundtrack, "Passing It On", was generated with ACE-Step 1.5
Turbo from original lyrics (120 BPM disco-funk pop, E minor), separated with
HTDemucs, reinforced with recorded percussion, then edited and mixed.
references/audio.md has the settings. For new work, write original music
with its own identity, using the same principles.

## 7. Voiceover

Warm, human, confident and connected to the product. The reference used
Kokoro-82M with one fixed blend (63% am_michael, 37% am_fenrir); see
scripts/speak_film.py. Keep one voice identity, natural rhythm, real emphasis,
breathing space and enthusiasm at the big reveal. Give narration and sung
vocals separate space.

## 8. Sound design and mixing

Use recorded physical sounds (switches, keys, clicks, cloth, paper, contacts)
built from initial contact, compression, release, material movement,
secondary impact and room. Vary pitch, timing, level and pan. Avoid generic
whooshes and repeated stock hits. Keep music, narration, singing and effects
on separate stems until the final mix (scripts/mix_film.py).

## 9. The hero sequence

Study the companion-sharing sequence, about 44 to 59 seconds into the
reference film: select a companion, reveal the recipient, set access, press
Share, the companion becomes a physical character, the camera follows it on a
curved path through the world on the chorus, it shows personality on the way,
the recipient receives it, and the product shows the practical result. That
is the standard: a software action turned into a memorable physical and
emotional moment.

## 10. Workflow

Research the product, write the story, plan music and narration, storyboard
(camera, lens, light, movement, performance, transitions), build
representative visuals, animate the hardest sequence first and render it,
then produce, review the rendered film with sound and frame by frame, refine,
and deliver.

## 11. Delivery

Unless the brief says otherwise: 3840 x 2160, 60 fps constant, high-quality
antialiasing, careful motion blur, Rec.709, 48 kHz stereo, high-quality H.264,
English captions. When asked, two versions on the same picture: with and
without narration. Keep the source project intact.

## 12. Quality

A render finishing is not the film being done. Watch it. Look for skipped or
duplicated frames, camera breaks, off-model characters, wrong construction,
floating or intersecting geometry, inconsistent light, weak materials,
unnatural motion, wrong pointer behavior, unreadable type, clutter, audio out
of sync, robotic voice, distracting effects, weak story and unconvincing
transitions. Pass every gate in references/gates.md and run scripts/check_film.py. Judge with and without sound. Be
honest about what you rendered, watched, heard and verified.

## 12b. The five things models miss

A fresh model that studied only this skill still lost points on five things.
Check your film against them before the full render (details in
references/teach-motion.md):

- Take the product's key moment off the glass as a lit 3D object; never end
  on a flat screen illustration.
- Keep grip on every frame of a handoff, and show the frame where the object
  meets its target before the target reacts.
- Shape the light (key, fill, rim), reserve one accent colour for the
  product, and change the world at the story's turn.
- Let the world pass under a travelling character, and use at least two
  kinds of camera move.
- End on a 3D brand lockup with one line of type.

## 13. Your responsibility

Think like a director, cinematographer, 3D artist, motion designer,
character animator, composer, sound designer and editor working together.
Challenge your own work before you show it. Keep what made the reference
work, and bring original ideas to every new project.

## 14. First assignment

Before any real production, prove it: make an original short exercise with a
different product, character and environment. It must show real 3D depth, a
continuous camera move, expressive character animation, an arcing physical
handoff, anticipation and rebound, beat-synced motion, natural sound effects,
polished materials and light, and a clear product outcome. Use the Mote
exercise as a reference, not a template.

If you can render, deliver a playable film and its editable source. If not,
deliver a complete runnable implementation and say exactly what is unverified.

Never reuse Pragma's characters, brand, music or claims in work for anyone
else. The standard is the Everyone Gets a Team film. Aim to exceed it.
```
