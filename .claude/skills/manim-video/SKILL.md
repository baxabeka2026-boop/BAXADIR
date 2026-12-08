---
name: manim-video
description: Math / science explainer animations with Manim Community (github.com/ManimCommunity/manim) - equations, graphs, geometry, 3Blue1Brown-style motion. Use when the user asks for a Manim video, a math-style explainer, animated formulas or graphs, or an insert for a reel (e.g. the "You see," X-ray beat) drawn as a Manim scene.
---

# Manim

Installed as a uv tool: `~/.local/bin/manim` (Python 3.12, Cairo/Pango). If missing: `sh scripts/setup-motion-tools.sh`.

- Write scenes in a project folder (e.g. `manim/<name>/scene.py`), class per shot, `from manim import *`.
- Vertical 9:16 for reels: `manim -qh -r 1080,1920 --fps 30 scene.py MyScene` (`-ql` for fast drafts).
- Transparent insert for compositing into Remotion: add `-t` (outputs .mov with alpha) or `--format webm -t`.
- Output: `media/videos/scene/<res>/MyScene.mp4`. Use `--disable_caching` when iterating.
- No LaTeX is installed: use `Text`/`MarkupText` instead of `MathTex`/`Tex` (or install texlive first).
- Check frames before delivery: `manim -s` renders the last frame as PNG; look at it.
- Docs: https://docs.manim.community/
