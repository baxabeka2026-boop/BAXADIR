# Lab harakatiga qarab dublyajni montaj qilish

`scripts/lip_fit.py` tayyor tasvirdan va asl NeuronAI WAV yozuvidan o‘lchangan juft belgilar bo‘yicha replikalarni joylashtiradi. U tasvirni o‘zgartirmaydi, og‘iz yoki fonemani avtomatik tanimaydi. Ovoz xizmatiga yangi so‘rov yubormaydi. [Ovoz yozish va mahalliy ishlov](ovoz.md) dagi Python, NumPy, SciPy, SoundFile va FFmpeg yetarli.

## Belgilarni o‘lchash

1. Montaj tugagan videoni ovozsiz ko‘ring. [Eksport tekshiruvi](sync.md) bo‘yicha haqiqiy kadr tezligi va uzunlikni oling. Tezlik o‘zgaruvchan bo‘lsa avval bir xil tezlikda eksport qiling va belgilarni yangidan o‘lchang. `fps` ga masalan `25` yoki `"30000/1001"` yozing. Skript videoni o‘qimaydi.
2. Gapirayotgan rolni aniqlang. Og‘iz ilk ochilgan, urg‘uli unli ko‘ringan va gap tugab lab yopilgan kadrlarni tekshiring. «B», «p», «m» paytida lablar tutashishi mumkin. «Bor!» so‘zida lab ochilishini «b» dan keyingi tovush chiqishiga moslang. Sezilarli pauzaning ikki tomonini alohida belgilang. Yuz berk yoki kadrdan tashqarida bo‘lsa taxminiy belgi qo‘ymang.
3. `video_ms` videoning birinchi kadridan boshlab o‘lchanadi. Kadrlar noldan sanaladi. `video_ms = kadr × 1000 / fps`. 25 fps da 16-, 41- va 66-kadrlar 640, 1640 va 2640 ms ga to‘g‘ri keladi. Kasrni saqlash mumkin.
4. Asl WAV ni sekinlashtirib tinglang va tovush to‘lqinidan xuddi shu hodisani toping. `audio_ms` **butun kesilmagan WAV boshidan** hisoblanadi. Replikaning boshlanish vaqtini undan ayirmang. Bo‘g‘in ichidagi bir tekis tovush yoki jimlik o‘rtasidan ko‘ra eshitiladigan aniq o‘tishni tanlang. Nafas va so‘nggi undoshni saqlang.

## Kirish va ishga tushirish

`dub.json` dagi `duration`, `start_s`, `end_s`, `trim_in`, `trim_out` va `at` **soniyalarda**. `start_s` va `end_s` asl WAV chegaralari. `at` kesilgan parcha videoda boshlanishi uchun dastlabki mo‘ljal. `anchors` ichidagi ikkala vaqt **millisoniyalarda**. Ikkala ustun ham qat’iy o‘sib borsin. Har bir `audio_ms` kesishdan qolgan parcha ichida bo‘lsin. `lines` ni yakuniy eshitilish tartibida bering.

Quyidagi besh soniyalik misolda birinchi replika ichidagi 2060 ms tasvirda 2000 ms egallaydi. Skript uni 1,03 marta tezlashtiradi. Ikkinchi bo‘lak mustaqil joylashgani uchun o‘rtadagi jimlikni o‘zgartirish mumkin. Uchinchi gap kadr ortidan eshitiladi. Ismlar, `voice_id` va sonlar misol uchun. O‘z yozuvingiz va o‘lchovlaringizni kiriting.

```json
{
  "provider": "NeuronAI",
  "duration": 5,
  "fps": 25,
  "lines": [
    {
      "role": "Lola", "voice_id": "lola", "text": "Buni menga ber.",
      "start_s": 0, "end_s": 2.4, "trim_in": 0.09, "trim_out": 0.03, "at": 0.12,
      "anchors": [
        {"audio_ms": 200, "video_ms": 640},
        {"audio_ms": 1230, "video_ms": 1640},
        {"audio_ms": 2260, "video_ms": 2640}
      ]
    },
    {
      "role": "Lola", "voice_id": "lola", "text": "Tez!",
      "start_s": 2.45, "end_s": 3.12, "at": 2.6,
      "anchors": [
        {"audio_ms": 2550, "video_ms": 2960},
        {"audio_ms": 3040, "video_ms": 3440}
      ]
    },
    {
      "role": "Murod", "voice_id": "murod", "text": "Mana!",
      "start_s": 3.3, "end_s": 4.2, "at": 3.85, "offscreen": true
    }
  ]
}
```

Skill ildizidan ishga tushiring. Har urinishda yangi chiqish papkasini tanlang.

```text
python scripts/lip_fit.py voices.wav dub.json work/lips
```

- Bitta belgi `at` ni siljitadi. `offset_only` sur’atni tekshirish uchun yana belgi kerakligini anglatadi. Uzoq gapda kamida bosh, o‘rta va oxirni o‘lchang.
- Ikki yoki undan ko‘p belgida skript avval replikani butunligicha suradi. Eng katta og‘ish yarim kadrdan oshsa, `tempo` ni 0,96–1,04 ichida tanlaydi. Har bo‘lakda bitta sur’at ishlatiladi. Ichki pauza boshqacha bo‘lsa, jim joyini eshitib tasdiqlang va misoldagidek ikki qatorga ajrating. Ikkalasiga ham bir xil rol va ovoz ID sini bering.
- `offscreen: true` bo‘lsa `anchors` ni tashlab keting. O‘sha qatorning `at` va `tempo` qiymatlari saqlanadi, lab mosligi baholanmaydi. `dub.py` ning profil, tembr va subtitr sozlamalari saqlanadi. Eski, belgisiz rejalar uchun oddiy `dub.py` ishlayveradi.

## Natijani o‘qish

Skript `dub.py` bilan haqiqiy stereo WAV chiqaradi. Har belgi atrofida asl va yangi ovoz kuchining o‘zgarishini 1 ms qadam bilan qiyoslaydi. Qidiruv hisoblangan joydan har ikki tomonga 32 ms. Umumiy siljish topilsa, replikani bir marta qayta joylashtirib, qayta eshittirish uchun WAV yaratadi va yana o‘lchaydi. Ishonchsiz joylar tekshiruvga qoladi.

- `work/lips/lip_report.json` da `index` noldan boshlanadi. `before_ms` dastlabki reja bo‘yicha farq, `predicted_ms` hisoblangan vaqt, `measured_ms` yangi WAV dan topilgan vaqt, `delta_ms` esa `measured_ms − video_ms`. Musbat son ovoz kechikkanini, manfiy son erta chiqqanini bildiradi. `correlation` tovush shakllarining o‘xshashligini ko‘rsatadi. `null` ishonchli o‘lchov yo‘qligini bildiradi.
- `0 / ok` — baholangan belgilar haqiqiy tezlikdagi bir kadr chegarasida. `work/lips/fitted.json` tuzatilgan reja, `dub.wav` 48 kHz stereo, `timing.json` faol nutq chegaralari, `dialogue.srt` subtitr vaqtlari. Asl fayllar saqlanadi.
- `1 / review` — ovoz chiqarildi. `over_one_frame` bo‘lsa belgini qayta o‘lchang. `uncertain_audio_match` bo‘lsa yaqinroq aniq tovush toping. Barcha rollar kadr ortida bo‘lsa ham shu holat chiqadi. `refinement_skipped` qo‘shimcha tuzatishni xavfsiz qo‘llab bo‘lmaganini bildiradi.
- `1 / blocked` — faqat hisobot chiqadi. Replikalar ustma-ust tushsa yoki chiqish vaqtidan oshsa, bo‘shliqni va kadr uzunligini tekshiring. `check_input_tempo` yoki `check_trim_pause_or_drift` bo‘lsa kesish chegarasini, pauza va tayanchlarni qayta ko‘ring. So‘zni kesmang. Zarur bo‘lsa planni uzaytirib, qayta o‘lchang.
- `2` — fayl, qiymat, dastur yoki chiqish yo‘li xatosi. Xabarni o‘qib tuzating.

Avval `work/lips/dub.wav` ni tasvir bilan tinglang. Keyin tasdiqlangan montajni yig‘ing.

```text
python scripts/finish.py edit.mp4 work/lips/dub.wav score.wav final.mp4
```

Yakuniy MP4 ni odatiy tezlikda va shubhali joylarda kadrma-kadr tekshiring. O‘lchov faqat belgilangan nuqtalarga tegishli. Miksdan keyingi siljish, noto‘g‘ri visema yoki boshqa personajning og‘iz harakatini ko‘rib va tinglab aniqlang.
