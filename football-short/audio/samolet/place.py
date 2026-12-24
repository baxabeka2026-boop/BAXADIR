"""Ivan's 12 separately voiced lines (lines/NN.flac, each with its own speed and emotion) -> one timed narration.
Phrase boundaries were measured from the pauses in each file; words inside a phrase are spread by length.
Writes voice.wav (with the 5 s countdown gap) + src/videos/samolet/voice.json."""
import json, os, re, numpy as np, soundfile as sf
for i in range(1, 13):
    if os.path.exists(f"lines/{i:02d}.wav"): sf.write(f"lines/{i:02d}.flac", *sf.read(f"lines/{i:02d}.wav"))
# [phrases (start, end, words)], keep from, keep to, silence after the line, level (dB)
S = [([(.20, 1.92, "Почти все отвечают неправильно."), (2.12, 2.48, "А ты?")], .14, 2.52, .3, 0),
 ([(.20, 1.22, "Внимание,"), (1.24, 1.84, "вопрос!")], .14, 1.9, .4, 1),
 ([(.16, 1.18, "Вторая мировая."), (2.14, 4.80, "Бомбардировщики возвращаются с войны... в дырах.")], .1, 4.86, .35, 0),
 ([(.22, .74, "Крылья..."), (.92, 1.36, "хвост..."), (1.70, 2.40, "фюзеляж."), (2.64, 3.02, "О!"), (3.24, 4.86, "А двигатели почти целые!")], .16, 4.91, .3, 0),
 ([(1.06, 1.94, "Брони мало."), (2.36, 3.62, "На весь самолёт не хватит.")], .1, 3.68, .3, -.5),
 ([(.20, .60, "Куда..."), (.82, 1.40, "её..."), (1.84, 2.42, "ставить?")], .14, 2.48, .35, 0),
 ([(.20, .64, "Думай..."), (1.08, 1.82, "Пять секунд.")], .14, 1.88, 5.5, -1.5),
 ([(.18, .92, "Есть ответ?"), (1.16, 2.14, "Пиши в комментарии!")], .1, 2.2, .3, 0),
 ([(.20, 1.10, "Первые десять,"), (1.30, 2.46, "кто ответит правильно,"), (2.84, 3.56, "победители!")], .14, 3.6, .35, .5),
 ([(.20, 2.02, "Назову их в следующем видео.")], .14, 2.08, .25, 0),
 ([(.20, .74, "Подпишись,"), (.78, 1.76, "чтобы не потерять."), (2.30, 2.96, "Поставь лайк.")], .14, 3.02, .1, 0),
 ([(1.64, 4.24, "И обязательно напиши ответ в комментариях!")], .1, 4.34, 0, 0)]
out, words, lines, pos, marks = [], [], {}, 0.0, {}
for i, (segs, a, b, gap, lv) in enumerate(S):
    x, sr = sf.read(f"lines/{i + 1:02d}.flac"); r = np.sqrt((x[np.abs(x) > .02] ** 2).mean())
    y = x[int(a * sr):int(b * sr)] * (0.13 / r) * 10 ** (lv / 20); n = int(.012 * sr); y[:n] *= np.linspace(0, 1, n); y[-n:] *= np.linspace(1, 0, n)
    sh = pos - a; lines[f"l{i + 1}"] = round(segs[0][0] + sh, 3); marks[f"l{i + 1}"] = round(pos, 3)
    for s, e, t in segs:
        ws = t.split(); w = [len(re.sub(r"\W", "", q)) + 1.2 + (.8 if q[-1] in ",.?!" else 0) for q in ws]; c = s
        for q, u in zip(ws, w): d = (e - s) * u / sum(w); words.append(dict(text=q, start=round(c + sh, 3), end=round(c + d + sh, 3))); c += d
    out += [y, np.zeros(int(gap * sr))]; pos += (len(y) + int(gap * sr)) / sr
v = np.concatenate(out); sf.write("voice.wav", v, sr); end = words[-1]["end"]
cd = next(w for w in words if w["text"] == "секунд.")["end"] + .3
json.dump(dict(words=words, lines=lines, marks=marks, end=end, count=round(cd, 3)), open("../../src/videos/samolet/voice.json", "w"), ensure_ascii=False, indent=0)
print("end", end, "count", cd, lines, "peak", np.abs(v).max())
