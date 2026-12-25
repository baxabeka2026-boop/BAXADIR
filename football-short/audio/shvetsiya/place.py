"""Ivan's one-take narration (full.flac) -> voice.wav + src/videos/shvetsiya/voice.json. The take is kept as recorded; only pauses are stretched (ADD).
Phrase times were measured from the pauses; words inside a phrase are spread by length."""
import json, os, re, numpy as np, soundfile as sf
os.chdir(os.path.dirname(os.path.abspath(__file__)))
S = [[(.20, 3.31, "Однажды утром целая страна нажала на тормоз!")], [(4.08, 4.60, "Внимание,"), (4.62, 5.13, "вопрос!")],
 [(5.79, 6.35, "Швеция."), (6.55, 7.42, "3 сентября"), (7.44, 9.35, "1967 года."), (9.71, 10.90, "Без десяти пять утра.")],
 [(11.19, 12.35, "Все машины на дороге..."), (12.55, 13.66, "должны остановиться.")], [(13.97, 14.43, "Тишина..."), (14.76, 15.29, "Все ждут.")],
 [(15.67, 16.22, "Пять часов."), (16.81, 17.27, "Поехали!")], [(18.41, 18.95, "Но теперь..."), (19.40, 20.39, "кое-что изменилось."), (20.87, 21.78, "Что изменилось?")],
 [(22.24, 22.66, "Думай..."), (23.66, 24.26, "Пять секунд.")], [(25.46, 26.09, "Подсказка:"), (26.27, 27.95, "в Англии до сих пор по-старому!")],
 [(28.24, 29.52, "Пиши ответ в комментарии!"), (29.86, 31.32, "Первые десять, кто ответит"), (31.42, 31.92, "правильно,"), (31.94, 32.52, "победители!")],
 [(33.05, 34.67, "Назову их в следующем видео."), (35.20, 35.72, "Подпишись,"), (35.74, 36.58, "чтобы не потерять.")],
 [(36.88, 37.60, "Поставь лайк."), (38.04, 40.21, "И обязательно напиши ответ в комментариях!")]]
ADD = [(13.80, .35), (15.45, .85), (17.55, .25), (24.55, 4.95), (28.10, .15)]
x, sr = sf.read("full.flac"); t = np.arange(len(x)) / sr
x = x * 10 ** (np.interp(t, [22.1, 22.2, 22.7, 22.8], [0, -2.5, -2.5, 0]) / 20); f = int(.03 * sr); out, p = [], 0
for at, d in ADD + [(len(x) / sr, 0)]:
    i = int(at * sr); y = x[p:i].copy()
    if p: y[:f] *= np.linspace(0, 1, f)
    if d: y[-f:] *= np.linspace(1, 0, f)
    out += [y, np.zeros(int(d * sr))]; p = i
v = np.concatenate(out); v *= .9 / abs(v).max(); sf.write("voice.wav", v, sr)
m = lambda s: s + sum(d for at, d in ADD if s > at)
words, lines = [], {}
for i, segs in enumerate(S):
    lines[f"l{i + 1}"] = round(m(segs[0][0]), 3)
    for s, e, txt in segs:
        ws = txt.split(); w = [len(re.sub(r"\W", "", q)) + 1.2 + (.8 if q[-1] in ",.?!:" else 0) for q in ws]; p = s
        for q, u in zip(ws, w): d = (e - s) * u / sum(w); words.append(dict(text=q, start=round(m(p), 3), end=round(m(p + d), 3))); p += d
cd = next(w for w in words if w["text"] == "секунд.")["end"] + .3
json.dump(dict(words=words, lines=lines, end=words[-1]["end"], count=round(cd, 3), gasp=round(m(17.85), 3), laugh=round(m(24.89), 3)), open("../../src/videos/shvetsiya/voice.json", "w"), ensure_ascii=False, indent=0)
print("end", words[-1]["end"], "count", cd, "laugh", m(24.89), "len", len(v) / sr, lines)
