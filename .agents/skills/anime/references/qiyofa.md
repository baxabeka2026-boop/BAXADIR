# Qiyofa va sahnani kadrlar bo‘yicha solishtirish

Anime video uchun berilgan surat, avatar yoki videoni avval to‘liq ko‘ring. Har personajga bitta `id` tanlang. Kuzatuvga manba nomi va kadr raqamini qo‘shing. Xira yoki to‘silgan belgini «ko‘rinmadi» deb yozing. Manba bo‘lmasa original dizayn tanlang, yangi qarorlarni kuzatuvdan ajrating.

## Mahalliy ko‘rik

Skill ildizidan Python 3.10+ va Pillow 9.1+ bilan ishlating. Video uchun FFmpeg va FFprobe ham kerak. Ular PATH da bo‘lmasa [yo‘llarni sozlang](sync.md). Fayl nomlari, raqamlar va hududlar misol uchun. Natijaga loyiha ichidan yangi papka tanlang.

```text
python -B scripts/cast_review.py old.png yon.png sahna.mp4 --frames 0,12,24 --out work/umumiy
python -B scripts/cast_review.py work/edit.mp4 --cues work/cues.json --out work/kesimlar
python -B scripts/cast_review.py old.png sahna.mp4 --frames 0,12,24 --box face=.2,.1,.6,.45 --box face@3=.4,.1,.8,.45 --box mouth@3=.52,.34,.67,.42 --box outfit=.1,.46,.9,.96 --out work/detal
```

- Avval `cast_review.jpg` ni ochib, kerakli hududlarni toping. Suratga bitta raqam beriladi. `--frames` har videoga bir xil tatbiq etiladi, kadrlar noldan sanaladi. Ko‘rsatilmasa 0-kadr olinadi. Uchinchi buyruqda 1-suratdan keyin 2, 3, 4-raqamlar videodagi 0, 12, 24-kadrlarga tegishli.
- Ikkinchi buyruq `--cues` bilan tayyor montajdan har soniya boshi, so‘nggi kadr, kesimning ikki tomoni, rakurs o‘zgarishi, zarba atrofidagi besh va og‘iz pozasi atrofidagi uch kadrni avtomatik tanlaydi. `cast_review.json` ichida `planned` reja bo‘yicha nimani izlashni ko‘rsatadi. Tasvirda boshqacha vaqt chiqsa `--frames` orqali haqiqiy kadrni toping. Reja va montajning fps hamda kadr sonlari mos bo‘lsin. Uzoq filmni sahnama-sahna tekshiring.
- `--box nom=chap,tepa,o‘ng,past` chegaralarini 0 dan 1 gacha bering. Chap tepa burchak (0,0), o‘ng past (1,1). `face@3` faqat 3-raqamdagi yuz hududini almashtiradi. `mouth@3` faqat shu kadrda og‘izni ajratadi. Ikki rolga `a_face` va `b_face`, makonga `scene` kabi nomlar qo‘ying. Hudud siljisa koordinatalarni moslang. Skript yuzni tanimaydi va obyektni avtomatik kuzatmaydi.
- `cast_review.json` dagi `rows` orqali manba, kadr, videodagi asl vaqt belgisi (`pts_seconds`), varaq va kesma chegaralarini toping. Uzun ro‘yxatda bir necha varaq chiqadi. Raqamli PNG va `003-mouth.png` kabi kesmalarni asl o‘lchamida oching. Kattalashtirish yo‘qolgan detalni tiklamaydi.

## Nimalarni saqlash kerak

| Obyekt | Tekshiriladigan belgilar |
| --- | --- |
| Odam va avatar | Old, uch chorak, yon va orqa ko‘rinishlarni imkon qadar bir xil bosh balandligida solishtiring. Ko‘z oralig‘i, iyak, soch ajrimi, yuz belgisi, bo‘y nisbati, yoqa, yeng va naqshlarni yozing. Chap va o‘ngni personajning o‘ziga nisbatan belgilang. Ko‘rinmagan tomonni akslantirib nusxalamang. |
| Jonivor yoki fantastik mavjudot | Tana va bosh nisbati, tumshuq, shox, qanot birikishi, panja va dumni sanab tekshiring. Bukilgan va yozilgan qanotda qaysi patlar ustma-ust tushishini kuzating. Burilishda og‘irlik qayerga tushadi? |
| Jang va buyumlar | Qurol uzunligini bilakka nisbatan, tutqichni qaysi qo‘l qanday ushlaganini, tayanch oyoq va raqib masofasini belgilang. Tegishdan oldin, tegishda va keyin shikast, egilish, siniq bo‘lak va egasi o‘zgarishini tekshiring. |
| Makon | Ufqqa, eshik yoki daraxtga nisbatan joylashuvni, yorug‘lik yo‘nalishini, soya va aksni solishtiring. Rang o‘zgarganda avval yoritish ta’sirini tekshiring. |

## Kuzatuvdan ijroga

[Rejada](vaqt.md) `actors[].look` ga uzoqdan o‘qiladigan siluet, kiyim va rangni, `identity` ga rakurs o‘zgarsa ham saqlanadigan yaqin belgilarni yozing. `motion` tana ritmini, `acting` esa qarorga olib keluvchi nigoh, nafas, mimika va imo-ishorani ifodalaydi. Masalan, original chopar uchun quyidagi to‘rt maydonni ishlatish mumkin.

```json
{
  "look": "Short courier in a slate coat with one long amber sash.",
  "identity": "Square chin, blunt fringe, crescent pin on her left collar.",
  "motion": "Plants the heel before turning. The sash trails the turn.",
  "acting": "Her eyes flick to the latch. She cuts her breath and tightens her grip."
}
```

O‘zgarishni tegishli `moves` yoki `action` ga kiriting. Masalan, qisqich uzilsa, uzilgan paytni ko‘rsating va keyingi planda yoqani ochiq qoldiring. Dialogda eshitilgan bo‘g‘inga lab va jag‘ni moslang, tinglovchining javobini nigoh yoki nafas orqali bering. Har ikki kesim yonidagi kadrlarni tayanch tasvir bilan qayta solishtiring. Ataylab cho‘zilgan tezkor poza tugagach qiyofa tiklanishini ko‘ring. Farqni rol, kadr, belgi va tuzatish bilan yozing. Tanlangan kadrlar orasidagi harakatni [videoni ko‘rib tekshiring](sync.md).
