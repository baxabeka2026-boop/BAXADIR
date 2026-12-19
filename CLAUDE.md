# Loyiha qoidalari (Claude uchun doimiy eslatma)

## Video uslubi - HAR DOIM

Foydalanuvchi (2026-12-02): "Videolarni hammasini ushbu usulda yarat."
Boshqa uslub aniq so'ralmasa, har bir video **`history-reels-3d`** skilli bo'yicha qilinadi:
- 55-70 s, 9:16, inglizcha bitta hikoyachi, haqiqiy va kutilmagan hikoya;
- stilize 3D dunyoda yassi 2D "loviya bosh" multfilm qahramonlar (deni-2d-3d dvigateli);
- 1-3 so'zli oq qalin subtitrlar ovozga sinxron, kadrning ~69 % balandligida (`src/shared/WordCaptions.tsx`);
- "You see," tushuntirish + X-ray/gologramma insert, kulgili payoff, qisqa end card;
- -14 LUFS. Boshqa kanalning brendi/watermark'i/chaqiruvi ko'chirilmaydi.

Skill: `.claude/skills/history-reels-3d/SKILL.md`. Kod: `football-short/` (deni-2d-3d loyiha, renderer skriptlari).

## Til

Foydalanuvchi bilan o'zbekcha gaplashing. Video ichidagi matn va ovoz - inglizcha (boshqacha so'ralmasa).

## Teglar / kalit so'zlar - HAR DOIM

Foydalanuvchi (2026-12-19): teglar (YouTube tags, kanal keywords) har doim o'rtasiga vergul (,) qo'yib yoziladi:
`Teg bir, Teg ikki, Teg uch` - qo'shtirnoq va bo'sh joy bilan ajratish emas. Kanal keywords ~500 belgi.
