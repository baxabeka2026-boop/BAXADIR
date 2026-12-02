---
name: history-reels-3d
description: The user's DEFAULT style for every video they ask for. A 55-70 s vertical (9:16) narrated story reel - a true, surprising story (history, war, invention, sport, "the man who...") told by one English narrator, played by flat 2D bean-head cartoon characters inside a stylized, warmly lit 3D world, with 1-3 word white captions synced to the voice, a "You see," explainer beat with an X-ray/hologram insert, a comic payoff and a short end card. Built on the deni-2d-3d engine (three.js in Remotion) with the shared WordCaptions component. Use whenever the user asks for a video, reel, short, "shu uslubda", "video yarat", "yana bitta video", a story or history video, or gives a topic - unless they explicitly ask for another style.
---

# History Reels 3D (foydalanuvchining asosiy video uslubi)

Foydalanuvchi 2026-12-02 da namuna yubordi va **"videolarni hammasini ushbu usulda yarat"** dedi. Shuning uchun
boshqa uslub aniq so'ralmasa, HAR BIR video shu uslubda qilinadi. Namuna: 68 s, 480x852 (9:16), 25 fps, -14 LUFS,
mavzu "Czech hedgehog" (tankka qarshi to'siq) haqidagi ikkinchi jahon urushi hikoyasi.

Uslubni ko'chiramiz, boshqa kanalning brendini emas: ularning nomi, watermark'i, "Comment ZERO" kabi chaqiruvi,
personajlari va aynan o'sha hikoyasi ishlatilmaydi. Har bir video o'z mavzusi, o'z qahramonlari, o'z yakuni bilan.

## 1. Ko'rinish (namunadan o'lchangan)

- **Dunyo:** stilize 3D, low-poly lekin silliq, iliq oltin-kuzgi yorug'lik, uzun yumshoq soyalar, chuqurlik uchun
  fon xiralashgan (DOF), yashil o'tlar, sariq-to'q sariq daraxtlar, qishloq yo'li, chegaralar, binolar. Ranglar
  to'yingan, lekin tabiiy. Har bir sahna bitta joy, kamera doim harakatda.
- **Qahramonlar:** yassi 2D "loviya bosh" multfilm odamchalar (oq yuz, nuqta ko'zlar, ingichka tayoqcha qo'l-oyoq,
  qalin to'q kontur), davrga mos kiyim va bosh kiyim, bayroq yoki nishon - billboard karta sifatida 3D dunyoda
  (deni-2d-3d `toon.ts` + `cast.ts`). Yuz ifodalari hazilni tashiydi: kulish, hayrat, qo'rquv, g'azab (qizil yuz).
- **Texnika va narsalar** (tank, mashina, samolyot, asbob) - haqiqiy 3D model, kulgili masshtabda.
- **Kamera:** har 1.5-3 s yangi kadr. Pastdan katta obyektga qarab, makro yaqin plan (detal, mexanizm), tez
  "whip" o'tishlar va motion blur, sekin push-in, orbit, odamga punch-in. Statik kadr yo'q.
- **Tushuntirish inserti ("You see,"):** sahna to'xtaydi, obyekt X-ray/gologramma ko'rinishga o'tadi (shaffof
  moviy-feruza material, sariq yoki oq strelkalar, kuch yo'nalishi), 3-6 s. Mexanizm qanday ishlashini ko'rsatadi.
- **Kutilmagan kesma:** bitta qisqa kadr boshqa joyda (masalan, tunda uyda oyoq ostiga o'yinchoq qadalib qolishi) -
  tomoshabin hayotidan misol.

## 2. Subtitr (har doim)

- 1-3 so'z bitta kartada, ovoz bilan kadrma-kadr sinxron, tinish belgisi bilan uzilgan.
- Oq, juda qalin (Montserrat ExtraBold yoki Inter Display Black), yumshoq qora soya, fon/plashka yo'q.
- Markaz bo'yicha, kadr balandligining ~69 % ida (1080x1920 da ~1325 px), o'lcham ~74 px.
- Kod: `football-short/src/shared/WordCaptions.tsx` (`<WordCaptions words={words} />`), `words.json` dan.
- Yakuniy kartada va X-ray insertida subtitr qolaveradi; faqat end card'da (`hide`) yashiriladi.

## 3. Ssenariy formulasi (namunadagi tuzilish)

Inglizcha, bitta hikoyachi, hozirgi zamon ("He sets... He refuses..."), qisqa gaplar, 150-170 so'z / 60 s.

1. **Hook, 0-3 s:** darhol harakat o'rtasidan, g'alati fakt bilan. ("He set a steel star in the ground and
   refused to let a single tank pass.")
2. **Kontekst, 3-12 s:** kim, qayerda, qachon - bitta-ikki gap; muammo.
3. **"You see," pivot, ~6-12 s:** narsa qanday ishlashini oddiy tilda + X-ray insert.
4. **Raqib/shubha, 12-25 s:** kimdir ustidan kuladi ("A Nazi officer nearly falls off his tank laughing: is
   that a tank trap or a hedgehog?"). Qahramon javob bermaydi, shunchaki ishini davom ettiradi.
5. **Sinov, 25-50 s:** to'qnashuv kadrma-kadr, bosqichma-bosqich eskalatsiya (birinchi urinish, ikkinchisi,
   kulgili muvaffaqiyatsizlik), kutilmagan kesma ("Ever stepped on a toy jack in the dark?").
6. **Payoff, 50-62 s:** natija ko'rinadi, kuchlilar kulgili ahvolda.
7. **Punchline, 62-66 s:** bitta qisqa hazil gap yoki qahramonning bitta so'zi ("Sorry." / "Get this thing off my
   hedgehog.").
8. **End card, 2-3 s:** o'z kanal nomingiz va bitta chaqiruv (obuna / izoh), qahramon fonda.

Faktlar haqiqiy bo'lsin: ssenariy tepasida manbalar ro'yxati; inssenirovka qilingan qism hikoya ichida ochiq
ko'rinsin (deni-2d-3d `references/script-formula.md` qoidalari).

## 4. Ovoz va musiqa

- Diktor: chuqur, ishonchli, biroz kinoyali inglizcha erkak ovozi; foydalanuvchining o'z ovozi yoki uning
  tanlagan TTS'i (kalit bo'lsa). Ovoz yo'q bo'lsa, ssenariyni yozib, qayerda pauza qilishni belgilab berasiz.
- Musiqa: past, ritmik, kinematografik (pizzicato / yengil perkussiya), ovoz ostida -18...-22 dB; payoff'da
  ko'tariladi. Effektlar: whoosh har kesmada, metall zarba, dvigatel, kulgi, otishma - faqat ko'rinadigan voqeaga.
- Yakun: -14 LUFS, pik -1 dBTP.

## 5. Ishlab chiqarish tartibi

1. Mavzu yo'q bo'lsa: 5 ta haqiqiy, kam ma'lum hikoya taklif qiling, bittasini tanlating.
2. `SCRIPT.md` (manbalar + matn, formula bo'yicha), so'zlarni sanang.
3. Ovoz -> `voice/voice.wav` -> `words.json` (Whisper yoki `scripts/words_timing.py`). Ovoz bo'lmasa, vaqtni
   so'z soniga qarab taxminlang va keyin real ovozga moslang.
4. `SHOTS.md`: har kadr 1.5-3 s, kamera turi, insertlar.
5. deni-2d-3d loyihasi (`football-short/` - stadion, kast, kamera, renderer tayyor; yangi mavzu uchun
   `src/videos/<nom>/` nusxasi): dunyo, qahramonlar, kamera, `WordCaptions`.
6. Stillar -> tekshirish -> render. Dasturiy WebGL bo'lsa, `scripts/render_all_frames.sh` (kadrma-kadr,
   ishonchli), keyin ffmpeg bilan 1080x1920 + ovoz + loudnorm.
7. QA: kontakt varaq, qora/qotgan kadr tekshiruvi, -14 LUFS; foydalanuvchiga quloqchinda tinglashni ayting.

## 6. Qilmaslik

- Boshqa kanalning nomi, watermark'i, end card'i, "Comment ZERO" chaqiruvi, aynan o'sha hikoyasini ko'chirish.
- Uydirma fakt, uydirma iqtibos.
- Haqiqiy shaxsni masxara qiladigan yoki nafratni targ'ib qiladigan talqin (tarixiy yovuz kuchlar hikoyada raqib
  bo'lishi mumkin, lekin ramzlari - masalan svastika - ko'rsatilmaydi, faqat umumiy kulrang forma/texnika).
