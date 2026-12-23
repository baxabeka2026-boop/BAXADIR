# NeuronAI orqali ovoz va montaj

## Tabiiy o‘zbekcha dialog

Har bir rol nimani xohlashi va nimani aytolmayotganini belgilang. Avval suhbatni ovoz chiqarib o‘qigandek qisqa tuzing. Yosh, yaqinlik, vaziyat, «siz» yoki «sen»ga mos murojaatni saqlang. Sheva, balandparvoz ibora va undovlarni vaziyat talab qilganda ishlating. Tomoshabin ko‘rib turgan harakatni qayta ayttirmang. Muallif aniq matn bergan bo‘lsa, uni saqlang.

[Bekat](bekat.json)da singil «Borma» deb yengdan ushlaydi. Akasi ikkinchi chiptani chiqarib, «Birga boramiz» deydi. Singilning qo‘li bo‘shashishi javobni ko‘rsatadi. Birinchi ovozda yutilgan nafas, ikkinchisida mayin ishonch bo‘lsin. Replikalar orasida chiptaning shitirlashi eshitilsin. Boshqa voqeaga shu temp va iboralarni ko‘chirmang.

Talaffuz uchun o‘, g‘, sh, ch, ng, tutuq belgisi, ism va urg‘uni tekshiring. Zarur bo‘lsa raqam va qisqartmalarni ovoz uchun yozuvda so‘z bilan oching. Subtitr matnini alohida saqlang. Gap uzun kelsa tabiiy to‘xtashda ajrating yoki kadrni uzaytiring. Bir xil yarim soniyali pauzani har suhbatga majburlamang.

## Rolga ovoz tanlash

O‘zbekcha aktyor ovozining yagona manbasi NeuronAI. Avval aynan shu matn va rolga tegishli saqlangan NeuronAI yozuvi borligini tekshir. Eski lokal sintezli dublyajni, hatto tayyor miks ichida bo‘lsa ham, qayta ishlatma. Ovozsiz video va alohida musiqa hamda effektlar trekidan boshla. NeuronAI ishlamasa, boshqa TTS ga o‘tma.

Katalogni tekshirish va tayyor ish holatini ko‘rish sintezdan alohida. Yangi ovoz kredit sarflashi mumkin. Faqat buyurtma qilingan dublyaj uchun joriy tarif va foydalanuvchi belgilagan xarajat chegarasini hisobga ol. Bepul vizual kvota nutqqa tatbiq etilmaydi. Ovozga ruxsat yoki mablag‘ yetishmasa, shu qismni kutishga qoldir va qolgan montajni davom ettir.

1. NeuronAI ulagichidagi `list_voices` orqali `language=uz`, `type=stock` ro‘yxatini tekshir. Har rolga ajralib turadigan tembr tanla, o‘sha qahramonning `voice_id` qiymatini barcha sahnalarda saqla. Misol uchun Humo va Zulmat qiroli. Faqat joriy NeuronAI katalogida mavjud ovozlarni tanla.
2. Asl replika yoz. Tahdid, javob va burilish uchun qisqa og‘zaki gaplar ishlat. Har bir ovozga o‘z fe’l-atvorini ber. `text_to_dialogue` orqali bitta WAV, qaytgan `turns` va matnlarni saqla. Sinov qiymatlari `quality=high`, `language=uz`, `format=wav`, `gap_ms=500`. Faqat vositada ko‘rsatilgan emotsiya teglarini ishlat. Bitta ovoz uchun `text_to_speech` ham mos. Navbatdagi so‘rov bo‘lsa mavjud ish holatini tekshir. Bir xil muvaffaqiyatli pulli so‘rovni takrorlama.
3. Vaqtinchalik audio havolasidan yoki xizmat bergan resursdan WAV faylini ish papkasiga ol. Tokenli havolani paketga qo‘shma. Ovozni tingla. Audio tushunish mavjud bo‘lsa WAV ni to‘g‘ridan-to‘g‘ri tingla va ohang, hansirash, nafas hamda pauza rolga mosligini ayt. Til, talaffuz, kutilmagan nafas yoki bo‘sh pauzani tekshir. Har gal yangi sintez natijasidagi soniyalardan foydalan.
4. Agar `text_to_speech` natijasida `job_id` qaytsa, ko‘rsatilgan muddatdan keyin `get_speech` bilan tekshir. Bir xil so‘rovni qayta yuborma. Nafas, undov va baqiriqni o‘sha rolning ovozida alohida navbatga qo‘y. Joriy vosita qo‘llasa, hansirash uchun `[sigh]`, hayrat uchun `[surprise-ah]`ni sinab ko‘r. Ijroni tinglab harakatga mos qismini ol. Og‘iz ochilishiga undovni, kuch ishlatishga nafas chiqishini, qaytishga hansirashni mosla.

## Lab animatsiyasi

1. NeuronAI qaytargan `turns` ichidagi `start_s`, `end_s` va `voice_id` ni asl WAV bilan saqlang. Bu chegaralar gapga tegishli. Bo‘g‘inlarni tinglab, lablar uchrashishi, ovoz chiqishi, urg‘u va bo‘shashish vaqtlarini alohida toping. Ixtiyoriy pullik transkripsiya faqat so‘ralganda matn va segmentlarni tekshirishga yordam beradi.
2. Rejadagi ko‘rinadigan og‘izga shu vaqtlar asosida `mouth` shakllarini kiriting. «Borma» uchun yopilish, ochilib dumaloqlashish, «m» da yana yopilish, «a» da ochilish va bo‘shashishni kuzating. Tovushlar bir-biriga o‘tadi. Har harfga alohida poza berish jag‘ni titratadi. Og‘izni soya, effekt, old fondagi buyum yoki kesim bilan berkitmang. Yonidagi odamga sukutdagi tabiiy reaksiya bering.
3. Tayyor klipda yuzni [kadrlar bo‘yicha solishtiring](qiyofa.md). Faqat vaqt siljigan bo‘lsa [mahalliy sinxronlash](lab.md) orqali avval audio joyini tuzating. Visema, ya’ni ko‘rinadigan og‘iz shakli mutlaqo boshqa bo‘lsa, audio surilishi yordam bermaydi. Mavjud mos dubldan foydalaning yoki aynan shu replikani qayta animatsiya qilishni baholang.
4. Tashqi ishlovga ruxsat bo‘lsa [Higgsfield Intone](https://higgsfield.ai/creator-hub/help-center/tools/how-do-i-use-intone) uchun bitta uzluksiz planni tanlang. Bitta ko‘rinadigan so‘zlovchi, barqaror yuz, toza yakka ovoz kerak. Kesimli duelni yoki ikki ovozli umumiy miksni yubormang. Boshqa personaj gapirmasin. Model katalogidagi `intone` uchun `models_get` bilan joriy talablarni, `estimate_video_cost` bilan sarfni tekshiring. Foydalanuvchining media uzatish va xarajatga ruxsati qamrab olgan bo‘lsa ishlating.
5. Video rejimida `video` uchun bitta klip va `audio_references` uchun bitta NeuronAI yozuvi tanlang. Alohida avatar yoki manzara tasviri qo‘shmang. Tekshirilgan variantda ikkala kirish ham 2–30 soniya. Chiqish vaqti audio bo‘yicha yuqoriga yaxlitlanadi, kamida 4 soniya. Qisqa replika sig‘masa boshqa yo‘lni tanlang. Yetishmayotgan vaqtni soxta og‘iz harakati bilan to‘ldirmang.
6. Xizmat asl tovushni almashtiradi. Natijada yuz belgilari, tish, iyak, ko‘z, siluet, o‘q va haqiqiy davomiylikni qaytadan tekshiring. Kerakli parchani loyiha fps iga moslab joylang. Dialogni ikki qavat qo‘ymang. Muhit va effektlarni alohida trekdan qaytaring. Yakuniy MP4 da tinglab, qayta o‘lchang. O‘zbekcha talaffuz va og‘iz mosligini kuzatmasdan tasdiqlamang.

## Mahalliy ishlov

Python 3.10+, NumPy, SciPy, SoundFile, FFmpeg va ffprobe kerak. FFmpeg va ffprobe joylashuvi PATH orqali, yoki `FFMPEG` va `FFPROBE` muhit o‘zgaruvchilari orqali beriladi. ASS kerak bo‘lsa FFmpeg ichida libass, MP4 uchun libx264 va AAC borligini tekshir. Kodni skill ildizidan chaqirganda yangi loyiha uchun alohida ish papkasini ko‘rsat.

Namuna uchun ikki replikali `dub.json` quyidagicha ko‘rinadi. Kiritish vaqtlari umumiy WAV ichidagi chegaralar, `at` esa rolik ichidagi yangi vaqt. Barcha vaqtlar soniyalarda.

```json
{
  "provider": "NeuronAI",
  "duration": 6,
  "lines": [
    {"voice_id":"zulmat-qiroli","text":"Bitta zarba. Va sen yo‘qsan.","start_s":0,"end_s":2.361,"at":0.22,"trim_in":0.155,"profile":"mask","semitones":-1.25},
    {"voice_id":"humo","text":"Unda... urinib ko‘r!","start_s":2.861,"end_s":4.358,"at":2.59,"profile":"spark","semitones":-0.75}
  ]
}
```

```text
python scripts/dub.py voices.wav dub.json work/dub
python scripts/gold.py work/dub/dialogue.srt gold.ass
python scripts/finish.py edit.mp4 work/dub/dub.wav score.wav result.mp4 --ass gold.ass --bed-db -0.9
```

- `profile` qiymatlari `mask` (past chastotali qatlam), `spark` (qisqa keng aks sado) va `clean` (quruq ovoz). Tembrni avval yarim yoki bir yarim ton atrofida sinab ko‘r. Baland ovozni yana ko‘tarish shart emas. `tempo` odatda 1.0. `wet` va `delay` aks sado ulushini, `db` faol nutqning ishlovdan oldingi nisbiy balandligini boshqaradi. `trim_in` hamda `trim_out` faqat eshitib tekshirilgan ortiqcha qism uchun. `hold` subtitrning oxirgi qo‘shimcha soniyalarini belgilaydi.
- `dub.wav`, `timing.json`, `dialogue.srt` chiqadi. Vaqtni belgilashda ovoz amplitudasi ishlatiladi. Bu nutqni tanish tizimi emas. Bo‘g‘in, hissiy undov va oxirgi undoshni quloq bilan tasdiqla. Matnni tabiiy pauzadan bo‘l. Telegram yoki Shorts uchun telefon o‘lchamida tekshir.
- Oltinrang namuna uchun 1080×1920 da Arial Bold 74, #FFD54F, 6 px qora kontur, pastdan 332 px masofa. `--ass` berilmasa matn ekranga yozilmaydi. SRT oddiy matn va vaqtni saqlaydi. ASS faylini FFmpeg bilan ishlaganda shrift mavjudligini tekshir.
- `edit.mp4` tasvir manbasi, uning ichki audiosi ishlatilmaydi. `score.wav` musiqa, effekt va muhitning stereo aralashmasi. Ikkala WAV ham video bilan bir xil uzunlikda bo‘lsin. Zarba boshini kontakti bilan, yorilgan bo‘laklar jarangini biroz keyin joyla. Gap paytida fon avtomatik pasayadi. Yangi nom bilan chiqar. Avvalgi natija ustiga yozilmaydi.
- Eksport ikki bosqichli ovoz me’yorlashdan foydalanadi. −15 LUFS va −1.8 dBTP montaj uchun mo‘ljal. Skript dekodlash, ikki oqim uzunligi va yakuniy ovoz metrikalarini tekshiradi. Yakunda ochib eshitish va kadr ko‘rish ham zarur.
