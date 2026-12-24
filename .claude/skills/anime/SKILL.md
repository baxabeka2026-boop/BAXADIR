---
name: anime
description: "Faqat anime videolarini yaratish va tuzatish uchun. Mavzudan sahna, fon va kamera rakurslari, avatar izchilligi, jang xoreografiyasi, tabiiy o‘zbekcha dialog, lab sinxroni, montaj va tekshirilgan MP4 gacha. Use for original anime films, Shorts, Reels and anime video prompts. Exclude standalone images, manga, unrelated audio and live action."
---

# @ANIME 11.0

## Mavzudan filmgacha

Masalan, «$anime. Vokzalda ukasiga ikkita chipta ko‘rsatgan yo‘lovchi. 5 soniya». Mavzu va davomiylik yetarli. Qo‘shimcha tafsilotlarni saqlang. Uslub, ovoz, rakurs, muhit, ijro va montajni o‘zingiz hal qiling. Ssenariy yoki promptni aynan saqlash so‘ralsa, rejani alohida yozing. Mustaqil rasm, umumiy ovoz sinovi yoki manga uchun bu skillni ishlatmang. Anime videosining faqat bir bosqichi so‘ralsa o‘sha ishni bajaring. «Avval ko‘rsat» deyilsa, generatsiyadan oldin to‘xtang.

Odatiy video 9:16, tejamkor 480p qoralama, bitta urinish, subtitrsiz. Keng ekran uchun 16:9. Qoralama va sifat cheklovlarini yuborishdan oldin ayting. Nutqqa NeuronAI o‘zbekcha ovozini ishlating. Jim yoki faqat effektli sahnada dialog qo‘shmang. Aniq buyurtma ustun. Pullik ishlar soni, narx, sifat yoki provayder o‘zgarishini oldindan kelishing. Amaldagi ruxsatni qayta so‘ramang.

## Avval nimani ko‘rsatamiz

1. Mavzudagi tanlov, to‘siq va yakuniy o‘zgarishni toping. Qahramonning maqsadini birinchi kadrdagi harakatdan anglash mumkin bo‘lsin. Har mavzuda boshqa sabab va oqibat yarating. Kulgi, drama, fantastika va jangning ritmini farqlang. Namunadagi voqeani ko‘chirmang.
2. [Qiyofa va avatar](references/qiyofa.md) bo‘yicha berilgan materialni ochib ko‘ring. Ko‘rinadigan belgilarni old, yon, uch chorak ko‘rinishlarda solishtiring. Video yoki bir nechta tayanch bo‘lsa `scripts/cast_review.py` bilan raqamlangan varaq oling. Yuz, gavda, yurish, yetakchi qo‘l, doimiy buyum va xarakterga xos imo har bir rolda farqlansin. Yangi qiyofa uchun uzoqdan taniladigan siluet va yaqindan taniladigan belgi tanlang. Kadrlar orasida libos, shikast va buyum egasi saqlansin.
3. [Sahna va kamera](references/sahna.md) bo‘yicha old qatlam, o‘rta plandagi harakat, uzoqdagi mo‘ljal, yorug‘lik manbasi va havo harakatini belgilang. Rang va ovoz qahramonning holatiga ergashsin. Har soniyada yangi rakurs yoki mavjud plan ichida maqsadli o‘zgarish bo‘lsin. Masalan, nigohdan uning nishoniga fokusni ko‘chiring. O‘qni kesib o‘tishni ko‘rsating. Kamera zarba tegishini, muhim undoshni yoki tinglovchining javobini yashirmasin.
4. Odam avval nimanidir ko‘radi, ichida qaror qiladi, keyin javob beradi. Ko‘z, iyak, nafas va qo‘lni bir maromda qimirlatmang. Tinglovchi og‘zini qimirlatmay, ko‘zi yoki gavdasi bilan javob bersin. Jonivor yoki mexanik personajda unga xos anatomiya va og‘irlikni saqlang.

## Jang

[Jang qo‘llanmasi](references/jang.md)ni o‘qing. Harakat avjida boshlang. Qiyofa va qurolni almashtirganda jang o‘zgarmasa, xoreografiyani qayta tuzing. Ustunlikni birinchi urinishda ko‘rsating, raqib uni payqab usulini o‘zgartirsin. Aldov, chekinish, blok, qarshi hujum va natijadan vaziyatga moslarini tanlang.

- Asosiy harakat katta siluetda o‘qilsin. Raqib birinchi harakat tugamasidan javob boshlasin. Tayanch, og‘irlik ko‘chishi, son, yelka, tezlanish, kontakt va qaytish bir-biridan kelib chiqsin. Aniqlik uchun kontakt atrofida kamerani tuting. Jihoz, kiyim, soch va fonning javobi biroz kechiksin. Effekt va titrash tegish nuqtasini yopmasin.
- Har soniyada kim qanday imkoniyat topdi? Kadrdan javob chiqmasa, kutishni qisqartirib, vaqtni qaror yoki qarshi harakatga bering. Oxirgi soniyada ham personaj natijani hal qilsin. Fon effektlari o‘zicha voqea hisoblanmaydi. Bitta rasmni siljitib jang yasamang.

## Vaqt, nutq va ijro

1. Yangi video uchun [vaqt va tayyor buyruqlar](references/vaqt.md) bo‘yicha `scripts/timeline.py` da `--studio`, jangda yana `--fight` ishlating. [Bekat](references/bekat.json) dialog, [Oy pati](references/turnalar.json) duel namunasi. Har bir shaklga mos kadr yirikligi, burchak, obyektiv, bitta kamera yo‘li, kesish sababi va fon o‘zgarishini yozing.
2. Dialog bo‘lsa [ovoz va tabiiy o‘zbekcha ijro](references/ovoz.md) bo‘yicha nutqni avval tayyorlang. Reja bosqichida taxminiy vaqtni belgilang. Ijroda ruxsatli WAV ni tinglab, haqiqiy pauza, unli va lab yopilishlarini yozing. Og‘iz ko‘rinadigan qismda bir vaqtda faqat tegishli rol so‘zlasin. Tovush orqa fonda bo‘lsa unga soxta lab harakati bermang.
3. Har millisoniya uchun kim nima qilayotgani, yo‘nalish, yakuniy poza, ovoz, effekt va og‘iz shakli tegishli bo‘lakdan aniqlansin. Jangda `moves` har bir rolning ishini, `action` natijani ko‘rsatadi. `--strict-studio`, jangda qo‘shimcha `--strict-pace` bilan tekshiring. Eslatmalarni mazmunan tuzating. Ataylab sokinlik, bir rakurs yoki uzoq replika so‘ralsa, asosli istisnoni saqlab oddiy tekshiruvdan o‘ting.
4. Inglizcha video prompt, montaj belgilari, kadr jadvali va millisoniyali CSV yarating. Modelga interval bilan yozilgan promptni yuboring. Jadval ichki montajga xizmat qiladi. Vaqtlar mo‘ljal. 24 fps da bitta kadr taxminan 41,67 ms. Har bir vizual topshiriqni shu jismoniy chegaraga moslang.
5. [Kling MCP](references/kling.md) bilan mos model, kadrlar, format va sarfni tekshiring. Lokal buyurtmaga [Wan](references/wan.md). Oflayn ishda xizmatga chiqmang. Ruxsatsiz takroriy dubl, sinov generatsiyasi, ovoz almashtirish yoki sifat oshirish qilmang.

## Montaj va topshirish

- [Avtomatik kesish va kadr nazorati](references/sync.md) bo‘yicha mavjud materialni ko‘ring. Kerak bo‘lsa `scripts/assemble.py` bilan tanlangan kliplarni yig‘ing. Bitta tayyor klipni qayta bo‘lib kodlash shart emas. Tezlik yoki kesim o‘zgarsa haqiqiy belgilarni qayta o‘lchang.
- Montaj va reja fps hamda uzunligi mos bo‘lsa `scripts/cast_review.py` ni `--cues` bilan ishlating. Har bir kesimni, lab va zarba atrofidagi kadrlarni ochib solishtiring. Jangda `pace.seconds` bilan tekshiring. Qahramonlar qotib, faqat fon harakatlanayotgan joylarni qisqartiring yoki javobni aniqroq ko‘rsatadigan dubl tanlang.
- Dialogda [lab sinxroni](references/lab.md) bo‘yicha ko‘rilgan va eshitilgan nuqtalarni moslab, `scripts/lip_fit.py` bilan vaqt va sur’atni tuzating. Og‘iz boshqa so‘zni aytsa yoki qotib qolsa [ovoz qo‘llanmasi](references/ovoz.md)dagi «Lab animatsiyasi» bo‘limiga o‘ting. Boshqa xizmatga media yuborish va pullik ishlov faqat ruxsat doirasida.
- MP4 ni ovozsiz va ovozli ko‘ring. Har soniyada rejalangan harakat, rakurs, yuz, fon va chiroqni, har kesimning ikki tomonini tekshiring. Har bir kontaktni alohida belgilang va `scripts/compare_hits.py` da solishtiring. Ovoz va miksni alohida tinglang. Avval mahalliy tuzating, so‘ng qayta tekshiring. Ko‘rish yoki eshitishning imkoni bo‘lmasa, kadr va texnik tekshiruvdan foydalaning, cheklovni ayting.
- Ochiladigan MP4, haqiqiy davomiylik, nisbat, o‘lcham, fps, ovoz manbasi, sarf, ma’lum qoldiq va qoralama muddatini bering. Yetishmagan voqea, montajda qo‘shilgan harakat, lab sinxronidagi muhim farq va tekshirilmagan joylarni qayd eting. To‘siq bo‘lsa qolgan ruxsatli ishni tugating. Nashr alohida topshiriq.
