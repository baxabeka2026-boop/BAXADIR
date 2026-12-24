# Kling MCP orqali anime video

Faqat [rasmiy Kling MCP](https://kling.ai/app/mcp/guide) ulagichidan foydalaning. Brauzer orqali buyurtma bermang. Login, kalit, token yoki qaytish havolasini yozmang. Faqat reja yoki prompt so‘ralgan bo‘lsa tashqi ijroni boshlamang.

## Joriy imkoniyatni tekshirish

Avval `who_am_i` dan kerakli video vositalari uchun `defaultModel`, `availableModels`, `arguments`, `inputs` va versiyani o‘qing. Modelni foydalanuvchi tanlovi, kirish materiali va shu javob asosida belgilang. Mos keladigan standart modelni ishlating. Yangilangan interfeys qo‘shimcha nazorat bersa ham, buyurtmadagi xarajat, format va tanlangan modelni o‘zboshimchalik bilan o‘zgartirmang. MCP ko‘rsatmagan parametrni yubormang. Ulagich eskirgan bo‘lsa uni yangilash zaruratini ayting.

| Material | Qaysi vosita va qanday boshqaruv |
| --- | --- |
| Faqat matn | `text_to_video` ga kompilyatsiyadan chiqqan prompt. Planlar tartibi, kesish vaqti, kadr ichidagi harakat va oqibatni yozing. Element identifikatorlarini bu yo‘lga yubormang. |
| Birinchi yoki birinchi va oxirgi kadr | `image_to_video`. Ikkala rasmni ko‘ring. Boshlanish va yakundagi poza, qo‘l, shikast, yorug‘lik va rakurs orasida fizik o‘tishni yozing. 4.5 Preview uchun `first_image` hamda ixtiyoriy `tail_image`. Faqat oxirgi kadr yetmaydi. |
| Saqlangan personaj | Avval `element_get` bilan turini aniqlang. `elements` va tegishli turga mos `image_to_video` modelini tanlang. Haqiqiy ID va promptdagi bog‘lanishni saqlang. |
| Aralash rasm va harakat namunalari | `omni_ref_video` mos bo‘lsa har bir manbaning vazifasini alohida yozing. Masalan, qiyofa birinchi rasmdan, qadam ritmi videodan, rakurs esa promptdan. Joriy sxemadagi nomlashga rioya qiling. 4.0 Omni bilan narxga kirish videosining soniyalari ham qo‘shilishini oldindan ayting. |
| Berilgan harakatni bitta qahramonga o‘tkazish | `motion_control` uchun qahramon rasmi va bitta harakat manbasi kerak. Video yoki kutubxonadagi `motionId` dan birini oling. Ikki jangchi orasidagi yangi kontaktni bu usul kafolatlamaydi. |

Lokal fayl uchun faqat MCP qo‘llaydigan uzatish yo‘lidan foydalaning. Ommaviy hostingga joylamang. Referensdagi rakurs yoki libos o‘zgarishi bilan shaxs almashib ketmasin. Uch rakursda ham bir xil qoladigan siluet, rang chegarasi, asbob va yetakchi qo‘lni yozing.

## Bir nechta plan va xarajat

[Kling 4.5 Preview qo‘llanmasi](https://kling.ai/feature/kling-4-5-preview) 3–45 soniya, butun soniyali qadam, 16 000 tokengacha matn, 480p qoralama va 1080p ijroni ko‘rsatadi. Bu modelda oraliq tayanch rasmlar hamda Omni Reference yo‘q. Ovoz va effektlar promptda boshqariladi. MCP ayni hisob uchun qanday chegaralar berishini har gal tekshiring. API dagi rejim MCP da ham mavjud deb o‘ylamang.

- `duration`, `aspect_ratio`, `resolution` va bitta natijani sxemaga ko‘ra belgilang. Tanlangan nisbatni `auto` ga tashlab qo‘ymang. Agar `prefer_multi_shots` taklif qilinsa, uning ruxsatli qiymatlarini tekshiring. Aqlli kesim har millisoniyaga kafolat bermaydi. Jangdagi muhim teginish atrofida kamerani barqaror ushlang.
- Chegaradan uzun matnning avval takrorini qisqartiring. Skriptdagi belgilar soni token sonidan farq qiladi. Qisqa bo‘laklarni bitta yuborishga jamlaganda kadrlar tartibi, qiyofa, kontaktlar va oqibat saqlansin. Butun soniyaga sig‘maydigan davomiylikda, masalan 7,5 s uchun, ruxsat doirasida 8 s generatsiya va ortiqcha 500 ms sokin yakunni kesish mumkin. Rejada so‘ralgan aniq davomiylikni saqlang, hisobni to‘liq generatsiya vaqtiga qiling.
- `query_membership_and_credits` orqali joriy hisob va qoldiqni tekshiring. Qoralama, yakuniy render, NeuronAI, qayta dubl va sifat oshirish xarajatlarini ajrating. Narx noaniq bo‘lsa taxminni ayting. Faqat tasdiqlangan doirada bitta ish yuboring. Qoldiq yetmasa to‘xtang. Avtomatik obuna, xarid, sinov yoki qoralamadan finalga o‘tish yo‘q.
- Vazifa ID sini saqlang va `query_tasks` bilan o‘sha ishni kuzating. Uzilish yoki kutilmagan natijada qayta yubormang. MCP qaytargan rasmiy MP4, amaldagi sarf va qoldiqni tekshiring. FFprobe bilan o‘lcham, fps va davomiylikni o‘lchang. So‘ng [dublyaj](ovoz.md) va [kadr nazorati](sync.md)ga o‘ting.
