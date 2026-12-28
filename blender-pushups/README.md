# 5 Push-ups Challenge (Blender, 16:9, 10 s, no voice)

Everything is built by script in Blender 5.3 (`pip install bpy`), Cycles on CPU.

- `timeline.json` - words, moves and their times. Picture and sound both read it.
- `build.py` - stadium, lane, character, camera, light. `python3 build.py -- --stills 1,60,150 --scale 40`
- `render.sh [1280x720] [samples]` - all frames, two processes, can be re-run after a stop (about 10 s a frame on 4 CPU cores).
- `music.py` - soundtrack to `out/mix.wav` (numpy, scipy, ffmpeg).
- `finish.sh` - frames + sound to a 1920x1080 MP4.
