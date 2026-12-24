

Skill papkasidan Python 3.10+, curl, FFmpeg va FFprobe bilan ishlang. Zarur bo‘lsa FFMPEG hamda FFPROBE muhit o‘zgaruvchilariga to‘liq yo‘l bering. Standart Windows x64 CPU dasturi [stable-diffusion.cpp](https://github.com/leejet/stable-diffusion.cpp/blob/9496c7b/docs/models/wan.md), [Wan 2.1 T2V 1.3B](https://huggingface.co/Wan-AI/Wan2.1-T2V-1.3B) Q5_K_M, UMT5 Q4_K_M va Wan VAE. Boshqa mos sd-cli uchun barcha buyruqlarga --engine PATH qo‘shing.

```text
python scripts/wan.py check
python scripts/wan.py fetch
python scripts/wan.py render --profile probe --prompt "Cel anime, a hawk dives rapidly through rain" --out work/probe.mp4
python scripts/wan.py render --profile draft --prompt "SHOT_PROMPT" --seed 128 --out work/test01.mp4
python scripts/wan.py render --profile final --prompt "SHOT_PROMPT" --seed 128 --out work/01.mp4
```

- check muvaffaqiyatli bo‘lsa fetch ni o‘tkazib yuboring. Faqat video buyurtmasi yoki model o‘rnatish so‘ralganda fetch orqali yetishmayotgan fayllarni oling. Birinchi yuklash taxminan 5 GB. Kesh ~/.cache/anime-wan21, boshqa joy uchun --root PATH. SHA-256 mos kelmasa o‘sha faylni ajrating. Tarmoq faqat yuklashda kerak. Promptlar lokal qoladi. plan --prompt TEXT faqat buyruqni ko‘rsatadi.
- Probe 9 kadrli texnik sinov. CPU vaqtini va xotirani o‘lchang. Qoralama 2 soniya, final 5 soniya. 16 fps da 4n+1 kadrdan oxirgi ortiqcha kadr kesiladi. Har bir dubl uchun yangi fayl nomi bering. AVI va JSON ni saqlang. Vaqt yetmasa faqat mavjud natijalarni va qolgan ishni ayting.
- SHOT_PROMPT o‘rniga sahnaning to‘liq matnini yozing. 01, 02, 03 kliplar uchun alohida chaqiring. 15 soniya uchun work/list.txt ichiga alohida satrlarda file '01.mp4', file '02.mp4', file '03.mp4' yozing. Uchala final dubl ma’qullangach montaj qiling.

```text
ffmpeg -n -f concat -safe 1 -i work/list.txt -vf scale=1080:1920:flags=lanczos,setsar=1 -an -c:v libx264 -crf 16 -pix_fmt yuv420p work/edit.mp4
```

