---
name: video-shotcraft
description: Wrapper for github.com/Vincentwei1021/video-shotcraft - 124 motion-graphics shot cards (gallery https://vincentwei1021.github.io/video-shotcraft/), the Ink Press product-promo template, Remotion components, beat sync and SFX sourcing. Use when the user names video-shotcraft / ShotCraft, picks a shot card by name from its gallery, or wants a cinematic product promo from a web page or app. Not the default video style (that is history-reels-3d).
---

# video-shotcraft (wrapper)

The full skill lives in the upstream repo (~100 MB, not vendored here).

1. Make sure it is checked out: `[ -d ~/video-shotcraft ] || git clone --depth 1 https://github.com/Vincentwei1021/video-shotcraft.git ~/video-shotcraft`
   (or run `sh scripts/setup-motion-tools.sh` from the BAXADIR root).
2. Read `~/video-shotcraft/SKILL.md` completely and follow it. All its relative paths
   (`references/`, `template/`, `gallery/`, `demos/`, `assets/`) are relative to `~/video-shotcraft`.
3. Shot cards: `~/video-shotcraft/references/` and the gallery; when the user gives a card name, find it there first.
4. Keep the user's video project in this repo (its own folder), not inside `~/video-shotcraft`.
