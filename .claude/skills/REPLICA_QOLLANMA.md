# Replica: o'zbekcha qo'llanma

Manba: @azizbek.tech qo'llanmasi (muallif README'si asosida, 2026-yil 30-noyabr holati).
To'plam: https://github.com/Jakeschincariol/replica-skill · 11 ta skill · muallif Jake Schincariol · MIT litsenziyasi.

Replica har qanday ilovani o'rganadi, uni qaytadan quradi, xatolarini topadi va foydalanuvchilar nimadan norozi
ekanini tuzatadi.

## 1. Nima kerak

- Claude Code va pullik Claude tarifi (Pro yoki Max).
- Python 3.8+ (tekshiruv asboblari uchun, qo'shimcha kutubxona shart emas).
- Vaqt: booking'ga o'xshash ilova haftalab ish talab qiladi.

## 2. O'rnatish holati

- 11 ta skill `.claude/skills/replica-*` papkalariga o'rnatilgan (litsenziya: `replica-LICENSE.txt`).
- O'rnatishdan oldin barcha fayllar tekshirilgan: Python skriptlari faqat berilgan fayllarni o'qiydi va yozadi,
  internetga chiqmaydi, buyruq ishga tushirmaydi, hook yo'q.
- Tashqi harakat qiladigan ikkita skill, faqat siz chaqirsangiz ishlaydi:
  - `replica-test` Playwright o'rnatishni taklif qiladi;
  - `replica-deploy` hostingga va domenga chiqaradi.
- Plugin sifatida o'rnatish ham mumkin:
  `/plugin marketplace add Jakeschincariol/replica-skill` va `/plugin install replica-skill@replica-skill`.

## 3. 11 ta skill, tartibi bilan

| Buyruq | Nima qiladi |
|---|---|
| `/replica-recon` | Ilovani o'rganadi: ekranlar, foydalanuvchi yo'li, qismlar, ma'lumotlar tuzilishi |
| `/replica-architect` | Texnologiya, database va API rejasini tuzadi |
| `/replica-design` | Dizayn tizimini yig'adi: rang, shrift, oraliqlar, o'z assetlaringiz bilan |
| `/replica-build` | Ilovani ekranma-ekran qaytadan yig'adi |
| `/replica-backend` | Login, database, to'lov va integratsiyalar |
| `/replica-test` | Har bir yo'lni bosib chiqib, xato qidiradi |
| `/replica-diff` | O'zingiznikini original bilan solishtiradi, nima yetishmayotganini ko'rsatadi |
| `/replica-entrepreneur` | Haqiqiy sharhlarni o'qib, odamlar nimadan norozi ekanini topadi va tuzatish rejasini beradi |
| `/replica-brand` | Yangi nom va brend beradi |
| `/replica-launch` | Landing page, narx va App Store tavsifi |
| `/replica-deploy` | O'z domeningizga chiqaradi |

Har bir skill oldingisi yozgan fayllarni o'qiydi. Ular loyihangizdagi `replica/` papkasida turadi.

## 4. Promptlar, qadamma-qadam

`<...>` joylarni o'zingiznikiga almashtiring. Bu promptlar README asosida yozilgan, hali sinalmagan.

**1-qadam. O'rganish**
```
/replica-recon Reverse-engineer <app URL>. Cover only this core flow: <the one flow>. Use public pages and my own account only.
```

**2-qadam. Reja va dizayn**
```
/replica-architect Plan the stack, database and API from replica/recon.md. Keep it as simple as possible for one developer.
```
```
/replica-design Build design tokens from the screenshots in replica/screens/, using my own icons, font and colours.
```

**3-qadam. Yig'ish**
```
/replica-build Build the core flow end to end first, then run it and show me.
```
```
/replica-backend Add sign up and the database for that flow. Ask me before adding any paid service.
```

**4-qadam. Test**
```
/replica-test Test every flow in the recon map and fix the serious bugs.
```
```
/replica-diff Compare my version with the original and list what is missing.
```

**5-qadam. Odamlar nimadan norozi**
```
/replica-entrepreneur Read public reviews of <app name>, rank what users dislike, link every quote, and propose three fixes for my version.
```

**6-qadam. O'z brendingiz**
```
/replica-brand Give my version its own name, colours and texts, then check nothing of the original is left.
```

**7-qadam. Chiqarish**
```
/replica-launch Write the landing page for my version.
```
```
/replica-deploy Run the checks and show me the deploy steps. Do not publish until I say go.
```

## 5. Bilib qo'ying

- Funksiya va foydalanuvchi yo'lini qaytadan yozadi. Originalning kodi, logosi, matni va kontentini ko'chirmaydi.
- Faqat ochiq sahifalar va o'zingizning akkauntingizdan o'qiydi.
- "Mukammal klon" kafolati yo'q, natija ilova qanchalik murakkabligiga bog'liq.
  `/replica-recon` ishni boshlashdan oldin hajmini halol baholaydi, `/replica-diff` esa aniq raqam beradi.
- `/replica-entrepreneur` hech narsa to'qimaydi: har bir iqtibosning havolasi bor va namuna hajmi ko'rsatiladi.
- Sotishdan oldin `/replica-brand` bergan trademark tekshiruvlarini bajaring va xizmat shartlarini o'qing.
  Pul masalasi bo'lsa, yurist bilan gaplashing. Bu yuridik maslahat emas.
