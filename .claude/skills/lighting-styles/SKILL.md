---
name: lighting-styles
description: Library of 34 cinematic lighting styles (High key, Low key, Rembrandt, Butterfly, Split, Loop, Broad, Short, Chiaroscuro, Silhouette, Rim, Hard, Soft, Bounce, Top, Underlight, Golden hour, Blue hour, Day for night, Moonlight, Window, Practical, Firelight, Venetian blinds, Dappled, Volumetric, Flat, Neon, Teal and orange, Monochrome red, Screen glow, Passing, Strobe, Theatrical) - what each looks like, when to use it, a ready image-generation prompt and a video relight prompt (FLUX 3 Video Edit / Higgsfield). Use when the user asks for a lighting style, mood, "yorug'lik", "yoritish", "relight", "rasm prompti", "video prompti", wants an image or video prompt for Higgsfield, Midjourney, Seedream, GPT Image, Veo or Kling, wants to change the lighting of an existing video, or when choosing the light for a scene in a 3D/animated video (history-reels-3d, deni-2d-3d).
---

# 34 ta yorug'lik stili

Manba: "34 ta yorugʻlik stili - har bir AI rejissyor bilishi kerak boʻlgan yorugʻlik turlari" (Mustafo Momedov).
To'liq ro'yxat, tavsiflar va promptlar: [styles.md](styles.md). Foydalanuvchi bilan o'zbekcha gaplashing,
promptlarni inglizcha bering (generatorlar inglizchani yaxshi tushunadi).

## Qanday ishlatiladi (qo'llanmadan)

1. **Rasm prompti** - Higgsfield (Seedream, GPT Image), Midjourney yoki boshqa rasm generatoriga nusxalab
   qo'yiladi. Sahnani (kim, qayerda, nima qilyapti) foydalanuvchinikiga almashtiring, **yorug'lik qismini
   o'zgartirmang**.
2. **Video relight prompti** - tayyor videodagi yorug'likni o'zgartirish uchun: Higgsfield'dagi FLUX 3 Video
   Edit'ga video yuklanadi va prompt qo'yiladi. Yuz, lab harakati va xona o'z joyida qoladi. Har bir relight
   prompti shu qator bilan tugaydi - uni hech qachon olib tashlamang:
   `Keep the person, face, identity, expression, lip movement, clothing, pose, framing and room exactly the same. Change only the lighting.`
3. **Kichik bo'laklar** - relight uchun videoni har bir stilga ~1 soniyalik bo'laklarga bo'ling: tezroq va
   arzonroq. Bitta kadrda bir nechta stilni ketma-ket ko'rsatish (masalan Split light -> Golden hour ->
   Venetian blinds) - kuchli effekt.

## Tanlash bo'yicha qisqa yo'l-yo'riq

| Kayfiyat / vazifa | Stillar |
|---|---|
| Quvnoq, reklama, toza | 01 High key, 13 Soft light, 14 Bounce light, 27 Flat light |
| Drama, sir, noir | 02 Low key, 09 Chiaroscuro, 24 Venetian blinds, 05 Split light |
| Portret, intervyu | 03 Rembrandt, 04 Butterfly, 06 Loop light, 07 Broad, 08 Short light |
| Qahramon ajralib tursin | 11 Rim light, 10 Silhouette, 34 Theatrical light |
| Qo'rquv, g'alati | 16 Underlight, 15 Top light, 30 Monochrome red |
| Tashqi, nostalgiya | 17 Golden hour, 18 Blue hour, 25 Dappled light, 26 Volumetric light |
| Tun | 19 Day for night, 20 Moonlight, 23 Firelight, 22 Practical light |
| Zamonaviy, kiber, klub | 28 Neon light, 29 Teal and orange, 31 Screen glow, 33 Strobe light |
| Harakat, o'tish effekti | 32 Passing light, 33 Strobe light, 12 Hard light |

Aniq tavsif va "Qachon" izohi har bir stil ostida [styles.md](styles.md) da.

## Ish tartibi

- **Prompt so'ralsa:** mos stilni tanlang (yoki foydalanuvchi aytganini), styles.md dan promptni oling, faqat
  sahna qismini foydalanuvchining g'oyasiga almashtiring, yorug'lik iboralarini o'zgarishsiz qoldiring. Ikkala
  promptni (rasm va relight) kod blokida bering, nusxalash oson bo'lsin.
- **Video relight so'ralsa:** videoni ffmpeg bilan ~1 s bo'laklarga bo'lishni taklif qiling
  (`ffmpeg -i in.mp4 -c copy -f segment -segment_time 1 -reset_timestamps 1 part_%03d.mp4`, aniq kesish kerak
  bo'lsa qayta kodlang), har bo'lakka stil tayinlang, keyin bo'laklarni qayta birlashtiring.
- **3D/animatsion videoda (history-reels-3d, deni-2d-3d):** har sahnaga bitta stilni tanlang va uni dvigatel
  sozlamalariga o'giring: `lights.ts` presetlari (day / golden / night) + quyosh burchagi (`sunAz`, `sunEl`),
  rim (kontr) yorug'lik, tuman, ranglar. Masalan: 17 Golden hour = `golden`, past `sunEl` (6-10°); 20 Moonlight /
  19 Day for night = `night`; 11 Rim light = quyosh kamera qarshisida (`sunAz` ~0-20°); 26 Volumetric = tuman
  kuchli + yorug'lik nuri; 23 Firelight = `night` + iliq nuqtali yorug'lik. Stilni SHOTS.md jadvaliga yozing.

## Bilib qo'ying

- Promptlar namuna sahnalar bilan berilgan; sahna o'zgaradi, yorug'lik tavsifi o'zgarmaydi.
- Real odam videosini relight qilishda faqat foydalanuvchining o'z videosi yoki ruxsati bor video ishlatiladi.
