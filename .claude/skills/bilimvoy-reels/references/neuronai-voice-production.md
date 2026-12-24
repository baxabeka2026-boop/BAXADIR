# NeuronAI’da o‘zbekcha ovoz yozish va montaj

Quyidagi misollarda o‘zbekcha uchun `uz` ishlatilgan. O‘zbekcha diktor ko‘rsatilmagan bo‘lsa, katalogda Akmal (`akmal`) mavjudligini tekshir va asosiy matnni unga ber. Qo‘shimcha qahramonlarni rollarga qarab tanla. Akmal mavjud bo‘lmasa, katalogdan tabiiy talaffuzli yaqin ovozni tanla va topshirishda ayt. Foydalanuvchi boshqa tilni tanlaganda katalog filtri va sintez tilini birga mosla. Aniq nom so‘ralgan bo‘lsa, uni katalogdagi `voice_id` ga bog‘la.

## Matn, ovoz va ijro

Kulgili sahnada [hazilni ovoz va kadrga qo‘yish](uzbek-comedy.md#ijro) bo‘yicha replikani suhbatdoshi bilan birga o‘qib ko‘r. Har rolning odatiy tezligi, murojaati va yashirayotgan niyatini belgila. Hazilni ochadigan so‘z ma’lum bo‘lmaguncha subtitr va tasvir uni oshkor qilmasin. Ijro qaydlari faqat montaj jadvalida qolsin.

1. Ovoz katalogini `list_voices` bilan tekshir. `type: stock` va `language: uz` yubor. Keyingi sahifa bo‘lsa `next_cursor` orqali davom et. Davomiy duet ishlatilsa, Samir (`samir`) kuzatuv yoki savolni olib kiradi, Qorbobo (`qorbobo`) sababni sodda tushuntiradi. Yangi qahramonlar uchun ularning suhbatdagi vazifasi va ruhiyatiga mos ovoz tanla. Masalan, Malika (`malika`) serg‘ayrat, Nigora (`nigora`) sokin hikoya uchun, Dilnoza (`dilnoza`) ta’limiy ohang uchun katalogda bor. Foydalanuvchi tayinlagan ovoz ustun.
2. Har replika ovozda bitta vazifani bajarsin. Masalan, hayron qolish, dalilni aytish yoki qarorni tushuntirish. Nutqni yozishdan oldin tanlangan davomiylikka o‘qib ko‘r. Grafikni anglashga, qahramon reaksiyasiga va oxirgi kadrga ham joy qoldir. Tezlik `1`dan boshlansin. Gap sig‘masa, avval matnni qisqartir yoki rekvizit ko‘rsata oladigan tafsilotni ovozdan ol.
3. Sintezga aytiladigan o‘zbekcha matnni yubor. Ism yorlig‘i, Markdown urg‘usi va kadr izohlari ssenariyda saqlansin. Qisqartma, raqam va o‘lchov birliklarini qanday eshitilishi kerak bo‘lsa shunday yoz. Masalan, ekranda `15 km/soat`, dublyajda «soatiga o‘n besh kilometr». `o‘` va `g‘` yozilishini tekshir. Uzun qo‘shma gapni qisqa replikalarga ajrat. Hazilga tabiiy nafas kerak bo‘lsa, tinish belgisi yoki montajdagi pauzadan foydalan. Ijro teglari kerak bo‘lsa, ulangan vosita tavsifidagi tegni tanla va natijani tinglab bahola.
4. Ijro ohangini voqeaga mos boshqar. Ochilish savoli jonli, dalil xotirjam va aniq, kulgili javob esa o‘z vaqtida eshitilsin. Dialogda har replika oldingi gapga reaksiya bo‘lsin. Ketma-ket replikalarda ovoz balandligi va tembrining keskin sakrashini tinglab tekshir. Qahramon og‘zi ko‘rinsa, muhim bo‘g‘inlar va og‘iz harakati birga boshlanib, replika yakunida birga tinchisin.

## Sintez va audio fayl

| Vazifa | Ulangan NeuronAI vositasi | Montajga kerakli natija |
| --- | --- | --- |
| Dialog | `text_to_dialogue`, `turns: [{voice_id, text}]`, `language: uz`, `quality: high`, `format: wav`. `gap_ms` barcha replikalar orasidagi bitta intervalni belgilaydi. | Bitta audio va `turns` ichida `index`, `voice_id`, `start_s`, `end_s`, `duration_s`. Indeks va ovozlarni ssenariy bilan moslashtir. |
| Yakka diktor | `text_to_speech`, `voice_id`, `text`, `language: uz`, `quality: high`, `format: wav`. Javobda `job_id` bilan `queued` yoki `running` kelsa, tavsiya etilgan muddatdan keyin `get_speech` orqali o‘sha ishni tekshir. | Audio. Iboralarning vaqti kerak bo‘lsa, tayyor audiodan o‘lcha. |
| So‘ralgan transkripsiya | `speech_to_text`, `language: uz`, `include_segments: true`. NeuronAI audiosi uchun mavjud `speech_id`dan foydalan. | Segment vaqtlari va matn. Segment bilan so‘z vaqtini adashtirma. Ismlar, texnik atamalar va sonlarni asl ovozga solishtir. |

Yakuniy ssenariy va ovozlar tayyor bo‘lgach, bitta sifatli dublyaj ol. Javob uzilib qolsa, avval ish holati yoki vositaning aynan bir xil so‘rovni qaytarish imkonini tekshir. `new_take` yangi pulli ijroni boshlaydi. Qayta yozish zarur bo‘lsa, xato yoki talaffuzi og‘ir replikani tuzat, yangi audioni o‘lcha va uning montajdagi joyini tekshir.

Saqlangan audio qayta render qilinadigan mahalliy aktiv bo‘lsin. Konnektordan qaytgan `audio.url`ning muddati cheklangan. Uni ruxsat etilgan render muhitiga muddat ichida olib o‘t. Klient qo‘llasa, `audio.resource_uri`ni o‘qish ham mumkin. Imzolangan URL va akkaunt ma’lumotlarini topshiriladigan kod yoki Markdown ichiga qo‘yma. FFmpeg yoki `ffprobe` bilan audio ochilishi, davomiyligi va kanal sonini tekshir. Ishchi montaj uchun zarur bo‘lsa 48 kHz PCM WAV’ga o‘gir.

## Nutqdan kadr vaqtiga

1. Qora montajni tayyor audio bilan bog‘la. Har replikada asl `start_s` va `end_s`ni saqla. Pauza qo‘shsang, manba oralig‘i bilan montajdagi boshlanishini alohida yoz. Bir xil `gap_ms` o‘rniga muhim reaksiyaga maxsus pauza kerak bo‘lsa, uni shu montaj vaqtida ajrat. [Birinchi uch soniya tekshiruvi](opening-and-sync.md) bo‘yicha quruq dublyajda birinchi bo‘g‘in va yakuniy MP4’da uning joylashuvini o‘lcha.
2. Har muhim vizual hodisaga ovoz tayanchi yoz. Bu iboraning boshlanishi, faktga urg‘u, replikadan keyingi pauza yoki umuman ovozsiz harakat bo‘lishi mumkin. Konnektor dialogda replika oralig‘ini beradi. Aniq so‘zda ochiladigan grafik kerak bo‘lsa, shu so‘zni audio bo‘ylab tinglab belgilab ol yoki mavjud aniq tekislash vositasidan foydalan. Faqat replika oralig‘i ma’lum bo‘lsa, grafik va subtitrni o‘sha iboraga bog‘la.
3. Subtitr, raqam, animatsiya va SFX bir xil montaj vaqtidan hisoblansin. Soniyani kadrga aylantirishni bitta joyda qil. Qisqartirilgan audio yoki qo‘shilgan pauza sababli hamma keyingi signallar o‘z vaqtiga siljisin. Uzun dublyajni oxiridan qirqib tashlash o‘rniga savolga aloqasi kam gaplarni tahrir qil.

| Ishchi belgi | Yozib qo‘yiladigan ma’lumot |
| --- | --- |
| Replika | Ovoz identifikatori, aytilgan matn, manbadagi boshlanish va tugash, montajdagi boshlanish |
| Urg‘u | Iboraning yoki tekshirilgan so‘zning vaqti, ochiladigan grafik, ovoz effekti yoki qisqa subtitr |
| Pauza | Boshlanish, davomiylik va shu oraliqda ko‘rinadigan reaksiya yoki harakat |

## Miks va topshirish

- Nutq, instrumental va effektlarni mustaqil boshqar. Avval ikki ovozning idrokdagi balandligini tenglashtir. Keyin instrumentalni dialog ostida avtomatsiya yoki `sidechaincompress` bilan pasaytir. Son yoki muhim ibora aytilganda shovqin va kuy nutqni yopib yubormasin. [FFmpeg sidechaincompress](https://ffmpeg.org/ffmpeg-filters.html#sidechaincompress).
- [Musiqa va ritm maqsadlari](music-and-energy.md) bo‘yicha yakuniy MP4 ichidagi AAC trekni o‘lcha. `loudnorm` integral balandlik va true peak’ni tekshirishga yordam beradi. Telefon yoki mono ijroda ikki ovoz va asosiy raqamlar aniq eshitilishini tinglab tekshir. AAC kodlashdan keyin cho‘qqi o‘lchovini qayta ol. [FFmpeg loudnorm](https://ffmpeg.org/ffmpeg-filters.html#loudnorm).
- Ochilish, ovozlar almashuvi, dalilning aytilishi va so‘nggi replikani montaj ustida tekshir. Ovoz, subtitr va dalil kadri bir-biriga mos bo‘lsin. Hisobotda qaysi ovozlar ishlatilgani, qaysi tayanchlar o‘lchangani va tinglash yoki render tekshiruvining qaysi qismi bajarilganini aniq yoz.
