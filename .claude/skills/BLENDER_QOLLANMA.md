# Claude + Blender skillari: o'zbekcha qisqa qo'llanma

O'rnatilgan sana: 2026-12-26. Manba: foydalanuvchi yuborgan "5 ta skill" posti va "Taswir Community" prompti.

| # | Skill (papka) | Nima qiladi | Manba, litsenziya |
|---|---|---|---|
| 1 | `cinematic-blender-shots` | Kod bilan realistik shahar, landshaft, dron kadri: uylar, tuman, chiroqlar | Prithvi-Web/cinematic-city-blender, MIT |
| 2 | `procedural-blender-animation` + 9 ta `three-d-*` | Jonli harakat: rig, tana va qo'l harakati, modellash, yorug'lik, kamera, yakuniy tekshiruv | remi-kailli/blender-procedural-animation-skill, MIT |
| 3 | `astra-animation` | Kamera harakati, rang va yorug'lik, mahsulot roligi, ovoz miksi | systoai-design/astra-animation, MIT (Pragma filmi kadrlari bundan mustasno, shuning uchun repoga qo'yilmagan) |
| 4 | `anyone3d` | Yuz suratidan Blender'da tahrirlanadigan 3D bosh (tabassum, og'iz ochish) | CharlieDreemur/Anyone3D, MIT |
| 5 | `odysseus` (qisqa nomi "ody") | 5 110 ta uslub: prompt, video reja, qidiruv | shihaanhussain/odysseus 3.136.0, kod MIT, matn va rasmlar CC BY 4.0 |
| 6 | `uzbek-reel` | O'zbekcha 30-45 s multfilm Reel (komediya yoki qo'rqinchli) | Taswir Community promptidan tuzilgan |

## Bulutda Blender

blender.org bulutda yopiq, lekin Blender PyPI'da `bpy` nomi bilan bor (~430 MB, har yangi sessiyada qayta o'rnatiladi):

```bash
python3 -m pip install bpy scipy OpenImageIO
export BLENDER="$PWD/.claude/skills/_shared/scripts/blender" BLENDER_EXECUTABLE="$BLENDER" PATH="$PWD/.claude/skills/_shared/scripts:$PATH"
```

`_shared/scripts/blender` - `blender -b -P skript.py -- ...` buyruqlarini `bpy` orqali bajaradigan o'tkazgich.
`cinematic-blender-shots` teksturalari (`lib/textures.py`) bulutda bir necha daqiqa oladi; tugamasa, sirtlar qora chiqadi.
Videokarta yo'q: render protsessorda (Cycles CPU) ketadi, shuning uchun uzun yoki 4K video sekin bo'ladi.

## Tekshiruvda topilganlar

- Yashirin buyruq, kalit o'g'irlash yoki o'zi ishga tushadigan tarmoq so'rovi topilmadi.
- **Odysseus:** asl plugin 6 ta hook bilan keladi (har xabar, har buyruq va har javobda ishlaydi). Ular
  **o'rnatilmagan**, faqat skillning o'zi bor. Ishga tushganda GitHub'dan yangi versiya bor-yo'qligini tekshiradi;
  "miya"si `~/.odysseus` da, ya'ni bulutda sessiya tugagach o'chadi. YouTube'ga yuklash va statistikani o'qish
  skriptlari bor, ular faqat siz kalit bersangiz ishlaydi.
- **Anyone3D:** uchta yuz ifodasi varag'i uchun GPT Image kerak; Tripo va Meshy (3D bosh generatori) ixtiyoriy va
  pullik, rasm faqat siz rozi bo'lsangiz yuboriladi. Faqat o'zingizning yoki rozilik bergan odamning suratini ishlating.
- Foydalanuvchining doimiy qoidalari (CLAUDE.md, "avval matn, keyin video") bu skillardagi ko'rsatmalardan ustun.
