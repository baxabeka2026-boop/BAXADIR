# Archa chirog'i: yong'in xavfsizligi videosi (9:16, 24 fps, ~67 s)

Matn: `SCRIPT_girlyanda.md`. Ovoz: `voice/voice.wav` (Gemini TTS, Charon, yaxlit yozuv).

Tartib (Blender 5.3 `bpy`, numpy, scipy, pillow, ffmpeg kerak):

1. `python humans_prep.py ROCKETBOX_DIR DIR/humans.blend` - odamlar (repoda saqlanmaydi)
2. `python tex.py` - to'qimalar; `python firesim.py tree` (yana `tree2`, `small`, `smoke`) - olov va tutun simulyatsiyasi
3. `python timeline.py`, `python audio/sound.py` - vaqt jadvali va ovoz miksi (-14 LUFS)
4. `HUMANS=DIR python film.py --anchors`, `HUMANS=DIR ./render_film.sh` - kadrlar (`out/film`)
5. `python overlay.py --dir film --out out/final.mp4` - subtitr, belgilar, yakuniy MP4

`film.py` materiallar, archa va olovni, `film_sets.py` sahnalarni, `film_shots.py` kadrlarni saqlaydi. `build.py` va `kit.py` eski multfilm ko'rinishi (`kit.py` yordamchilari hozir ham ishlatiladi).

Odamlar: Microsoft Rocketbox Avatar Library, (c) Microsoft, MIT litsenziyasi, https://github.com/microsoft/Microsoft-Rocketbox
