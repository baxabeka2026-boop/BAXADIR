# HyperFrames: o'zbekcha qisqa qo'llanma

Manba: https://github.com/heygen-com/hyperframes (HeyGen, Apache 2.0). HTML, CSS, JS va animatsiyalardan MP4 video
yasaydigan ochiq framework. Node.js 22.19+ va ffmpeg kerak; CLI: `npx hyperframes`.

## O'rnatilgan 9 ta skill

| Skill | Nima qiladi |
|---|---|
| `/hyperframes` | Asosiy skill: kompozitsiya, subtitrlar, overlay, harakat, vertikal format qoidalari |
| `/hyperframes-cli` | CLI buyruqlari: init, preview, check, snapshot, render |
| `/hyperframes-registry` | Tayyor bloklar katalogi (sarlavhalar, grafiklar, xaritalar) |
| `/media-use` | Media: transkripsiya, kesish, ovoz (TTS), musiqa va effektlar qidirish |
| `/reverse-any-video` | Yoqqan videoni tahlil qilib, uning tuzilishida o'zingiznikini yasash |
| `/style-sampling` | YouTube seriyalari uchun 5 ta sinalgan uslub |
| `/slideshow` | Presenter rejimli slaydlar |
| `/figma` | Figma faylidan harakat (motion) |
| `/remotion-to-hyperframes` | Remotion loyihasini HyperFrames'ga ko'chirish |

## Tekshiruvda topilganlar (xavfsizlik)

- Skriptlar faqat siz chaqirganda ishlaydi; hook yo'q.
- Internetga chiqadigan joylar: HeyGen, Gemini, ElevenLabs ovoz API'lari (faqat o'z kalitingiz bo'lsa), Openverse va
  Freesound musiqa/effekt qidiruvi, xarita plitkalari, `npx hyperframes` paketini yuklash.
- Anonim foydalanish statistikasi (PostHog) yuboriladi; o'chirish: `npx hyperframes telemetry disable`.
- `~/.hyperframes/` papkasida sozlama fayli yaratadi.

## Qo'shimcha 13 ta skill

- Repo ichidagi 6 ta skill: `captions-overlay`, `changelog-video`, `cut-the-curve`, `motion-doctrine`,
  `oversized-cursor`, `seam-craft`.
- `registry/blocks/` dagi 7 ta blok-skill: `wireframe-portal-title`, `canopy-part-title`,
  `frost-sequence-camera-orbit`, `orbit-card`, `glass-shard-title`, `cuboid-carousel`, `code-slice-hero`.

## Community skillar - 8 ta (heygen-com/hyperframes-community-skills, Apache 2.0)

| Skill | Nima qiladi |
|---|---|
| `camera-3d-captions` | Gapirayotgan odam atrofida 3D fazoda aylanuvchi subtitrlar |
| `vox-explainer` | Vox uslubidagi kollaj tushuntirish videolari |
| `p5-paint-animation` | Qo'lda yozish va bo'yoq bilan chizilish animatsiyasi |
| `prod-by-claude` | Kod bilan jonli yoziladigan musiqa videolari |
| `session-story` | Bitta Claude sessiyangizni film qiladi |
| `day-in-my-life` | Claude Code tarixingizdan "bir kunim" filmi |
| `duo` | Yonma-yon ikki telefon mem-videosi |
| `x-posting-license` | Istalgan X profili uchun ID-karta video |

Diqqat: `session-story` va `day-in-my-life` sizning lokal Claude suhbatlaringizni (`~/.claude/projects`) o'qiydi -
hech narsa yuklanmaydi, lekin natijadagi fayllarda sizning so'zlaringiz bo'ladi, ularni ehtiyot bilan ulashing.
Ba'zilari birinchi ishlatishda `npm ci` (p5, puppeteer va Chrome) o'rnatadi.
