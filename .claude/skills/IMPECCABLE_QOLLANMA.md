# Impeccable: o'zbekcha qisqa qo'llanma

Manba: https://github.com/pbakaus/impeccable (Apache 2.0, versiya 4.13.0). Sayt: https://impeccable.style

Repozitoriyada bitta skill bor (`impeccable`) - u har xil agentlar uchun 22 marta nusxalangan; Claude Code
versiyasi o'rnatildi. Yana 5 ta yordamchi subagent `.claude/agents/` ga qo'shildi.

## Nima qiladi

Frontend dizayn direktori: sayt, landing page, dashboard, ilova UI, komponent, iOS/Android ekranlari yoki dizayn
tizimini (DESIGN.md) loyihalaydi, qayta dizayn qiladi, tanqid qiladi, audit qiladi, sayqallaydi va animatsiya
qo'shadi. Natijani render qilib, ko'z bilan tekshiradi.

Buyruqlar: `/impeccable <buyruq> [nishon]`

| Guruh | Buyruqlar |
|---|---|
| Shakl berish | `shape` |
| Baholash | `audit`, `critique` |
| Uslub | `animate`, `bolder`, `colorize`, `delight`, `layout`, `overdrive`, `quieter`, `typeset` |
| Soddalashtirish | `adapt`, `clarify`, `distill` |
| Mustahkamlash | `harden`, `onboard`, `optimize`, `polish` |
| Tizim | `init`, `document`, `extract`, `live`, `generate` |

Subagentlar: `impeccable-asset-producer`, `impeccable-documenter`, `impeccable-finish-reviewer`,
`impeccable-manual-edit-applier`, `impeccable-motion-reviewer`.

## Tekshiruvda topilganlar

- `scripts/impeccable` birinchi ishlatilganda dvigatel faylini GitHub Releases'dan (pbakaus/impeccable) yuklab,
  checksum bilan tekshiradi va `~/.impeccable/` ga saqlaydi.
- Avtomatik hook'lar (har tahrirdan keyin dizayn tekshiruvi) O'RNATILMAGAN. Xohlasangiz: `/impeccable hooks on`
  - u `.claude/settings.local.json` ga hook yozadi va sizdan rozilik so'raydi. O'chirish: `/impeccable hooks off`.
- Kalit, parol yoki pullik xizmat yo'q.
