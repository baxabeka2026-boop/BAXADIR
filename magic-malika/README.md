# Magic Malika — kids shorts (9:16)

Bitta rasmdan bolalar uchun ta'limiy shorts: rasm 9:16 ga to'liq joylanadi (yonlari xira fon), brend logotiplari
xiralashtiriladi, rasmdagi gap pufakchasiga matn yoziladi, sehrli tayoqcha, yulduzchalar, paydo bo'ladigan
narsalar, katta raqamlar, kod bilan yasalgan musiqa va effektlar.

- `index.html` — kadr chizuvchi (`draw(t)`), vaqt jadvali va matnlar shu faylda (LINES, T_APPLE, APPLES, LOGOS).
- `render.cjs` — Playwright bilan kadrlarni chizadi: `node render.cjs <papka> <kadrlar_papkasi> all`.
- `audio.py` — musiqa va effektlar: `python3 audio.py audio_raw.wav`.
- Yig'ish: ffmpeg (30 fps kadrlar + audio, loudnorm -14 LUFS).

Rasm (`malika.png`) repoga qo'shilmaydi (shaxsiy). Epizod 01: Magic Numbers (1-5 olma).
