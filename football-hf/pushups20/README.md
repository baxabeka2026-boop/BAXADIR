# 20 Push-ups Challenge (16:9, 30 s, no voice)

Rhythm-lane workout video: a football keeper does push-ups in time with the lane, five ranks, rising tempo.

- `assets/chart.js` - all words, moves, tempos and ranks. Picture and sound both read it.
- `assets/rig.js` - the character. `assets/scene.js` - stadium, lane, HUD, end card.
- `tools/music.py` - builds `assets/mix.wav` (needs numpy, scipy, ffmpeg). Run it before a render, and again after any change to `chart.js`.
- `tools/stills.cjs` - contact sheet: `node tools/stills.cjs out/a.jpg 0,8.05,20 3 640`.
- Render: `hyperframes render -q high -f 30 -o out/video.mp4` (through the hyperframes skill's launcher).
