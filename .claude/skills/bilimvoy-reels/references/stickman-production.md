# Bilimvoy uchun stickman animatsiyasi

## Referensdan sahnaga

- Qidiruv so‘ralgan bo‘lsa, avval berilgan iborani Instagram’da tekshir. Chiqqan kliplarni ko‘rinadigan tartibda ko‘r. Natija bo‘lmasa, mazmuni yaqin so‘rovni ishlat va asl so‘rov hamda muqobil natijani aniq qayd et. Tahlilda ko‘rilgan kadr, o‘qilgan post tavsifi va eshitilgan audioni farqla.
- Har bir klipdan montajga ko‘chiriladigan bitta usulni ol. Masalan, keng plandan rekvizitning yaqin planiga o‘tish, bir xil joydagi ikki reaksiyani solishtirish yoki syujet oxirida boshlang‘ich buyumni qaytarish. O‘ziga xos personaj, ssenariy, fon va harakatni shu epizod uchun yarat.
- Avval tomoshabin ko‘radigan harakatni top. Masalan, oshpaz sabzini yeb bo‘y o‘lchagichiga yopishadi, o‘lchagich esa o‘z joyiga qaytadi. Keyin fakt bu harakatni tushuntirsin. Bir kadrdagi o‘sish, oziq yoki sog‘liq tasviri sababiy ta’sirni manbadagidan kuchli ko‘rsatib yubormasin.
- Har sahnada personaj nimani xohlashi, qo‘li qaysi buyumga tegishi va reaksiya qanday o‘zgarishini storyboardga yoz. Fon, personaj va rekvizit alohida qatlamlarda harakatlansin. Kadrni o‘zgartirish uchun o‘sha sahnaning yirik rakursini, qo‘l harakatini yoki rekvizitni tanla. Yakunda ochilishdagi detalga yangicha ma’no ber.

## Kod va render

- Versiyalarni tanlash, kadr va ovoz vaqtini birlashtirish hamda render uchun [kodli animatsiya qo‘llanmasi](code-animation.md) bo‘yicha ishlagin.
- Kadrdan hisoblanadigan vektorli rig yarat. Qo‘l bo‘g‘imlari, tana og‘ishi, ko‘z qisishi va og‘iz harakati alohida boshqarilsin. Nutq uchun o‘lchangan ovoz vaqtini ishlat. Agar og‘iz ochilishini ovoz amplitudasi boshqarsa, shu usulni aniq nomla.
- `spring()` yoki cubic Bézier bilan pozalar orasini bog‘la. Zarur bo‘lsa `@remotion/paths` bilan o‘q yoki belgi chizig‘ini kerakli so‘z ustida och. Video sekinlatilganida ham qo‘lning rekvizitga tegishi, nigoh yo‘nalishi, kadrda bo‘sh joy va ekrandagi matn aniqligini tekshir. [Remotion spring](https://www.remotion.dev/docs/spring) · [Remotion Paths](https://www.remotion.dev/docs/paths)
- Kod so‘ralgan yoki kodli ish jarayoni topshirilayotgan bo‘lsa, kompozitsiya, taymlayn, haqiqiy audio, paket versiyalari va takroriy render buyrug‘i bilan ishlaydigan manba loyihasini topshir. MP4 chiqishi uchun birinchi va oxirgi kadr, razmer, davomiylik hamda audio yo‘lini tekshir.
