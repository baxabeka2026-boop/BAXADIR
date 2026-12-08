# Football Stick Stars — how the demo was made

**Film:** "Messi vs Ronaldo", 42.5 s, 1080×1920, 60 fps, one English narrator (Kokoro bm_george, speed 0.95).

**Story (9 lines):** heights (1.70 m vs 1.87 m), the split of football, Ballon d'Or stacks (5 vs 8),
Champions League stacks (4 vs 5), Ronaldo's international goals record, Messi's 2022 World Cup,
"So, who is the greatest?", and the payoff: twenty years, one handshake (gold pulse through joined hands).

**Shots:** two players pop in on paper → height rulers → a crowd splits in half → trophy stacks (the native
move) → a celebration jump → the World Cup lift → both turn, walk in, shake hands, pulse.

**Score:** synthesized in `demo/mix.py` — 104 BPM, F–Dm–Bb–C, Karplus-Strong pizzicato + marimba + ticks,
vibraphone chord on the handshake; foley from the library's `core/audio/sfx`; voice ducks the music.
Mix to −14 LUFS with `core/render/mux.sh`.

**Facts:** Ballon d'Or Messi 8, Ronaldo 5; Champions League Messi 4, Ronaldo 5; Ronaldo is the all-time top
men's international scorer; Argentina won the 2022 World Cup. Heights as commonly listed (1.70 / 1.87 m).
The players are caricatures; no real voices are imitated and no words are put in their mouths.

**Build:** `sh demo/build.sh` (renders video, mixes audio, muxes).
