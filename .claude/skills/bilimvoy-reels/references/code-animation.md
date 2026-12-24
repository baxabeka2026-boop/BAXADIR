# Kodli animatsiya va render

## Vositalarni tanlash

- Ish boshida Node.js’ning qo‘llab-quvvatlanadigan LTS tarmog‘i hamda TypeScript, React va Remotion’ning amaldagi barqaror relizlari mosligini tekshir. Ishlayotgan loyiha lock faylini saqla. Yangi kompozitsiyada aniq versiyalarni mahkamla va Remotion paketlarini bitta versiyaga tekisla. [Node.js relizlari](https://nodejs.org/en/about/previous-releases) · [TypeScript](https://www.typescriptlang.org/download/) · [React](https://react.dev/versions) · [Remotion](https://www.remotion.dev/docs/upgrading)
- 2.5D personaj va izoh grafikasi uchun Remotion’dagi CSS/SVG qatlamlari mos. Savolga fazodagi aylanish, hajm, ichki mexanizm, tutashuv yoki chuqurlik javob bersa, asosiy dalil kadrini geometriyasi, materiali, chirog‘i va kamerasi bor 3D sahnada qur. Qisqa matn va o‘lchovlarni ustki 2D qatlamda saqla.
- TypeScript va Remotion kompozitsiyasiga Three.js sahnasini `@remotion/three` dagi `ThreeCanvas` orqali ulash mumkin. `three`, React va `@react-three/fiber` paketlarining `peerDependencies` mosligini tekshir. `ThreeCanvas` o‘lchamini `useVideoConfig()` dan ol va obyekt holatini `useCurrentFrame()` bilan boshqar. [Remotion ThreeCanvas](https://www.remotion.dev/docs/three-canvas) · [React Three Fiber](https://r3f.docs.pmnd.rs/getting-started/installation)

## Fizik dalil uchun 3D sahna

1. Obyekt qaysi detalidan tanilishini va tomoshabin o‘zgarishni nimadan payqashini belgilab ol. Yaqin planda hajmni material va yon yorug‘lik bilan och. Chuqurlikni ko‘rsatish uchun tayanch, kontakt soyasi yoki yonidagi tanish o‘lchovdan foydalan. Muhim iz va buyum telefon o‘lchamida ham ajralib tursin. Rangli tekstura va normal yoki roughness xaritasiga sahnaga mos rang boshqaruvini qo‘llagin. [Three.js materiallari](https://threejs.org/docs/pages/MeshStandardMaterial.html) · [Rang boshqaruvi](https://threejs.org/manual/pages/color-management.html)
2. Fazodagi harakatni avval harakatga eng qulay rakursda ko‘rsat. Aylanishni yaqin uch chorak rakursda, yon og‘ishni sobit tepaki kamerada, balandlik o‘zgarishini yon rakursda ko‘rsatish mumkin. Taqqoslashda kamera holati, proyeksiyasi, vaqt shkalasi, joy belgilari va buyum masshtabi bir xil bo‘lsin. Dalil ochilgandan keyin kinokamera bilan uning ichiga kirish mumkin.
3. Harakatchan buyum, uning iz chizig‘i va yo‘nalish strelkalari bitta 3D holat ma’lumotidan chiqsin. Modellashda koordinata o‘qlari, birliklar, boshlang‘ich sharoit va o‘zgartiriladigan qiymatni yoz. Zarur bo‘lsa, simulyatsiyani oldindan hisobla va kadrga mos namunani ol. Sxematik oqimga yoki shartli o‘lchovga `Model` deb belgi qo‘y.

## 3D animatsion film sifati

- Buyum va personajni avval asosiy rakurslardan silueti orqali taniladigan qilib qur. Katta shakllarni va nisbatlarni aniqlab ol, keyin qirralarga yorug‘lik iladigan yumaloqlik, yuzaga esa yirik planda o‘qiladigan faktura ber. 2.5D stikerda ham qirra qalinligi, yon rangi va kontakt soyasi bir xil yorug‘lik yo‘nalishiga bo‘ysunsin.
- Materiallar bir qarashda farqlansin. Masalan, nam xamir yon nurda yumshoq yaltiraydi, loy tarqoq soya beradi, qizarayotgan nonning qirrasi va po‘sti asta o‘zgaradi. Asosiy yorug‘lik hajmni ochsin, to‘ldiruvchi nur soyadagi dalilni saqlasin. Orqa nur siluetni fondan ajratishga yordam bersa qo‘sh.
- Harakatga tayyorgarlik, asosiy amal va undan keyingi reaksiya uchun alohida poza ber. Nigoh va tana harakati tomoshabinni muhim detalga olib borsin. Qo‘l yoki asbob buyumga tegadigan kadrda geometriya va kontakt soyasini yaqin rakursda tekshir. Egiladigan buyum bosimni olsin va kuch ketgach materialiga mos qaytsin.
- Rakurs almashganda buyumning tanish belgisi, sirt holati va harakat yo‘nalishi davom etsin. Umumiy kadr fazoni tushuntirsin, yon yoki kesim kadr tutashuvni ochsin, makro kadr material o‘zgarishini ko‘rsatsin. Bir rakurs uzoq turadigan joyda tomoshabin qaysi o‘zgarishni kuzatishini belgilab qo‘y.
- Telefon o‘lchamida birinchi uch soniya, kontakt, o‘zgarishning boshi va natijasi hamda yakunni tekshir. Video eksportidan olingan kadrlarda obyekt tanilishi, muhim sirtlar ajralishi, qo‘l va rekvizit tutashishi, matn ostida dalil ko‘rinishi va rakurslar orasidagi uzluksizlikni ko‘r.

### Misol · futbol to‘pining burilishi

- 3D shar sirtidagi panellar, choklar yoki bitta belgili panel aylanishni ko‘rsatsin. Belgini geometriya yoki UV teksturaga bog‘la. Aylanish o‘qi va burchagini kadrdan hisoblab, to‘pning quaternion holatiga tatbiq et. Tez aylangan panel o‘qilishi uchun dalil kadrini qisqa sekinlashtirish mumkin. [Three.js Quaternion](https://threejs.org/docs/pages/Quaternion.html)
- Aylanmaydigan va aylanadigan zarbani bitta start nuqtasi, bir xil boshlang‘ich tezlik vektori, maydon chiziqlari va sobit tepaki kamera bilan solishtir. Yo‘l izlari haqiqiy model nuqtalaridan chiqsin. Yon og‘ish tepada, balandlik va gravitatsiya zarur bo‘lsa yon planda ko‘rinsin.
- Yaqin planda aylanish o‘qini, havo oqimi yo‘nalishini va yon kuchni bir-biridan aniq ajrat. Soddalashtirilgan Magnus modelida yon kuch yo‘nalishi `ω × v_rel` bilan mos tursin, bunda `v_rel` — to‘pning havoga nisbatan tezligi. Aylanish yo‘nalishini teskariga aylantirib, kuch va yon og‘ish belgilari modelda birga almashishini tekshir. [NASA · Futbol to‘piga ta’sir qiladigan kuchlar](https://www.grc.nasa.gov/www/K-12/airplane/socforce.html)

## Bir vaqt chizig‘i

1. Har sahnaga aniq boshlanish va tugash kadri, ovozdan o‘lchangan urg‘u, ko‘rinadigan o‘zgarish va keyingi sahnaga o‘tadigan tayanch obyektni yoz. Bir xil vaqt jadvali animatsiya, shkala yozuvi, subtitr va effektlarni boshqarsin. `Sequence` ichida `useCurrentFrame()` sahnaga nisbatan hisoblanadi. Global vaqtga bog‘langan grafik yoki audio uchun sahna boshlanishini hisobga ol. [Sequence](https://www.remotion.dev/docs/sequence) · [useCurrentFrame](https://www.remotion.dev/docs/use-current-frame)
2. Avval ko‘rinish va mazmun holatini ajrat. Masalan, liftning holati tezlanish, tezlik va tarozi ko‘rsatkichini belgilaydi. Kamera, yorug‘lik va personaj reaksiyasi shu holatni ko‘rsatadi. Raqamni bezak animatsiyasiga bog‘lab yuborma. Diagramma va qiymat tegishli birlikda bitta ma’lumotdan hisoblansin.
3. Animatsiyani joriy kadrdan deterministik hisobla. Personaj pozasiga yumshoq `spring`, kamera va rekvizitga kadrlar oralig‘idagi `interpolate`, chiziq yoki trayektoriyaga ohista ochiladigan SVG chiziq mos keladi. Kamera o‘tishida asosiy obyektning ekrandagi joyi va yo‘nalishini tekshir. Dalil o‘qiladigan joyda kamera harakatini kamaytir. [spring](https://www.remotion.dev/docs/spring) · [interpolate](https://www.remotion.dev/docs/interpolate) · [evolvePath](https://www.remotion.dev/docs/paths/evolve-path)
4. Kadr sahnalashtirilgan model bo‘lsa, shuni ko‘rsat. Qahramon gapidagi urg‘uni mos vizualga bog‘la. Masalan, «tezlanganda» so‘zida ko‘tarilish yo‘nalishi ochiladi va tarozi soni o‘zgaradi. «Bir maromda» iborasida lift harakatda qoladi, tarozi esa boshlang‘ich qiymatiga qaytadi. Tezlik va tezlanishdagi farq rasmdan ham anglashilsin.

## Tabiiy qirralar va toza render

### Shakl va qirra profili

1. Asosiy obyekt uchun uch joyni belgilab ol: tashqi siluet, ikki sirt tutashadigan qirra va materialning mayda fakturasi. Siluet va haqiqiy tutashuvni geometriyada qur. Mayda g‘ovak, yog‘och tolasi yoki metall izini material xaritalarida ber. Obyektning eng yaqin kadri detal darajasini belgilasin.
2. Qirra radiusi obyekt o‘lchami va ishlab chiqarilishiga mos bo‘lsin. Bir buyumning hamma chetiga bir xil yumaloqlik berish shart emas. Masalan, nonning gardishi keng, biroz assimetrik va yumshoq. Chekich izi kichik, chuqurligi aniq. Eshikning metall chetida tor va bir tekis radius bo‘ladi. Matoda qalinlik, bukilish va chokning o‘zi konturga ta’sir qiladi. Tish, pichoq tig‘i yoki ataylab o‘tkir kesimning profilini saqla.
3. Qirra o‘tishini kenglik, profil va segment bo‘yicha alohida sozla. Sinovda yaqin kadrdagi egri siluet yassi bo‘laklarga bo‘linsa, egrilik yoki faska segmentlarini aynan o‘sha qismda ko‘paytir. Uch qirra tutashgan joyda o‘zaro kesishish, ichkariga botgan iz va tor yuzning yo‘qolishini tekshir. Katta yassi sirt tekis yorishsin, yumaloqlik bo‘ylab sirt normali ravon o‘zgarsin. Yassi sirt to‘lqin bo‘lib yorishsa, normal va qirra topologiyasini tekshir. [Blender Bevel Edges](https://docs.blender.org/manual/en/4.3/modeling/meshes/editing/edge/bevel.html)
4. Blender’da qattiq buyumning kerakli chetlariga `Bevel` tanla va tutashuvlari to‘qnashmasligini tekshir. Silliq va yassi sirt yoritilishi bir-biriga ta’sir qilsa, `Harden Normals` yoki mos normal sozlamasini sinab ko‘r. Three.js’da ekstrudlangan shaklda `curveSegments` kontur egriligini, `bevelSegments` qirra kesimini boshqaradi. Organik shaklda siluet bo‘ylab yetarli kesimlar bo‘lgan mesh ishlat. Asosiy detal deformatsiyalansa, egilish va kontakt holatidagi qirrani ham tekshir. [Three.js ExtrudeGeometry](https://threejs.org/docs/pages/ExtrudeGeometry.html)

### Yorug‘lik, faktura va render

1. Yon tomondan keladigan yumshoq yorug‘lik bilan qirrani ko‘r. Kamera harakatida yorug‘ tasma uzilmasdan siljisin, buyumning yassi yuzi va yon tomoni ajralsin. Metall, loy va xamir bir xil plastik yaltiroq ko‘rinishga kelib qolsa, sirtning roughness qiymati, yorug‘lik manbasi kattaligi va aks ettirishni mosla. Obyekt boshqa sirtga tegadigan mahal kontakt soyasi aynan tutashuvda tursin. [Three.js MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html)
2. Teksturani asosiy makro kadrga mos aniqlikda ol. Kamera qiyalashganda mayda tola, panjara yoki g‘ovak titrasa, teksturaning kichik masshtabdagi filtrlashini tekshir. Three.js’da mipmap va zarur joyda qiya sirt uchun anizotrop filtrlashni sinab ko‘r. Subpiksel o‘lchamdagi keraksiz kontrastni kamaytir. Matn va vizual dalilning foydali nozik detallarini saqla. [Three.js Texture](https://threejs.org/docs/pages/Texture.html)
3. Yakuniy kamera, yoritish va kompozit bilan 1–2 soniyalik harakat sinovini chiqargin. Geometriya to‘g‘ri bo‘lib, diagonal kontur pikselli chiqsa, rendererga mos antialiasingni sinab ko‘r. Kerak bo‘lsa 3D lavhani 1,5 yoki 2 baravar o‘lchamda, masalan 1620 × 2880 yoki 2160 × 3840 da render qilib, sifatli filtr bilan 1080 × 1920 ga bir marta tushir. Matn va sxemalarni chiqish o‘lchamida kompozit qil. Qirra muammosi fokus yoki glowni haddan tashqari yumshatish bilan yopilib qolmasin. [Three.js RenderTarget](https://threejs.org/docs/pages/RenderTarget.html)

### Qabul tekshiruvi

Asosiy obyektning eng yaqin plani, yon rakursdagi konturi va tezroq harakatini alohida tekshir. Siqilmagan render va shu sozlamada kodlangan sinov MP4’dagi bir xil kadrni 100% o‘lchamda solishtir. Harakatni ham telefon o‘lchamida va odatiy tezlikda ko‘r. Muammo ko‘rinsa, tegishli bosqichni tuzat va o‘sha lavhani qayta chiqar. To‘liq videoda tekshirilgan kadrlarni yakuniy MP4’dan yana ko‘r.

| Belgisi | Tuzatish |
| --- | --- |
| Egri kontur yassi qirralarga bo‘lingan | Siluetning egri segmentlarini ko‘paytir yoki model profilini qayta qur. |
| Tekis yuza burchakdan burishib yoki qorayib qolgan | Qirrada normal, ingichka yuzlar va tutashuv topologiyasini tekshir. |
| Qirra bir necha kadrda chaqnaydi yoki diagonal zinapoyadek | Yorug‘lik va material kontrastini tekshir, keyin antialiasing yoki yuqori aniqlikdan tushirishni sinab ko‘r. |
| Juda yaqin ikki sirt titrab, navbatma-navbat ko‘rinadi | Ustma-ust yuzalarni ajrat yoki ortiqcha geometriyani olib tashla. |
| Faqat MP4’da yorug‘ qirra atrofi bloklanadi yoki rang yoyiladi | Yo‘qotishsiz masterdan qayta eksport qil va kodlash sifatini oshir. Muammo o‘sha kadrda tuzalganini tekshir. |

Qirra shakli, material va harakat birga o‘qilsa, eng yaqin kadrda kontakt toza ko‘rinsa va ketma-ket kadrlarda qirra titramasa, sahnani to‘liq renderga o‘tkaz.

## Render va tekshiruv

- Yangi sahnani avval telefon o‘lchamida tekshir. Birinchi uch soniyani ovozsiz ko‘r. Kesimning oldi va keyinida tayanch obyekt, harakat yo‘nalishi va fon makoni tushunarliligini tasdiqla. Raqam yoki shart yangilangan kadrda grafik va subtitrni alohida tekshir.
- 3D sinovini ishlatiladigan headless rendererda ham chiqar. Tekstura, shrift va modellar yuklangandan keyin kadrni ol. Aylanishdan oldingi kadrni, aylanish boshlangan joyni va yo‘nalishning eng aniq farqini render qil. Shu kadrlarni qayta va boshqa tartibda chiqarib, geometriya, tekstura va soyaning bir xil ko‘rinishini tekshir. [Remotion yuklashni kutish](https://www.remotion.dev/docs/delay-render) · [Kadrlar barqarorligi](https://www.remotion.dev/docs/flickering)
- Three.js sahnasida joriy Remotion versiyasiga mos `--gl` rejimini sinab ko‘r. Agar brauzer renderida tekstura, soya yoki murakkab sahna barqaror chiqmasa, 3D sahnani Blender’da bir xil FPS va o‘lchamdagi PNG ketma-ketligiga render qil. Masalan, `blender -b shot.blend -o //frames/shot_ -F PNG -a`. Kadr raqamlarini montaj vaqtiga bog‘la va shu tasvirlarni Remotion kompozitsiyasiga ol. [Remotion GL rejimlari](https://www.remotion.dev/docs/gl-options) · [Blender CLI](https://docs.blender.org/manual/en/5.0/advanced/command_line/arguments.html)
- TS kompilyatsiya tekshiruvidan o‘tkaz. Ochilish, birinchi dalil, eng muhim o‘zgarish va yakunni alohida kadrda tekshir. Keyin butun kompozitsiyani H.264/AAC MP4 ga render qil. Yakuniy faylda davomiylik, o‘lcham, kadr chastotasi va audio trekni `ffprobe` yoki Remotion CLI orqali tekshir. [Render CLI](https://www.remotion.dev/docs/cli/render) · [Remotion ffprobe](https://www.remotion.dev/docs/cli/ffprobe)
- Windows’da Webpack vaqtinchalik yo‘ldagi `!` belgisini rad etsa, jarayonning `TEMP` va `TMP` qiymatini loyiha ichidagi oddiy yoziladigan papkaga yo‘naltir. Remotion renderi kompozitsiya kadrlarini yozib, MP4 yig‘ishda uzilsa, chiqishdan kadrlar soni va tartibini tekshir, so‘ng ketma-ketlikni FFmpeg bilan yig‘. [Webpack loader sintaksisi](https://webpack.js.org/concepts/loaders/) · [Remotion render parametrlari](https://www.remotion.dev/docs/cli/render)
- Manba so‘ralsa, joyida ishlaydigan kirish fayli, `package.json`, lock fayl, mahalliy media, epizodning vaqt jadvali va render buyrug‘ini birga ber. Tasdiqlangan renderda qaysi kutubxona va versiya ishlatilganini yoz.
