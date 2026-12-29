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

Foydalanuvchi (2026-12-28): **video teglari har doim ~480 belgi** atrofida bo'lsin (470-485, vergul va bo'sh joylar bilan; YouTube chegarasi 500,
bo'sh joyli teg uchun u qo'shtirnoqni ham sanaydi: `len(",".join(teglar)) + 2*bo'sh_joyli_teglar <= 500`). Uzunligini Python bilan sanab tekshiring.

## Video yuklash vaqti - HAR DOIM

Foydalanuvchi (2026-12-19): videolarni har kuni yoki 2 kunda bir chiqaradi. **Har bir tayyor videoni topshirgandan keyin
Toshkent vaqti bilan qaysi kun, soat nechida yuklashni ayting** (`TZ=Asia/Tashkent date` bilan hozirgi vaqtni tekshiring).
Auditoriya Germaniya (Berlin = Toshkent - 4 soat; yozda - 3 soat). Jadval (Toshkent vaqti):
- Dush-Juma: 20:00 (Berlin 16:00)
- Shanba-Yakshanba va bayramlar: 18:30 (Berlin 14:30)
- Yozgi vaqtda (mart oxiri - oktabr oxiri) har biriga 1 soat ayiring: 19:00 / 17:30.
Kanal bo'yicha bir xil vaqtni saqlang; YouTube Studio "Запланировать" bilan rejalashtirish tavsiya etiladi.

## Thumbnail - HAR DOIM

Foydalanuvchi (2026-12-19): har bir thumbnail kanal uslubida (namuna: `football-short/out/channel/Lathen_Thumbnail_1280x720.jpg`):
- 1280x720, 3D sahnadan kadr; chapda katta oq qalin sarlavha (2-3 so'z, nuqta bilan) + qizil plashka ("NN TOTE · ...");
- **asosiy obyekt qizil doira (ellips) bilan belgilanadi + qizil strelka** sarlavhadan unga qarab;
- pastda logo (LogoMark) + "JOY YIL" mono shriftda. Kod: `football-short/src/videos/lathen/Brand.tsx`, render: `node scripts/thumb_still.mjs <CompId> <out.jpg>`.

## Shorts uzunligi - HAR DOIM

Foydalanuvchi (2026-12-25): Shorts 50 soniya - 1 daqiqa atrofida bo'lsin, lekin 1 daqiqaga yetmasin.
"Die Sekunde Davor" Shorts: ovoz ~50-55 s (~115-124 so'z), jami 52-58 s (oxirida thumbnail yo'q). MP3 kelganda uzunligini tekshiring.

## Video oxirida thumbnail QO'YILMAYDI - HAR DOIM

Foydalanuvchi (2026-12-29): "Thumbnail shart emas oxirida qo'yma, qolgan videolarda ham, esda saqla, eslat har bir videoda."
(2026-12-23 dagi "oxiriga 2 soniya thumbnail" qoidasi bekor qilindi.)
- Hech bir video yoki Shorts oxiriga thumbnail rasm qo'shilmaydi (`add_thumb_end.sh` ishlatilmaydi, `*_finish.sh` ga rasm berilmaydi).
- **Har bir video topshirilganda bir qatorda eslating:** oxirida thumbnail yo'q, uni YouTube'da alohida yuklash kerak.
- Thumbnail prompti (9:16 va 16:9) har bir video bilan birga yozilaveradi; rasm kelishini kutib videoni to'xtatib turmang.

## Haqiqiy rasm va videolar - HAR DOIM

Foydalanuvchi (2026-12-29): "Yanada ko'paytir haqiqiy rasmlarni, videolar bo'lsa juda yaxshi, esda saqla endi hamma videolarda haqiqiy rasm va videolarni joylashni unutma."
- Har bir yangi videoda (uzun va Shorts) voqeaga oid haqiqiy rasm va videolar bo'lsin, iloji boricha ko'p: 3D sahnadan keyin darhol o'sha joyning haqiqiy surati.
- **Skript yozishdan oldin** qidiring: Wikimedia Commons (rasm + `filetype:video`), Wikipedia (de/en), Flickr CC, Internet Archive, davlat/tergov hisobotlari (public domain). Topilgan rasmlarga skriptda joy ajrating.
- Faqat erkin litsenziya (public domain, CC0, CC BY, CC BY-SA) yoki foydalanuvchi o'zi sotib olgan/yuborgan fayl. Matbuot (APA, Getty, dpa) va YouTube videolari ruxsatsiz qo'yilmaydi (strike xavfi).
- Kadrda "ECHTES FOTO" / "ECHTES VIDEO" yozuvi va muallif + litsenziya; tavsifda FOTOS bo'limi. Voqea kunidan bo'lmagan rasm sanasi bilan ko'rsatiladi, voqea kuni deb aytilmaydi.
- Kod: `football-short/src/videos/kaprun/Photo.tsx`.

## Fon musiqasi prompti - HAR DOIM

Foydalanuvchi (2026-12-29): shu va keyingi videolarga fon uchun musiqa prompti yozilsin, **qayg'uli** bo'lsin.
Har bir yangi video matni bilan birga inglizcha musiqa promptini ham bering (instrumental, vokalsiz, barabansiz, hikoyachi ovoziga joy qoldiradigan). Asosi: `MUSIQA_PROMPTLAR.md`.
