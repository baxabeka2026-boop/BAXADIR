# Case study: *Everyone Gets a Team*

Pragma's brand film. 97.5 seconds, 60 fps, 5,850 frames, delivered at 1920 × 1080 and 3840 × 2160, in two mixes: song with narration, and song only. Directed by Astra 6.3 inside [Pragma](https://trypragma.xyz) using this skill, with notes from the Pragma team between rounds. [Watch the full film](https://trypragma.xyz/#team-film).

![The film every 2.5 seconds](media/every-2.5-seconds.jpg)

## The brief, as one line

Everyone on your team gets their own AI companions, and they can share them. The one action that matters is **sharing a companion with a teammate**, so it gets the most screen time and the clearest outcome.

## One clock for picture and sound

The song runs at 120 BPM and the film at 60 fps, so a beat is exactly 30 frames. The drums start at film time 5.000 s with the first downbeat at 5.200 s, which puts exactly 24,000 audio samples (48 kHz) between quarter notes. Every camera move, character pose, interface state and sound cue is sampled from the same film time. Nothing is keyed to how long the previous frame took to draw.

## Beat map

| Film time | Picture and music |
| --- | --- |
| 0:00 to 0:05 | The desk wakes up. A spark travels from a Pragma key to Pip. Muted guitar and a soft sung pickup join the switch. The spark's hits at 1.68, 2.18, 2.68, 3.18 and 3.72 s are matched one for one in the sound design. |
| 0:05.20 | The first full kick lands on Pip's wave, at the top of the wave. The spoken question spans the camera move. |
| 0:12.56 | The first sung hook answers the question as the logo appears. |
| 0:21.30 | Fenn's magnifier handle follows his paw on the selection card. |
| 0:26.61 to 0:27.69 | The backing dips around the three badge releases, so each release is heard. |
| 0:44.50 | The narrator brings Maya and Leo into the story. |
| 0:52.54 to 0:56.61 | The vocal pickup carries into the Share button hit. Fenn crosses the night city on the refrain. At 54.20 he turns to camera and winks. The drums, pared back to a foot stomp and claps during the share, return at 53.2. |
| 1:16.54 | The song breaks down to a voice, a snap and the opening guitar. Pip's phone cue comes through. |
| 1:24.54 | The last sung hook lifts into the final assembly. |
| 1:30.79 | The narrator signs off. The band resolves under the tagline. The final hit rings at 93.2 s. |
| 1:35 to 1:37.5 | The credit "Made in Astra 6.3 using Pragma" gets its own switch sound, a reprise of the very first one. |

## The handoff at the centre

Sharing is the dramatic centre, built exactly as `references/direction.md` describes: establish Leo and what access he gets, press Share, lift Fenn into the night sky, reveal the folder, wink, then show Leo getting a useful result. Fenn uses the same rig on the selection card and in flight, so his silhouette never changes at the handoff, and the folder travels with his paw and opens along its bottom fold.

![The share flight](media/share-flight.webp)

## How the picture was built

- **Stage:** about 10,000 lines of three.js across 61 files. One file per performer or prop family (Pip, Fenn, the plush companions, the badges, the bakery, the padlock), one for the camera rail, one that maps screening time to pose time.
- **Characters:** Pip comes from Pragma's onboarding model. Fenn's fur is tapered guard hairs generated in code that stay attached as he moves. Ear tips and tails deform in local mesh space.
- **Surfaces:** six original periodic 768 × 768 texture fields (value, roughness and two slopes), projected along each object's own axes and mipmapped. The croissant is a rising, tapered profile wrapped into a curve, with the toast colour following each folded lip.
- **Light:** half-float render targets with a soft highlight shoulder, two ambient-occlusion radii for small contact shadows inside wider shading, strip-light reflections on metal.
- **Screens:** the monitors show the real product interface as images inside the 3D scene. The 3D geometry renders at full size; the interface images keep their own source resolution. The skill asks the agent to say which is which when it reports resolution, so we do.
- **Rendering:** offline in headless Chrome, drawn at 2560 × 1440 with 4× antialiasing and downsampled to 1080p with Lanczos. The 4K pass draws at 3840 × 2160.

## Render reels

The film renders in six reels on half-open frame ranges of the global clock, then joins without re-encoding. Each reel must have exactly `after - first` frames before it is kept.

| Reel | First | After | Frames |
| --- | ---: | ---: | ---: |
| start | 0 | 1020 | 1020 |
| cast | 1020 | 1920 | 900 |
| tools | 1920 | 2640 | 720 |
| share | 2640 | 4020 | 1380 |
| publish | 4020 | 5020 | 1000 |
| finish | 5020 | 5850 | 830 |

Both mixes share one encoded picture. `check_film.py --same-picture-as` proves it: the narrated and song-only cuts have the same video hash.

## How the sound was built

- **Song:** *Passing It On*, original English lyrics and arrangement for the film. The sung lead and backing were generated locally with ACE-Step 1.5 Turbo and separated with HTDemucs. No preview music, artist recordings or cloned artist voices were used.
- **Drums:** sequenced from 30 individual CC0 drum strikes (Karoryfer Samples' Big Rusty Drums and Gogodze Phu Vol II, Versilian Studios' Virtuosity Drums performed by Austin McMahon, all in the Audizer mixes, plus claps from the Versilian Community Sample Library). Odd sixteenths sit 9 ms late, hands and feet are offset separately with a fixed seed, and the kit drops out for the badge impacts. No loops.
- **Narration:** Kokoro 82M through kokoro-onnx, run locally, one fixed blend of two stock English voices (63% and 37%) for the whole film. No personal voice samples. The stem is dry, 48 kHz 24-bit, at −17.46 LUFS integrated with a −1.38 dBFS peak; the singing windows are silent so voice and vocal never collide.
- **Effects:** CC0 recordings by 1j01, unicaegames, OwlishMedia and Kenney, built into physical hits: a switch has a quiet downstroke, a distinct return and desk resonance.
- **Mix:** instrumental, sung lead, sung hooks, narration and effects all start at picture zero and run 97.5 s, so a mix change never moves the picture.

## What the review watched for

The skill's review job turns each risk into a check at a known time. For this film the checklist included:

- **The badge handoff around 24 to 28 s.** When a badge changes parent it must keep its world transform and only one copy may be visible per frame, or a double image flashes for a frame.
- **Pip's smoothness on the monitor and the selection cards,** where the same rig is seen at two sizes.
- **Close-up props:** the connected laptop's hinge and key bed, and the phone's silhouette, because the camera gets close to both.
- **The logo's travel at 90.9 to 92.2 s** and the separate credit at 95 to 97.5 s.
- **Every reel join,** checked for frame count and time grid before the master was assembled.

## Rebuild it yourself

The full project (stage, score, narration scripts, mix and delivery) is Pragma's. The parts that generalise are in this repository: the rules in `SKILL.md` and `references/`, the motion helpers and the film checker.
