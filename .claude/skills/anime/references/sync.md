# Anime videosida tasvir va ovoz sinxronligi

Format va davomiylikni eng so‘nggi buyurtmadan oling. Masalan, 1080p tanlanganda 16:9 filmga 1920×1080, 9:16 Shorts uchun 1080×1920. Qoralamani o‘zboshimchalik bilan kattalashtirmang. Reja va haqiqiy eksportni alohida saqlang.

Kadr tahliliga NumPy, kontakt jadvaliga qo‘shimcha ravishda OpenCV yoki Pillow kerak. FFmpeg va FFprobe PATH da bo‘lmasa, mavjud fayllarni tekshirib, shu jarayon uchun yo‘lni kiriting. Bu kompyuterdagi PowerShell misoli quyida.

```powershell
$env:FFMPEG = "C:\ffmpeg\bin\bin\ffmpeg.exe"
$env:FFPROBE = "C:\ffmpeg\bin\bin\ffprobe.exe"
```

## Prompt va ovoz

- Avval qahramonlarni chap va o‘ngga joylang. Kiyim, rang, tana, qarash, makon va rekvizitni bir xil saqlang. O‘zbek muhiti uchun aniq mahalliy detal tanlang. Dastlabki detalni finalda qaytaring. Kuchni tayanch oyoq, og‘irlik almashishi, kontakt va qaytish orqali ko‘rsating. Chaqnash tegish nuqtasini yashirmasin.
- NeuronAI replikalarini aktyorlar bo‘yicha tinglang. Asl talaffuz, savol ohangi, undosh oxiri, pauza, nafas va kulgi vaqtini tekshiring. Yozuv sig‘masa avval kadr uzunligini moslang. Nutqni shoshirib qo‘ymang. Faqat katalog tekshirilgan bo‘lsa ovozni tingladim demang.
- Masalan, 20 soniyalik sahnada 0–4 xavf, 4–7.5 javob, 7.5–12 blok va zarba, 12–16 oqibat, 16–20 hazil. Zarba oldidan qisqa jimlik, kontaktda quruq tovush, keyin past chastota va atrof aksini qo‘shing. Dialog va effektlarni alohida 48 kHz WAV saqlang. To‘liq miksni quloqchin va mono nusxada eshiting.

## Avtomatik montaj

Tayyor kliplarni avval ko‘ring. [Vaqt rejasi](vaqt.md)dan olingan `cues.json` ichida `studio.shots` bo‘lsin. Plan boshiga mos keladigan birinchi kadrni toping. Ko‘rinish, nigoh, qo‘l va buyum holati kesimning ikkala tomonida bir-biriga ulansin. Dastlabki muhit, musiqa va effektlarni saqlang. Skript ovozsiz tasvir chiqaradi.

Har bir plan uchun `clips.json` ga tartib bilan bitta satr yozing. Manba yo‘li shu fayl joylashgan papkadan boshlanadi. `in_frame` noldan sanaladi. Bitta manbani bir necha marta ishlatish mumkin. Quyidagi qiymatlar uch planli montaj uchun misol.

```json
{"clips":[{"file":"01.mp4","in_frame":4},{"file":"02.mp4","in_frame":0},{"file":"01.mp4","in_frame":36}]}
```

```text
python -B scripts/assemble.py work/cues.json work/clips.json work/edit.mp4
```

Manbalar o‘zgarmas fps, bir xil o‘lcham, to‘g‘ri yo‘nalish va rejalangan ekrandagi nisbatga ega bo‘lsin. Har kesim umumiy vaqtdan eng yaqin kadrga olinadi. Yetarli kadr bo‘lmasa boshqa mos parchani tanlang yoki rejani yangilang. Har kesimdan avvalgi va keyingi ikki kadrni tekshiring. Yangi montajda lab va kontaktlarni qayta o‘lchang. Dialog bo‘lsa [lab vaqtini moslang](lab.md). Bir xil davomiylikdagi `dub.wav` va muhit, musiqa, effektlar aralashmasi `score.wav` ni `finish.py` ga bering. Faqat effektli klipda yangi nutq qo‘shmang.

## Tayyor tasvir bilan tekshirish

1. FFprobe orqali o‘lcham, kadr tezligi, davomiylik va PTS ni tekshiring. Kadr tezligi o‘zgaruvchan bo‘lsa montaj uchun bir xil tezlikka keltiring. Gorizontal klipni vertikalga kesmang. Nisbat mos kelmasa mazmunni saqlab sig‘diring yoki qayta kadr tanlang.
2. Haqiqiy kontaktlarni kadrma-kadr belgilang. Promptdagi vaqtlar faqat mo‘ljal. Masalan, 24 fps da 7.50, 9.50, 11.75 va 14.25 soniyalar 180,228,282,342 kadrlarga to‘g‘ri keladi. Boshqa fps da qayta hisoblang.
3. Namuna buyruqlari

   ```text
   python scripts/finish.py edit.mp4 voice.wav fx.wav final.mp4
   python scripts/impact_review.py final.mp4 proof --clock 24 --hits 180,228,282,342 --width 256
   python scripts/check_cut.py final.mp4 --fps 24 --frames 480 --ratio 16:9 --seconds 20 --report qa.json
   ```

4. Video tushunish mavjud bo‘lsa avval final MP4 ni to‘liq ko‘rib chiqing. Zarba oldidagi jimlik, tayanch oyoq, ekran yo‘nalishi va kiyim davomiyligini belgilang, so‘ng kontakt kadrlarini yuqoridagi skriptlar bilan raqam bo‘yicha tasdiqlang. Kontakt oldi va keyinidagi ikkitadan kadrni ko‘ring. Tovush cho‘qqisi boshqa effektga tegishli bo‘lishi mumkin. Quloq bilan ham tekshiring. Quruq kontakt bir kadrdan ko‘proq siljisa effektni joyiga qaytaring va qayta eksport qiling. Og‘iz ko‘ringan planlarda gap boshini tekshiring. Video hali yaratilmagan bo‘lsa ovozni vaqt bo‘yicha sinov deb belgilang.

5. Kutilgan davomiylik va ekranda ko‘rinadigan nisbatni buyurtmadan oling. Masalan, 15 soniyalik vertikal rolikda --seconds 15 --ratio 9:16 ishlating. Skript piksel nisbatini ham hisobga oladi. Faqat ataylab ovozsiz video uchun --allow-silent qo‘shing. Effekti bor, lekin dialogsiz video uchun ham ovozni tekshiring. Ovoz mavjudligi aktyor ovozi to‘g‘ri ekanini isbotlamaydi.
6. Rejadagi hits va haqiqiy kontaktlar ro‘yxatini alohida saqlang. FFprobe kadr tezligi va vaqtni beradi, voqeani tasvirni ko‘rib aniqlang. Kadrni tahlil qilishda ataylab qo‘yilgan pauza yoki ushlab turilgan pozani haqiqiy qotishdan ajrating. Bir kadrdan ko‘proq kechikkan effektni tuzatgach, yangi MP4 ni qayta tekshiring.

## Reja va ko‘ringan zarbalarni solishtirish

8 soniyalik sahnada H1 zarbasi 2500 ms, H2 esa 5500 ms ga rejalangan bo‘lsin. `cues.json` ni saqlang. Kadr tezligi o‘zgarmaydigan yakuniy videoni ko‘rib, `observed.json` ga haqiqiy fps, jami kadrlar soni va har bir kontakt ilk ko‘ringan kadrni yozing. Sanash noldan boshlanadi. Kasr tezlikni `"30000/1001"` shaklida bering. Quyidagi sonlar sinov uchun. Ularni haqiqiy kuzatuv o‘rnida ishlatmang.

```json
{"fps":"24","frames":192,"hits":{"H1":61,"H2":132}}
```

```text
python scripts/compare_hits.py cues.json observed.json --out comparison.json
python scripts/impact_review.py final.mp4 proof --clock 24 --hits 61,132 --width 256
```

Ko‘rinmagan zarba uchun `null` yozing yoki ID ni tushirib qoldiring. Qo‘shimcha kontaktga yangi ID bering. Ikkinchi buyruqda `review_args` qaytargan qiymatlarni ishlating. Hech qanday kontakt bo‘lmasa ikkinchi buyruqni o‘tkazib yuboring.

`delta_frames` rejadagi vaqtga eng yaqin kadrdan, `delta_ms` esa rejadagi aniq vaqtdan farqni ko‘rsatadi. Musbat qiymat kechikishni bildiradi. Misolda H1 bir kadrga kechikkan, H2 o‘z vaqtida.

- `0` — barcha zarbalar bir kadr aniqligida mos.
- `1` — bir kadrdan katta og‘ish, tushib qolgan yoki qo‘shimcha zarba, ketma-ketlik o‘zgarishi yoki bir kadrga tushgan kontaktlar bor. `issues` bo‘limini tekshiring.
- `2` — ma’lumot yoki fayl xatosi. Hisobot uchun yangi fayl nomini tanlang.
