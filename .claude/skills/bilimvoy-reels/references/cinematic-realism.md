# Tabiiy 3D kino sahnasi

Bu yo‘riqnomani realistik 3D video ishlab chiqarishda och. Model qirralari, piksel sifati va eksport uchun [kodli animatsiya](code-animation.md), kesim ritmi uchun [kadr montaji](motion-pacing.md) bo‘yicha ishlagin.

## 1. Kamera oldida qaysi hodisa ro‘y beradi

1. Har sahna uchun bitta kuzatiladigan harakatni tanla. Masalan, bug‘langan derazaga qo‘l tegadi, yo‘l chirog‘i shishadan sirpanib o‘tadi yoki xamir devorga bosilganda cheti yassilanadi. Dalilni ko‘rish uchun uning oldingi holati, kontaktdagi o‘zgarishi va natijasi kerak. Soddalashtirilgan grafikni sxema sifatida belgilagin.
2. Joyning taxminiy o‘lchami, obyektning real masshtabi, asosiy yorug‘lik manbasi va voqea vaqtini sahna boshida belgilab ol. Yuz, kiyim, rekvizit, sirt namligi, shikast va harorat kabi hikoyada o‘zgaradigan tafsilotlarni sahna holatida saqla. Har yangi kamera shu holatni suratga olsin.
3. Storyboardga ko‘rinadigan hodisa, kamera balandligi va masofasi, fokusdagi detal, yorug‘likning sababi, oldingi kadrdan o‘tadigan belgi, hamda tovush tayanchini yoz. Avval asosiy sahnaning umumiy plani va eng yaqin dalil kadrini sinab ko‘r. Keyin o‘rtadagi rakurslarni to‘ldir.

## 2. Material hajmi va ishonarli yorug‘lik

- Qirrani material va kadrlardagi masshtabga mosla. Asosiy siluet va shaklni geometriya bilan qur. Katta egrilik, bukilish va kontakt izi yaqin kadrda shaklni o‘zgartirsin. Mayda tolalar, g‘ovaklar va chiziqlarni normal yoki bump xaritasida ber. Kadr chetida ham relyefi ko‘rinishi zarur bo‘lgan detalga geometriya yoki displacement ishlat.
- Rang, aks tarqalishi va relyefni alohida boshqar. Rang teksturasiga to‘g‘ri rang fazosini, roughness, normal va boshqa ma’lumot xaritalariga rang o‘zgartirmaydigan rejimni qo‘lla. Dazmollangan metall uchun bir yo‘nalishli mayda iz, nam xamir uchun yumshoq aks, mato uchun tola yo‘nalishi kabi materialga xos o‘zgarish qo‘sh. Tasdiqlangan o‘lcham va ko‘rinadigan xususiyatdan boshlagin. Shaffoflik, qatlamli yaltiroqlik yoki sirt osti sochilishini faqat kerakli materialda ishlat. [Three.js materiallari](https://threejs.org/manual/pages/materials.html) · [Rang fazolari](https://threejs.org/manual/pages/color-management.html)
- Asosiy chiroqni deraza, ko‘cha chirog‘i, osmon yoki sahnadagi boshqa manba bilan asosla. Chiroq kattaligi va masofasi soya chetining yumshoqligi, qirradagi aks va rangni shakllantirsin. Mahalliy akslar yaqin atrofdagi muhitga mos tushsin. To‘ldiruvchi yorug‘lik soyadagi dalilni o‘qitishga yetarli bo‘lsin. Hajmli tuman yoki bug‘ faqat muhitda sababi bo‘lganda ishlasin.
- Alohida sinovda qirralarni tekshiradigan yon yorug‘likni yoqib, model, normal va tekstura nuqsonlarini ajrat. Keyin epizodning haqiqiy chiroqlariga qayt. Obyekt yoritilgan fon bilan birlashib qolsa, kamera burchagi, fon qiymati yoki yorug‘lik yo‘nalishini o‘zgartir. To‘liq sahnani bir xil darajada yoritib yuborish chuqurlikni yo‘qotadi.

## 3. Vertikal kamera va tabiiy harakat

| Kadrning maqsadi | Kamera va harakat yechimi |
| --- | --- |
| Makon va masofani tanitish | 9:16 umumiy planda yaqin, o‘rta va olis qatlamlardan foydalan. Yo‘l, devor yoki mebel tomoshabinga joyni tushuntirsin. |
| Inson reaksiyasi | Nigoh chizig‘i va tana og‘irligini saqla. Ko‘z, qosh va bosh reaksiyasi bir xil amplitudada qimirlamasin. Yuz o‘qiladigan rakursni tanla. |
| Kontakt va material | Yon uch chorak yoki makro kadrda ikkala sirtni bir paytda ko‘rsat. Fokus nuqtasini aynan tegish joyiga qo‘y va kontakt soyasini tekshir. |
| Mexanizm yoki taqqoslash | Kerak bo‘lsa kamera, masshtab va ekspozitsiyani qulflab, bitta o‘zgaruvchini ko‘rsat. Kesimga o‘tganda butun obyektning tanish bir qismini kadrda saqla. |
| Tabiiy o‘tish | Kadrni harakatning o‘rtasida kes yoki bitta shakl, nigoh va tovush bilan keyingi joyni och. Kamera chizig‘i o‘zgarsa, yangi makonni tanish detal bilan qayta tanit. |

- Kamera masofasini perspektivaga qarab tanla, keyin kadrga sig‘ishi uchun obyektivni mosla. Odam yuzini keng obyektiv bilan haddan tashqari yaqin suratga olish proporsiyani bo‘rttiradi. Fokus siljishi tomoshabinni yangi dalilga olib borsin. Harakat xiraligi sabab va kontaktni yashirib qo‘ysa, shutter yoki tezlikni mosla. Obyekt ustida matn bo‘lsa, u fokus xiraligidan keyin kompozitga qo‘shilsin.
- Vaznni qadam, tayanch va inersiya bilan sezdir. Qo‘l yoki oyoq tayanchga yetgan kadrni belgilab, u sirpanmasin. Harakat oldidan qisqa tayyorgarlik va to‘xtagach tabiiy reaksiya ber. Kiyim, soch, sharf yoki osilgan buyum asosiy harakatga kechroq javob bersin. Mexanizmda tezlik, aylanish va kontakt bitta vaqt hisobiga bo‘ysunsin.
- Kadr ichida ish bajarayotgan obyektga kameraning yengil ergashishi ko‘pincha yetadi. Ko‘proq tezlik kerak bo‘lsa, kontakt kadrini shoshirmasdan takroriy izoh yoki vazifasiz tayyorlov kadrini qisqartir. Kamera harakati, grafika va ovoz bir paytda har biri boshqa narsaga tortsa, bitta asosiy urg‘uni qoldir.

## 4. Ishga mos zamonaviy vosita

Ish boshida rasmiy joriy reliz va ishlatilayotgan render muhitidagi moslikni tekshir. Mavjud ishlaydigan loyiha versiyalarini saqla. Yangi loyihada barqaror yoki LTS versiyani mahkamla va tekshirilgan render qurilmasini qayd et. Muayyan yangi imkoniyatni tanlashdan oldin uni eng qiyin kadrda sinab ko‘r. [Blender relizlari](https://www.blender.org/releases/) · [Remotion versiyalari](https://www.remotion.dev/docs/upgrading)

| Ish | Boshlang‘ich yo‘l | Tanlovni isbotlaydigan sinov |
| --- | --- | --- |
| Tabiiy ichki makon, shisha, murakkab aks yoki makro material | Blender Cycles. Mos GPU bo‘lsa, tezlik uchun undan foydalan. EEVEE yoki yengilroq sahna tezkor qoralama uchun. | Yumshoq soya, aks, qirra, material va harakatni qisqa yakuniy sinovda solishtir. Muammoli lavhani alohida Cycles’da render qilish mumkin. |
| Dasturiy 3D, o‘lchovli grafik, modeldan hisoblanadigan animatsiya | TypeScript + Three.js. Ishonchli eksport beradigan WebGL yo‘lidan yoki ishlatiladigan passlar bilan sinovdan o‘tgan WebGPU/TSL yo‘lidan foydalan. | Brauzer va aynan eksport qiladigan headless muhitda bir xil kadrlarni solishtir. WebGPU yo‘li ishlamasa, WebGL fallback kerakli shader va post-effektlarni saqlashini tekshir. |
| Takroriy kompozit, subtitr va audio vaqti | Mahkamlangan Remotion yoki mavjud Node/FFmpeg montaj muhiti. | 3D sahna, grafik va dublyajning birinchi hamda oxirgi tayanchlari bir xil chiqsin. |

- Cycles qoralamasida kichik aniqlikdan foydalan, yakuniy sinovda adaptive sampling va kerak bo‘lsa denoisingni qo‘lla. Tasvir ketma-ketligida mayda faktura yo‘qolishi, yaltirash yoki denoiserga xos dog‘lar ko‘rinsa, faqat zarur lavhada samplingni ko‘tar yoki muammo manbasini tuzat. [Cycles sampling](https://docs.blender.org/manual/en/5.3/render/cycles/render_settings/sampling.html)
- Three.js’da WebGPU tanlansa, mavjud `ShaderMaterial`, `onBeforeCompile` va `EffectComposer` qatlamlarini ko‘r. Ularni WebGPURenderer’ga avtomatik ko‘chadi deb hisoblama. Node material, TSL va kerakli post-effektlarni alohida sinab ko‘r yoki ishlaydigan WebGL yo‘lini saqla. [WebGPURenderer mosligi](https://threejs.org/manual/pages/webgpurenderer)
- Takroriy sahnada tayyor instansiyalarni ulash, og‘ir simulyatsiyani kesimdan oldin bake qilish va 3D renderni montajdan alohida saqlash foydali. Muhitning kuchi yetmasa, asosiy obyekt, kamera va dalil sifati uchun render budjetini saqla. Avval uzoq fon, ortiqcha aks yoki ko‘rinmaydigan detalni yengillashtir. [Three.js WebGPU](https://threejs.org/manual/pages/webgpurenderer) · [Three.js post-processing](https://threejs.org/manual/pages/webgpu-postprocessing.html)

## 5. Rang, kompozit va nazorat

1. Sahna rangini lineer muhitda hisobla va chiqarishda bitta mos view transform qo‘lla. Blender’da AgX bilan yuqori yorug‘liklar qanday yumshashini sinab ko‘r. HDR ni SDR ga o‘girish yoki boshqa renderer bilan aralashtirishda oq va yorug‘ ranglar mosligini test qil. Transformni ikki marta qo‘llash oqibatida rang va kontrast buzilmasin. Bir sahnaning rakurslari orasida oq balansi va ekspozitsiyani mos ushla. [Blender rang boshqaruvi](https://docs.blender.org/manual/en/4.5/render/color_management.html)
2. Murakkab rang kompoziti yoki obyekt maskasi kerak bo‘lsa, tanlangan planni lineer OpenEXR va kerakli passlar bilan ol. Bitta tayyor tasvir yetadigan soddaroq lavhada rang boshqaruvi izchil yo‘qotishsiz kadrlar bilan ishlash mumkin. Cryptomatte kerakli obyektni ajratish, normal pass esa yorug‘lik nuqsonini tushunishga yordam beradi. [Blender render passlari](https://docs.blender.org/manual/en/latest/render/layers/passes.html)
3. Avval makon, asosiy obyekt va yaqin rakursni yonma-yon ko‘r. Rang almashinishi, osilib qolgan obyekt, yo‘nalishning sakrashi yoki matn ostida yo‘qolgan detal shu tekshiruvda ko‘rinadi. Yakuniy eksport sozlamalari bilan 1–2 soniyalik murakkab harakatni sinab ko‘r. So‘ng uni oddiy tezlikda ko‘rib qirra titrashi, fokus, yorug‘lik sakrashi va kontaktni tekshir. Yakuniy MP4 dan ayni kadrlarni yana ko‘r. Siqilish nuqsonlari uchun [qirra tekshiruviga](code-animation.md#tabiiy-qirralar-va-toza-render) qayt.

Tanlangan kadrlarni bir varaqda ko‘rish uchun paketdagi [`shot-proof.py`](../scripts/shot-proof.py) vositasidan foydalan. Python va FFmpeg kerak. Vaqtlar soniyada, kataklar berilgan tartibda joylashadi. Ikkinchi video qo‘shilsa, yuqori qator birinchi video, pastki qator ikkinchi video bo‘ladi. Bir xil taymlayndagi qoralama va yakuniy renderni shu tarzda juftlab tekshir.

```text
python scripts/shot-proof.py reel.mp4 proof.png --times 0 7.8 12.7 20.8
python scripts/shot-proof.py draft.mp4 proof.png --times 0 7.8 12.7 20.8 --compare reel.mp4
```

Kadrlar varag‘i vaqt bo‘yicha rakurs, rang va kompozitsiyani ko‘rsatadi. Titrash, fokus siljishi va kesim tabiiyligini to‘liq tezlikdagi video bilan bahola.

## Uch rakursli namuna

| Kadr | Harakat va uzluksizlik |
| --- | --- |
| Stol yonidagi o‘rta plan | Piyola chapdan kiradi. Stol bo‘ylab tushgan deraza nuri joyni tanitadi. Piyolaning ustidagi tanish chiziq keyingi rakursda ham ko‘rinsin. |
| Stol balandligidagi yaqin plan | Harakat piyola stolga tegishidan oldin kesiladi. Piyola o‘sha yo‘nalishda tushadi. Fokus uning sirlangan chetidan tayanchga o‘tadi. Kontakt soyasi birikadi va chinni tovushi aynan tegish kadrida eshitiladi. |
| Yon uch chorak makro | Piyola to‘xtaydi, ichidagi suyuqlikning mayda harakati tinadi. Xuddi o‘sha deraza aksi piyola sirti bo‘ylab harakatni ochadi. Bu kadrni dalil ko‘rinadigan darajada ushla, keyin hikoyadagi natijaga o‘t. |

Bu tartibni boshqa mavzuga ko‘chirayotganda buyum, joy va harakatni o‘sha epizodga mosla. Kesim uchun tayanchlar — yo‘nalish, tanish detal va kontakt — storyboardda ham, yakuniy animatsiyada ham mos kelsin.
