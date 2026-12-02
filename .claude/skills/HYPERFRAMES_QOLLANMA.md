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
