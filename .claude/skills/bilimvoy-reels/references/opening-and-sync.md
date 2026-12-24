# Birinchi uch soniya va sinxronlik

Ilk uch soniyani alohida montaj qilib, shu parchaning ovozli va ovozsiz variantini telefon o‘lchamida tekshir. Kirishning vazifasi tomoshabinga nima yuz berganini va keyingi kadrda nimani bilishini anglatish.

| Vaqt | Ko‘rinadigan ish | Ovozdagi ish |
| --- | --- | --- |
| `00:00–00:00.50` | Birinchi kadrda asosiy obyekt va xavf, xato yoki kutilmagan harakat ko‘rinadi. Diqqatga sabab bo‘lgan detal yaqin planda turadi. | Odatdagi ovozli ochilishda birinchi tushunarli so‘z shu oraliqda boshlansin. Qisqa urg‘u vaziyatni ochishi mumkin. |
| `00:00.50–00:02.00` | Harakat oqibati yoki tekshiriladigan farq ko‘rinadi. Oldingi kadrdagi obyekt va yo‘nalish tanilib tursin. | Qisqa replika kuzatuvni nomlaydi. Zarba effekti tegish kadriga bog‘lanadi, musiqa bo‘g‘inlar uchun joy beradi. |
| `00:02.00–00:03.00` | Tomoshabin savolni bir qarashda tushunadi. Keyingi kadrga olib o‘tadigan detal, ishora yoki qaror ko‘rinadi. | Savol yoki fikr tugaydi. Keyingi uzun izohga shu kadrdagi dalil sabab bo‘ladi. |

Ovozsiz ochilish ataylab tanlansa, savol yoki hodisa hamon uch soniyada tushunilsin va nutqning kirish joyi storyboardda belgilansin. Ochilishni ovoz chiqarib va real sintez bilan tekshir. Birinchi replika uch soniya ichida tabiiy tugamasa, uni qisqartir.

## Dublyajdagi haqiqiy boshlanishni top

1. Montajdan oldin dublyajning quruq yo‘lagini alohida och. Manba boshlanishi, birinchi haqiqiy bo‘g‘in va montajda eshitilishi kerak bo‘lgan vaqtni aniqlagin. `silencedetect`ni quruq trekda sinab ko‘r. Agar u bo‘g‘inni tanimasa, signalni va tinglash natijasini tekshir. Musiqa qo‘shilgan trekdagi jimlik o‘lchovi nutq qachon boshlanishini tasdiqlamaydi. [FFmpeg silencedetect](https://ffmpeg.org/ffmpeg-filters.html#silencedetect).
2. Sintezdan qolgan bosh bo‘shligini zarur bo‘lsa olib tashla. Birinchi undosh va kerakli nafas saqlansin. Ovoz montajini siljitganda sahnaga tegishli subtitr, yuz reaksiyasi, grafik va SFX vaqtlarini bitta montaj jadvalidan qayta hisobla. Keyingi pauzalarni hikoyaning ehtiyojiga qarab sozla.
3. Joylashuvni hisobdan tasdiqla. Masalan, manba replikasi `0,00 s`, bo‘g‘in manbada `0,02 s`, montajdagi kesma `1,30 s` bo‘lsa, ovoz boshlanishi taxminan `1,32 s`. Kechikish qaysi qatlamga tegishli ekani shunday bilinadi. Yakuniy AAC trekida kerakli joyni tingla yoki quruq trek bilan dalilli taqqosla.
4. Zarba va birinchi ekrandagi javob kadrini tekshir. 30 fps’da bitta kadr taxminan 33 ms. Kontaktga bog‘langan effektning mo‘ljali — aynan o‘sha kadr yoki qo‘shni kadr. Subtitr o‘z iborasi bilan chiqsin. Ma’no ochiladigan belgini o‘lchangan so‘zga qo‘ygan bo‘lsang, u joyni alohida tekshir.

## Futbol misolida tuzatish

Ko‘rilgan versiyada to‘pga tepish taxminan `0,95 s`, dublyaj boshlanishi `1,32 s`, birinchi replikadagi nutq esa taxminan `3,72 s` gacha davom etadi. Keng planda to‘p kichik, shuning uchun burilishni darhol ko‘rish qiyin.

Yangi ochilish uchun birinchi kadrda aylangan to‘pning choklari va orqadagi darvoza ustunini yaqinroq ko‘rsat. Samir `0,5 s` gacha «To‘p nega burildi?» deb boshlasin. Ustun kadrda qolsin va to‘p uning chizig‘idan yon tomonga burilgani o‘qilsin. Ikki yoki uch soniyada shu yo‘nalishni tepadagi qayta namoyish bilan tutashtir. Ovoz va kadrlar orasidagi aniq vaqtni yangi dublyaj bo‘yicha tanla.

## Renderdan oldin va keyin

- Birinchi kadr, kontakt, burilish va `2,97 s` kadrlarini taxminan `270 × 480` pikselda solishtir. Predmet, yo‘nalish va takroriy obyektni bir qarashda tanish imkonini tekshir. Matndagi savol javob uchun kerakli tasvirni to‘smasin.
- Uch soniyalik parcha oddiy tezlikda ovozsiz ham voqeani yetkazsin. Ovoz bilan ko‘rganda birinchi so‘z, harakat effekti va savolning tugashi montaj bilan mos kelsin.
- Butun videoni render qilgach ayni uch soniyani eksport qilingan fayldan yana tekshir. Yakunda ham ovoz, subtitr va grafik o‘z cue vaqtida qolganini tasdiqla. Tinglash imkoni cheklansa, qaysi vaqtlar dekodlangan audiodan o‘lchangani va qaysi tekshiruv qolganini aniq yoz.
