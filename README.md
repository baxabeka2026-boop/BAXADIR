# "What Would YOU Do?" — omon qolish (survival) seriyasi

Har bir video ~3 daqiqa. Tili: oddiy, kundalik amerikacha ingliz tili (kitobiy emas), 4 yoshli bola ham tushunadigan darajada.

> **Qoida:** hamma o'lchovlar faqat amerikancha (inches, feet, miles, pounds, °F). Batafsil: [CLAUDE.md](CLAUDE.md)

| # | Video | Fayl |
|---|-------|------|
| 1 | What If You Became TINY? | [videos/01-tiny.md](videos/01-tiny.md) |
| 2 | What If You Got Lost in SPACE? | [videos/02-space.md](videos/02-space.md) |
| 3 | What If You Were ALONE on an Island? | [videos/03-island.md](videos/03-island.md) |
| 4 | What If ZOMBIES Took Over Earth? (qo'rqinchli) | [videos/04-zombies.md](videos/04-zombies.md) |
| 5 | What If UFOs Landed Tonight? (sirli) | [videos/05-ufo.md](videos/05-ufo.md) |
| ★ | Kanal brendingi (nom, avatar, banner, opisaniya) | [channel.md](channel.md) |
| ES | Ispan kanali uchun "¿Qué pasaría si…?" g'oyalari | [spanish-channel/ideas.md](spanish-channel/ideas.md) |
| + | Keyingi videolar uchun 20 ta g'oya | [videos/ideas.md](videos/ideas.md) |

## Har bir faylda nima bor
1. **Sarlavha (3 variant) + thumbnail g'oyasi + teglar**
2. **Ssenariy** — sahna bo'yicha, vaqt kodi bilan.
3. **ElevenLabs uchun tayyor matn** — `[whispers]`, `[excited]`, `[laughs]` kabi audio-teglar bilan (Eleven v3 modeli shu teglarni tushunadi). To'g'ridan-to'g'ri nusxa olib qo'ying.
4. **Har sahna uchun rasm**: Nano Banana prompti (inglizcha) + internetdan qidirish uchun so'zlar.
5. **Ovoz effektlari (SFX)** — qaysi soniyada qaysi zvuk, ElevenLabs Sound Effects uchun prompt bilan.
6. **Musiqa** kayfiyati.

## Ishlash tartibi (workflow)
1. **Ovoz** — ElevenLabs → Text to Speech → model **Eleven v3**. Ovoz: iliq, quvnoq amerikacha (masalan "storyteller / friendly young male yoki female"). Sozlamalar: Stability ≈ 40–50%, Similarity ≈ 75%, Style ≈ 30%. Har sahnani alohida generatsiya qilsangiz, tahrirlash oson.
2. **Rasmlar** — Nano Banana promptlarini ishlating. Barcha sahnalarda **bir xil qahramon** bo'lishi uchun 1-sahna rasmini keyingi promptlarga "reference" sifatida yuklang va promptdagi qahramon ta'rifini o'zgartirmang.
3. **Jonlantirish** — rasmlarni CapCut/Premiere'da sekin zoom (Ken Burns), yoki Kling/Veo/Runway bilan 5–8 soniyalik harakatli kliplarga aylantiring.
4. **SFX** — ElevenLabs → Sound Effects (promptlar tayyor), yoki bepul: Pixabay Sound Effects, YouTube Audio Library, freesound.org.
5. **Subtitr** — katta, sariq/oq, har birida 2–4 so'z. Bolalar va ovozsiz ko'ruvchilar uchun muhim.

## Internetdan rasm — mualliflik huquqi
YouTube'da monetizatsiya uchun faqat bepul litsenziyali rasm oling: **Pexels, Pixabay, Unsplash, NASA (public domain), Wikimedia Commons**. Google Images'dan tasodifiy rasm olsangiz, Content ID/strike xavfi bor. Har faylda tayyor qidiruv so'zlari bor.

## 1 000 000 ko'rish uchun maslahatlar (halol gap: kafolat yo'q, lekin imkoniyatni oshiradi)
- **Birinchi 5 soniya** — hamma narsani hal qiladi. Har ssenariy savol + kutilmagan rasm bilan boshlanadi. Intro, logo, "hello guys" qo'ymang.
- **Thumbnail**: bitta katta yuz (qo'rqqan/hayron), 2–3 so'z, yorqin rang. Har faylda g'oya bor.
- **Har 15–20 soniyada yangi narsa** (yangi fakt, zvuk, rasm) — ko'ruvchi ketib qolmasin.
- **Shorts**: har 3 daqiqalik videodan 2–3 ta 30–50 soniyalik Shorts kesing (fayllarda belgilangan) va oxirida "full video" ga havola bering.
- **Seriya**: bir xil sarlavha formati ("What If You…"), bir xil qahramon, bir xil thumbnail uslubi — YouTube keyingi videoni tavsiya qiladi.
- **Oxirida savol**: "What would YOU do? Tell me in the comments!" — izohlar algoritmni ko'taradi.
- **"Made for Kids" sozlamasi**: agar kanalni "Made for kids" qilsangiz, izohlar o'chadi va reklama daromadi kamayadi. Bu videolar oddiy tilda, lekin hamma yoshdagilar uchun — shuning uchun odatda **"No, it's not made for kids"** tanlanadi. Lekin YouTube qoidasi bo'yicha agar asosiy auditoriya aniq bolalar bo'lsa, "Made for kids" belgilash shart — buni o'zingiz hal qiling.
- Zombi videosi qo'rqinchli, lekin qonsiz/vahshiyliksiz — shunda YouTube cheklamaydi va oilalar ham ko'radi.
