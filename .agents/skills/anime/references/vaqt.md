# Millisoniyali rejadan video promptgacha

Python 3.10+ yetarli. Buyruqlarni skill ildizidan bajaring. Quyidagi `work/` o‘rniga ayni loyiha ish papkasining to‘liq yo‘lini qo‘ying. Mavjud fayllar ustiga yozilmaydi.

## Reja

```text
python -B scripts/timeline.py "Mavzu" 8 --studio --fight --fps 24 --ratio 9:16 --out work/plan.json
```

Sokin sahnada `--fight` ni tushiring. Davomiylik soniyalarda, masalan `8.125`. Bu montaj davomiyligi. Servisning joiz davomiyligi va narxini alohida tekshiring. `fps` uchun `24`, `30`, `24000/1001` kabi qiymatlarni ishlating. Kadr tezligi montajga mo‘ljal. Modelda shu nomli parametr bor deb taxmin qilmang.

Skript vaqt va maydonlarni ochadi. Bo‘sh joylarni inglizcha to‘ldiring. `topic` va `voices[].line` o‘zbekcha bo‘lishi mumkin. Planlar soni, kesimlar va ritmni voqeaga moslab qayta tuzing. Boshlang‘ich vaqtlar faqat qoralama. Uzoq sahnada har yangi to‘qnashuvga o‘z tayyorlanishi va oqibatini yozing.

### Sahna, kamera va dialog

`--studio` da vaqt jadvaliga quyidagi maydonlar qo‘shiladi. Bo‘sh maydonlarni kadrda ko‘rinadigan aniq belgilar bilan to‘ldiring. Uzoq planda yangi `beats` qo‘shing. [Bekat](bekat.json)da 5 soniya, 5 plan va planni kesmay bir marta rakursni almashtirish bor.

- `world` ichida `near` old qatlam, `far` orqa fondagi mo‘ljal, `light` yorug‘lik manbasi, `air` shamol, tuman yoki sokin havoni bildiradi. O‘rta qatlamda asosiy voqea yuz beradi.
- Har rolda `identity` ko‘rinishdan taniladigan doimiy belgi, `acting` shu vaziyatdagi tabiiy ijro. Takroriy sahnada oldingi [avatar](qiyofa.md) bilan tekshiring.
- Har planda `reason` rakurs almashishi bilan nimani bilishimizni, `background` orqa fonda nima o‘zgarishini bildirsin. `mouths` ga og‘zi ko‘rinib turgan rollarning ID larini yozing. Hech biri ko‘rinmasa `[]`. `camera_cue` uchun masalan «Drift past the shoulder to reveal the second ticket». Vaqtni yangi bo‘lak boshiga qo‘ying.
- `voices[].mouth` ichidagi `at_ms` butun film boshidan hisoblanadi. `shape` qiymati lablar tutashganda `closed`, jag‘ ochilganda `open`, lablar eniga cho‘zilganda `wide`, dumaloqlashganda `round`, yuqori tish pastki labga yaqinlashganda `teeth`, bo‘shashganda `rest`. Shakllar replika ichida vaqt bo‘yicha o‘sib, alohida kadrlarga tushsin. `offscreen` uchun og‘iz belgisi berilmaydi.

```json
{"role":"LOLA","line":"Borma.","start_ms":875,"end_ms":1625,"mouth":[{"at_ms":875,"shape":"closed"},{"at_ms":958,"shape":"round"},{"at_ms":1208,"shape":"closed"},{"at_ms":1292,"shape":"open"},{"at_ms":1542,"shape":"rest"}]}
```

Bu vaqtlar taxminiy. Haqiqiy nutq kelganda avval WAV bo‘yicha tuzating. Tasvir tayyor bo‘lgach [lab harakati bilan taqqoslang](lab.md). Rejadagi `at_ms` ni o‘lchangan `video_ms` yoki `audio_ms` o‘rniga ishlatmang.

### Faol jang va har bir ishtirokchining javobi

`--fight` bilan ochilgan reja avtomatik ravishda `"pace":"active"` oladi. [Oy pati](turnalar.json) to‘liq misol. Har bir bo‘lakda `moves` kalitlari `actors[].id` bilan aynan mos bo‘lsin. Ismni o‘zgartirsangiz hamma joyda almashtiring. Harakatni inglizcha fe’ldan boshlang. Kompilyator ismni oldiga qo‘yadi. `action` ga bitta ko‘rinadigan o‘zgarishni yozing.

```json
{"start_ms":375,"end_ms":792,"phase":"evade","moves":{"ICE":"banks under his sweeping wing","COAL":"overshoots and hooks left"},"action":"The slipstream flips the feather upward."}
```

- Birinchi jumla tashabbusni, ikkinchisi qarshi harakatni ko‘rsatsin. Kerak bo‘lsa keyingi bo‘lakda tartibni almashtiring. Qahramon kadr tashqarisida bo‘lsa uning ta’sirini soya, ovoz, aks yoki tortilayotgan buyum orqali ko‘rsating. Fon personajlarini asosiy ishtirokchilar ro‘yxatiga kiritmang.
- `--strict-pace` faol reja uchun. Avval har bir asosiy ishtirokchiga harakat yozilganini tekshiradi. O‘zgarmagan matn 750 ms dan, ketma-ket qotirilgan poza 125 ms dan oshsa, to‘liq bir soniyada yangi natija boshlanmasa yoki `waits` singari bo‘sh javob uchrasa, vaqtini ko‘rsatib eksportni to‘xtatadi. Kesim bu hisobni nollamaydi. Misol uchun 24 fps da 2 kadrli kontakt taxminan 83 ms.
- Bu chegaralar tezkor jang montaji uchun mo‘ljal. Avval harakatning sababini, qarshi javobini yoki natijasini kuchaytiring. Ataylab sekinlashtirilgan plan va izohli pauza uchun `--strict-pace` ni olib tashlab, ogohlantirishni ko‘rib chiqing. Bo‘sh `moves` to‘ldirilishi shart. `natural` yoki eski reja uchun odatdagi `action` yetarli.
- `cues.json` ichidagi `pace.seconds` har soniyadagi natijalar, o‘zgarish vaqtlari va kontakt ID larini, `pace.issues` esa qayta ko‘riladigan oraliqlarni beradi. CSV da har personajga alohida `move_ICE` kabi ustun ajratiladi. Avtomatik tekshiruv matn va vaqtga qaraydi. Harakatning qiziqarliligi, mantiqi va videoda chiqishini tasvirni ko‘rib baholang.

### Reja maydonlari

- `style` tasvir usuli, palitra, soyalar, chiziq va ritmni belgilaydi. `continuity` da makon, yorug‘lik, kamera o‘qi, ekran tomonlari, saqlanadigan holat va tomon almashish sababini yozing.
- `actors` ichida doim bir xil `id`, uzoq va yaqindan tanituvchi `look`, o‘ziga xos harakatni bildiruvchi `motion`, jangda kuchni chegaralaydigan `limit` bo‘lsin. Ularni harakat matnida ham ishlating. Odam yo‘q sokin manzara uchun bo‘sh ro‘yxat mumkin.
- Har bir `shots[]` bitta kamera plani. `camera` dagi `framing`, `angle`, `lens`, `move` maydonlari yiriklik, balandlik va rakurs, obyektiv, harakat yoki `locked` ni beradi. Yangi rakursga kesish yangi planni boshlaydi. Bitta uzluksiz kadrda bir nechta `beats` ishlating.
- `beats[]` ichidagi `start_ms` vaqtga kiradi, `end_ms` keyingi bo‘lakka tegishli. Birinchi vaqt 0. Har keyingi boshlanish avvalgi oxiriga, hatto plan almashganda ham, aynan teng. Oxirgi chegara `duration_ms`. Masalan, `[2500,2542)` oralig‘i 2500 dan 2541 ms gacha. Barcha vaqtlar butun son va klip boshidan hisoblanadi.
- `phase` uchun `setup` (vaziyat), `read` (sezish), `load` (kuch yig‘ish), `launch` (otilish), `contact` (tegish), `reaction` (aks ta’sir), `evade` (chap berish), `recover` (muvozanat), `act` (boshqa harakat), `hold` (ushlab turish), `reveal` (ochilish) dan tanlang. Tana, buyum, yo‘nalish, tezlik va yakuniy poza faol rejada `moves` va `action` dan birgalikda o‘qilsin. `camera_cue` fokus yoki kameraning shu vaqtdagi holati, `fx` tasvir effekti uchun.
- Jangda har bir `contact` ga yagona `hit_id` (masalan `H1`) bering. Ketma-ket uch bo‘lak `launch → contact → reaction` bo‘lsin. Keyingi zarba oldingi reaksiyadan kuch olishi mumkin. Blok ham kontakt. Butunlay tegmay qolgan hujumda `evade` ishlating. Kontaktdan oldin ikkita shakl ajralib tursin, keyin og‘irlik yoki yo‘nalish o‘zgarsin.
- Asosiy pozalar orasidagi tezlikni `spacing` bilan tanlang. `linear` tekis boradi, `ease_in` tezlashadi, `ease_out` sekinlashadi, `smooth` harakat boshida va oxirida sekin. `exposure` uchun `ones` har kadrga, `twos` har ikki kadrga bitta asosiy chizma beradi. Asosiy pozani ushlash uchun ikkala qiymatni ham `hold` qiling. Soch yoki mato harakatini alohida yozing. Maydonlar tushirilsa fazaga mos ritm tanlanadi. Faza o‘zgarsa eski ritmni ham tekshiring.
- `audio` qiymati `dub`, `sfx` yoki `silent`. `sound` bo‘lsa sukut, muhit yoki effektni yozing. Boshlanishi odatda bo‘lak boshida, aniqroq vaqt uchun o‘sha oraliqdagi `sound_ms` ni kiriting. `silent` da ikkalasini ham qoldirmang. `exclusions` ni buyurtmaga moslang.
- `dub` uchun `voices` da har bir gapga quyidagidek joy ajrating. Ekrandagi rolning `role` qiymati `id` bilan bir xil. Kadr ortidagi ovozga `"offscreen":true` qo‘shing. Replikalar kesishmasin. WAV kelguncha `length_ms` ni tashlab turing. Keyin eshitilgan va o‘lchangan qiymatni qo‘ying, sig‘masa replikani yoki vaqt oynasini moslang. Kompilyator lab harakati vaqtini promptga kiritadi. So‘zlar montaj jadvalida qoladi.

```json
{"role":"ZIRA","line":"Ulgurdim.","start_ms":7125,"end_ms":7917,"length_ms":680}
```

## Kompilyatsiya

```text
python -B scripts/timeline.py --compile work/plan.json --out work/prompt.txt --cues work/cues.json --frames-csv work/frames.csv --ms-csv work/ms.csv --strict-studio --strict-pace
python -B scripts/timeline.py --compile references/bekat.json --out work/bekat.txt --cues work/bekat.json --frames-csv work/bekat.csv --ms-csv work/bekat-ms.csv --strict-studio
```

- Tabiiy ritmda ikkinchi buyruq kabi faqat `--strict-studio` ni qo‘llang. Jangda ikkala tekshiruvni yoqing. Har soniyada rakurs, yiriklik yoki fokusda yangi qaror bo‘lsin. Hisob yarim kadrgacha yaxlitlashga yo‘l beradi. Bir xil rakurs va yiriklik ketma-ket kelsa, zarba yoki gap o‘rtasida kesilsa, so‘zlovchi og‘zi ko‘rinmasa yoki harakatga kamida ikkita belgi berilmasa, sababini ko‘rib chiqing. Ataylab olingan uzun plan uchun oddiy eksportda eslatmalarni saqlang.
- `cues.json` da `studio.shots`, `studio.camera_events`, `studio.issues` va mavjud bo‘lsa `mouth_keys` bor. CSV dagi `background`, `mouth_role` va `mouth_shape` tasvirning shu joyidagi fon, so‘zlovchi va oxirgi berilgan og‘iz pozasini saqlaydi. Kamera ko‘rsatmasi haqiqatan nimanidir ochib berayotganini tasvir orqali tekshiring.
- `prompt.txt` da ijro uchun inglizcha matn va uch kasr xonali vaqtlar bo‘ladi. Masalan `[2.500–2.542s]`. Har bir bo‘lakdagi harakat butun intervalga tegishli. Bir xil ko‘rsatmani ming marta modelga uzatmang.
- `cues.json` da harakat, rakurs, effekt, ovoz, kontakt va kadr chegaralari saqlanadi. `frames.csv` da har kadr, `ms.csv` da har millisoniya uchun tegishli rejissura yoziladi. Kontakt va tovush signali faqat boshlangan qatorda belgilanadi. CSV ni matn sifatida import qiling.
- `through_pct` bo‘lak vaqtining o‘tgan ulushi. `motion_pct` tanlangan ritm bo‘yicha pozalar orasidagi yo‘lning mo‘ljaldagi ulushi. Masalan, `ease_in` da vaqtning yarmida yo‘lning 25 foizi bosiladi. Millisoniya jadvali uzluksiz egri chiziqni, kadr jadvali esa chizma yangilanishiga mos ulushni ko‘rsatadi. `drawing_from_frame` asosiy chizma qaysi kadrdan beri turishini bildiradi. Bu qiymatlar tayyor videodan o‘lchanmagan.
- Kadr indeksi noldan boshlanadi. Har chegara umumiy vaqtdan eng yaqin kadrga yaxlitlanadi, yarim kadr yuqoriga olinadi. Har vizual bo‘lakka kamida bir kadr ajrating. Alohida kadrga sig‘maydigan qisqa tovush uchun `sound_ms` ishlating. Kadr jadvali tasvirga moslashadi, millisoniya jadvali asl vaqtni saqlaydi. Kadr jadvalidagi tovush mos bo‘lak doirasida eng yaqin kadrda turadi.
- Har yangi klipda vaqtni noldan boshlang. Umumiy montajga qaytarganda klipning boshlanish vaqtini qo‘shing, ID larni takrorlamang. Kadr holati, qo‘l, yo‘nalish va qolgan zararni keyingi klip boshiga o‘tkazing. Davomiylik bo‘yicha bo‘lib yuborishdan oldin jami urinish va sarfni tekshiring.
- 9.1 dagi soniyali eski reja `--compile ... --out ...` bilan ochiladi. Yangi eksportlar uchun uni `schema: 2` shaklida qayta rejalang. Masalan, eski [Soya](soya.txt) promptining 3–7 s qismidagi chap berish, blok va tepishni alohida bo‘laklarga ajrating. Blok va tekkan tepishga ikki xil ID bering. [Tayyor MP4 tekshiruvi](sync.md)da rejani haqiqiy kontakt bilan solishtiring.
