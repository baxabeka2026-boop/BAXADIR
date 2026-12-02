# Remotion: o'zbekcha qisqa qo'llanma

Manba: https://github.com/remotion-dev/remotion (packages/skills, versiya 4.0.548). React kodi bilan video yasash
frameworki. Litsenziya: `remotion-LICENSE.md` - jismoniy shaxslar va kichik kompaniyalar uchun bepul (tijoriy ham),
ma'lum hajmdagi kompaniyalarga pullik Company License kerak.

## O'rnatilgan 14 ta skill

| Skill | Nima qiladi |
|---|---|
| `remotion-best-practices` | Barcha Remotion skillari uchun yo'naltiruvchi (router) |
| `remotion-create` | Yangi Remotion video loyihasini yaratadi |
| `remotion-markup` | Kontent, animatsiya va effektlar bo'yicha eng yaxshi amaliyotlar |
| `remotion-captions` | Nutqni matnga o'girish, subtitrlarni ko'rsatish va animatsiya qilish |
| `remotion-elements` | Tayyor komponentlar: sarlavha, fon, grafik, subtitr uslublari |
| `remotion-interactivity` | Qatlamlarni Remotion Studio'da tahrirlanadigan qilib tuzish |
| `remotion-multimedia` | Mediabunny bilan audio/video fayllarni o'qish va qayta ishlash |
| `remotion-maps` | Xarita animatsiyalari (MapLibre, Mapbox, Cesium 3D) |
| `remotion-studio` | Videoni Studio'da oldindan ko'rish |
| `remotion-render` | MP4, rasm yoki OpenTimelineIO timeline sifatida eksport |
| `remotion-saas` | Remotion asosida ilova (SaaS) qurish |
| `remotion-docs` | Remotion hujjatlaridan qidirish |
| `remotion-license` | Litsenziya savollari va jamoa a'zolarini boshqarish |
| `remotion-upgrade` | Remotion va paketlarni yangilash |

## Tekshiruvda topilganlar

- Deyarli hammasi matnli qo'llanma (Markdown); bitta yordamchi skript (`prep-cesium-path.mjs`) faqat lokal fayl
  o'qiydi/yozadi. Hook yo'q.
- Ba'zi skillar ishlatilganda npm paket o'rnatishni taklif qiladi (`npx create-video`, `npm i mapbox-gl` va h.k.).
- Xarita texnikalari uchun o'z kalitingiz kerak (MapTiler, Mapbox, Google 3D Tiles) - `YOUR_API_KEY` o'rnida.
