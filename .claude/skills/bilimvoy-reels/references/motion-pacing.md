# Kadr ichidagi ritm va kerakli yaqin plan

## Janr va montaj

Avval ovoz va sodda 3D harakat bilan butun epizodning kichik o‘lchamli montajini ko‘r. Bir replika bir nechta planni bog‘lay oladi. Gap tugashini kutmasdan nigoh, buyum yoki reaksiyaga kes. Raqamlar sinov uchun boshlang‘ich nuqtalar. Asosiy mezon tomoshabin yangi ma’noni ko‘rishga ulgurishi.

| Vaziyat | Sinab ko‘riladigan plan vaqti | Kesim sababi |
| --- | --- | --- |
| Quvnoq kirish, quvish | 0,5–1,3 s | Sabab → harakat → kutilmagan natija. Yo‘nalish va nigoh markazini saqla. |
| Dialog va hazil | 0,9–2 s | So‘zlovchidan tinglovchiga javob kelishidan sal avval o‘t. Sirni beradigan detal o‘z vaqtida ochilsin. |
| Tajriba yoki amaliy ish | 1–2,5 s | Butun buyum → kontakt → natija. O‘lchov yoki muhim qadamni anglash uchun keraklicha ushla. |
| Sog‘inch, jiddiy hikoya | 2–4 s yoki zaruratga qarab uzoqroq | Nafas, ikkilanish, qo‘lning qaytishi, bo‘sh joyni anglash. Hissiyot hali o‘zgarayotgan bo‘lsa, shoshma. |

Tez ketma-ketlikdan keyin bitta aniq reaksiya uchun tinim ber. Qisqa kadrga uzun yozuv qo‘yma. Dialogni tasvir kesimi ustidan davom ettir. Keyingi joyning tovushini o‘tishdan sal oldin berish mumkin. Musiqa zarbi, kesim, subtitr va kamera sakrashi bir vaqtda diqqatni bo‘lib yubormasin.

### Besh soniyalik sekin joyni qayta qurish

Shaxmatdagi yarim tun sahnasida 3,83–9,42 s oralig‘idagi bitta keng planni quyidagicha sinab ko‘r. Bular yangi render uchun reja.

| Vaqt | Kadr | Ko‘z qayerga boradi? |
| --- | --- | --- |
| 3,83–4,55 | Soat milining oxirgi siljishi | Yarim tun zarbida mil to‘xtaydi. |
| 4,55–5,65 | Taxta sathidan piyodaning ko‘zi ochiladi | Ko‘z birinchi bo‘lib o‘ngga buriladi. |
| 5,65–6,80 | Nigoh bo‘ylab yon plan | Ot uyg‘onib, tumshug‘i bilan piyolaga tegadi. |
| 6,80–7,60 | Makro | Choy chayqaladi, likopcha chertadi. |
| 7,60–9,42 | Shohga o‘rta yaqin plan | Shoh mudrab turib ham choyni ko‘zdan qochirmaydi. |

Soat, piyola va shoh bir makonda joylashsin. Sahna oxirida piyola kimda bo‘lishi kerakligini keyingi kadrga mosla. Yangi harakat mavjud dialogga sig‘masa, keraksiz planni olib tashla.

### Tabiiy ijro va 3D nazorat

- [Kino sahnasi](cinematic-realism.md) bo‘yicha murakkab aks va makro uchun Cycles, dasturiy kamera va aniq o‘lchov uchun Three.js kabi mos vositani haqiqiy eksport sinovida tanla. Tezkor qoralama bilan yakuniy render kamerasi va vaqtini bir xil saqla.
- Qahramon nimani ko‘radi, qanday qaror qiladi va qayerga og‘irlik beradi? Nigoh burilishi, bosh va gavda harakatini ozgina farq bilan boshla. Oyog‘i yerga tiralganda sirpanmasin. Bir xil bosh tebranishi va sinxron ko‘z yumishni takrorlama. Lab ko‘rinsa, ovozdagi urg‘u va lab yopilishini tekshir.
- Harakat oldidan tayyorgarlik, tegish, og‘irlik o‘tishi va tinish fazalarini tekshir. Masalan, piyola to‘xtaganda choy sathi bir oz davom etadi. Soya tegish nuqtasida zichlashadi. Har kadrda sun’iy kamera silkinishi yoki bir xil prujina effektidan qoch.
- Eng tez kesim va eng nozik hissiy reaksiyani eksport o‘lchamida tekshir. Kesimning ikki tomonida yuz, yorug‘lik, fokus, qo‘l holati va harakat fazasini solishtir. Kontakt nuqtasini kadrma-kadr, ritmni oddiy tezlikda bahola.

## Ritm nazorati

Skill papkasidan `python scripts/pace-review.py reel.mp4` ni ishga tushir. Zarur bo‘lsa `--ffmpeg PATH` bilan bajariluvchi faylni tanla. `--hold 2.5` dan uzun planlar ko‘rib chiqish uchun belgilanadi. Masalan, faol komediyada 2, sokin dramada 4 soniya bilan ham sinash mumkin.

[Tahlil vositasi](../scripts/pace-review.py) kichraytirilgan videoda keskin tasvir o‘zgarishi va kam harakatni taxmin qiladi. Chiroq chaqnashi kesimga o‘xshashi, o‘xshash fonli kesim yoki nozik mimika sezilmay qolishi mumkin. Hisobot tomoshabinning hissiyotini yoki oxirigacha ko‘rish foizini o‘lchamaydi.

1. Ochilish, eng uzun oraliq, eng kam harakat va yakunni [kadrlar varag‘i](../scripts/shot-proof.py) va harakatli qoralamada tekshir. Rejadagi kesim vaqtlariga solishtir.
2. Har sust joyda qahramon qarori, foydali detal yoki o‘qish uchun vaqt borligini tekshir. Sababsiz ushlashni kes. Kerakli uzun gap davomida yangi harakat yoki tinglovchining reaksiyasiga o‘t. Faqat kamera zumi bilan bo‘sh vaqtni yashirma.
3. Juda tez joyda buyum, raqam yoki hazilni bir ko‘rishda anglab bo‘lmasa, yonidagi ortiqcha kesimni olib tashla. O‘zgargan parchani avvalgi va keyingi sahna bilan qayta ko‘r. Vaqtga bog‘liq audio va subtitrni ham siljit.

[Ssenariy qurilishi](story-architecture.md) bo‘yicha sahnalar tartibini tanlagach, har fikr qaysi kadrda ko‘rinishini belgila. [Vizual dalil](visual-proof.md) sahnadagi dalil turini, bu yo‘riqnoma esa uning qachon ochilishi va o‘qishga qancha vaqt kerakligini belgilashga yordam beradi.

## Gap davomida ekrandagi fikr ham oldinga yursin

1. Dublyajni fikr bo‘laklariga bo‘l. Har bo‘lakda avval nima tushunarli ekanini, qaysi detal ochilishi yoki o‘zgarishini va oxirida tomoshabin nimani bilib olishini yoz. Bitta uzun izoh ichida sabab, dalil va natija kelsa, ularning har birini tegishli iborada och.
2. Tayyor ovozdagi tayanch so‘z vaqtini o‘lcha. Rekvizit o‘sha so‘z kelishidan ozgina oldin tanilib tursin, asosiy o‘zgarish urg‘uda ochilsin. Subtitr, o‘q va kamera harakati bir-biriga xalaqit bersa, nigohni avval dalilga olib bor. Qolganini keyingi fikr bo‘lagiga sur.
3. Uzun ushlab turiladigan kadrga vazifa yoz. Sabab ko‘rinayaptimi, taqqoslashni o‘qishga vaqt berilyaptimi yoki reaksiya keyingi gapga tayyorlayaptimi? Vazifa topilmasa, shu oraliqni qisqartir, mazmunli detal och yoki nutqdagi takrorni kes.

## Qaysi rakurs qaysi fikrni ochadi

| Tomoshabinga kerakli narsa | Kadr yechimi |
| --- | --- |
| Yuzada qolgan iz yoki material o‘zgarishi | Makro kadrda iz, chok yoki teksturani o‘qiladigan qilib ko‘rsat. Oldingi umumiy kadrlardagi shakl yoki chiziqdan yaqin plan boshlansin. |
| Tegish, ajralish yoki ichki qism joylashuvi | Yon plan yoki kesim bilan oraliq, burchak yoki chuqurlikni och. Makonda qayerga qarayotganimiz bilinishi uchun biror tayanch shakl qolsin. |
| Ikki natijaning adolatli taqqosi | Asosiy taqqoslashda kamera, masshtab, vaqt va tayanch belgilar sobit tursin. Detal yaqinlashsa, ikkala variantni bir xil fazada, bir xil rakursdagi juft kadr yoki teng kattalikdagi qo‘shimcha oyna orqali och. Keyin o‘sha taqqoslashga qayt. |
| Oldingi dalilning oqibati | Buyum o‘sha yo‘nalishda harakatini davom ettirsin yoki qahramon uni kuzatsin. Kamera nigohni natijaga yetkazib, o‘qish joyida tinchisin. |

Futbol misolida tepadan taqqoslashda maydon chiziqlari va boshlanish nuqtalari joyida qoladi. O‘ngdagi to‘p aylanayotganini uning choki ko‘rsatadi, juft yaqin kadr ikkala holatdagi farqni ochadi. Havo haqidagi uzun izohni ham ko‘rinadigan uch bo‘lakka ajratish mumkin. Avval to‘p yonidan o‘tayotgan oqim tasviri, keyin yon kuch o‘qi, oxirida yo‘lning o‘zgarishi. Har bir ochilish o‘z gapiga ulanadi. Oldingi taqqoslash kadriga qaytganda natija tanish joyda turadi.

## O‘tish, tovush va o‘qish vaqti

- Storyboardda har asosiy kesimning sababini belgilab qo‘y. Kontakt bo‘lsa, harakatni o‘rtasidan kesib davom ettir. Qahramon bir tomonga qarasa, keyingi kadrda nigoh sababini och. Mavzu yoki makon o‘zgarsa, mos shakl, rekvizit yoki oldindan eshitila boshlagan yangi sahna tovushi tomoshabinni olib o‘tsin. Oddiy kesim mazmunni ravon yetkazsa, shu yetarli.
- Muhit tovushi uzilib qolmasin. Kelayotgan joyning tovushini tasvirdan biroz oldin boshlash yoki oldingi joyning tovushini yangi tasvir ustida qisqa davom ettirish mumkin. Harakat yo‘nalishi, nigoh chizig‘i, yoritish va obyektning ekrandagi joyi bir-biriga mos tursin. Ataylab boshqa rakursga o‘tsang, yangi makonni tanish detal bilan qayta ko‘rsat. Kesimni ovozsiz ham, tovush bilan ham ko‘r.

- Rakurs almashishidan oldin asosiy obyektning yo‘nalishini va yangi detalning kadrdagi joyini solishtir. Chok, qirra, qo‘l harakati, tovush yoki nigoh yangi kadrga olib o‘tishi mumkin. O‘zgarish allaqachon yaxshi ko‘rinsa, kamera joyida turganda ham dalil oldinga siljiydi.
- Kesimdan oldingi va keyingi harakat bir fazaga to‘g‘ri kelsin. Masalan, qo‘l buyumga uzatilayotganda umumiy plandan yon yaqin planga o‘t va harakatni tabiiy davom ettir. Qahramon qaragan tomon keyingi rakursda ochilsin. Chiroq yo‘nalishi, buyum ekrandagi tomonlari va fon tovushi makonni tanish qilib tursin.
- Qahramonning yangi reaksiya kadri keyingi savolni tug‘dirsin. O‘tish tovushi tegish, sirpanish yoki ochilishdan kelib chiqsa, shu harakatga bog‘la. Musiqa urg‘usini nutqdagi muhim bo‘g‘indan bo‘shroq joyga siljitish mumkin.
- Muhim dalil o‘zgarib bo‘lgach, tomoshabin uni telefon ekranida tushunib olguncha ushla. Shu payt ekran matni tinch tursin. Ovozga bog‘liq tayanch vaqtlar ko‘chsa, subtitr, grafik, reaksiya va effektni yangi vaqtga birga joyla. [Ochilish va sinxronlik](opening-and-sync.md) · [Musiqa va urg‘u](music-and-energy.md).

## Tandir sahnasi uchun qisqa montaj misoli

| Fikr bo‘lagi | Kadr nimani ochadi? |
| --- | --- |
| Xamir devorga tegadigan lahza | Umumiy kadrdagi devor chetini saqlab, haqiqiy tegish nuqtasiga makro kes. G‘adir-budur sirt va xamir chetini birga ko‘rsat. |
| Issiqlik yo‘llari haqidagi tekshirilgan izoh | Yon kesimga o‘tib, devor va tandir og‘zini avval tanit. Manba tasdiqlagan yo‘llarning har birini o‘z iborasida alohida o‘q bilan och. Sxemani model sifatida belgilab, tomoshabinga o‘qlarni o‘qishga vaqt ber. |
| Nonni olish va natija | Asbobning non chetiga kirishini yon kadrlarda och. Non kamera oldidan o‘tganda uning cheti keyingi kadrni yopib ochsin. Tayyor nonning sirti ko‘rinadigan kadr natijani beradi. |

Bu misol montaj ketma-ketligini ko‘rsatadi. Issiqlik yo‘nalishi, harorat yoki pishish haqidagi da’volarni epizodning tekshirilgan izohidan ol.

## Qoralamani oddiy tezlikda ko‘r

Dastlab ovozsiz, keyin dublyaj bilan boshidan oxirigacha ko‘r. Har soniya uchun nimani kuzatish mumkinligini aniqlagin. Harakat, yangi detal, savol, reaksiya yoki dalilni o‘qish vaqti bo‘lishi mumkin. Bitta mazmunli harakat bir necha soniya va bir nechta rakurs davomida rivojlanishi mumkin. Tushuntirish uzilib qolgan joyni vaqt bo‘yicha belgilab, takrorni qisqartir yoki kadrga yangi ma’no qo‘sh.

Sust joyni qayta ishlagach, oldingi va keyingi fikr bilan birga ko‘r. Taqqoslash hali bir xil mezonda turibdimi, rakurs yangi detalni ochdimi, tovush so‘zni bosmadimi va dalilni o‘qishga tinim qoldimi, tekshir. Qoralama cho‘zilsa, takroriy nutq va bo‘sh oraliqlarni kes. Tez o‘tsa, dalilni o‘qish, harakatning natijasi yoki tabiiy reaksiya uchun vaqt qo‘sh. Qayta montajdan keyin ovoz va vizual signallarni yangi vaqtga mosla.

## Yakuniy kesim

1. Asosiy javobni oxirgi jumlagacha aytib bo‘l. Oxirgi replikani bitta esda qoladigan jumla yoki ko‘rsatilgan dalildan kelib chiqadigan aniq savol qil. Ochilishdagi buyum, gap yoki reaksiya bilan bog‘lanishi mumkin. Masalan, tandir epizodi oxirida «Sen nonning qarsildoq chetidan boshlaysanmi, yumshoq o‘rtasidanmi?» deb so‘rash mumkin. Obuna chaqirig‘i va umumiy maqtov yakunni cho‘zadi.
2. Yakuniy dublyajda oxirgi eshitiladigan bo‘g‘inning tugashini belgilab ol. Tasvirni shu nuqtani qamrab oladigan kadr oxirida kes. Zaruratda ovozni to‘liq saqlash uchun yana 1–2 kadr yetadi. Musiqa va SFXning yakuniy urg‘usini shu kesimgacha joylashtir. Yakuniy grafik va subtitrni gap davomida ko‘rsat. Ovozsiz epizodda yakuniy harakat tugashi yoki oxirgi yozuv o‘qilishi bilan kes.
3. Eksport qilingan MP4’ning oxirgi uch soniyasini odatiy tezlikda tekshir. So‘zning oxiri to‘liq eshitilsin, so‘ng video bir zumda tugasin. Muzlagan kadr, qora ekran, logo yoki musiqa dumi yakuniy fikrdan keyin qo‘shilib qolsa, kesimni tuzat.
