"""Ivan's recording -> timed narration. Line boundaries come from the pauses in the file; words inside a phrase are spread by
length. Writes voice.wav (with a 5 s countdown gap) + src/videos/samolet/voice.json."""
import json, re, numpy as np, soundfile as sf
x, sr = sf.read("ivan_raw.wav")
# line key, [(start, end, words)...], extra silence after the line
S = [("l1", [(0.02, 1.77, "Почти все отвечают неправильно."), (2.06, 2.41, "А ты?")], .15),
 ("l2", [(2.61, 3.58, "Вторая мировая."), (4.07, 6.70, "Бомбардировщики возвращаются с войны в дырах.")], .12),
 ("l3", [(6.94, 8.42, "Крылья, хвост, фюзеляж."), (8.74, 10.06, "А двигатели почти целые.")], .15),
 ("l4", [(10.28, 11.00, "Брони мало."), (11.38, 12.62, "На весь самолёт не хватит.")], .15),
 ("l5", [(12.84, 13.91, "Куда её ставить? Думай."), (14.60, 15.06, "Пять секунд.")], 5.45),
 ("l6", [(15.31, 15.73, "Крылья?"), (16.34, 16.90, "Неверно!")], .2),
 ("l7", [(17.02, 19.0, "С дырами в крыльях они вернулись.")], .2),
 ("l8", [(19.23, 21.0, "А те, кому попали в двигатель,"), (21.26, 22.44, "домой не долетели.")], .4),
 ("l9", [(22.63, 24.36, "Броня нужна там, где дыр нет.")], .4),
 ("l10", [(24.61, 27.08, "Так рассуждал математик Абрахам Вальд.")], .3),
 ("l11", [(27.32, 27.80, "Угадал?"), (28.25, 28.91, "Пиши честно.")], 0)]
out, words, lines, shift, pos = [], [], {}, 0.0, 0.0
for i, (k, segs, gap) in enumerate(S):
    a = segs[0][0] - .06 if i else 0; b = S[i + 1][1][0][0] - .06 if i + 1 < len(S) else len(x) / sr
    lines[k] = round(segs[0][0] + shift, 3)
    for s, e, t in segs:
        ws = t.split(); w = [len(re.sub(r"\W", "", q)) + 1.2 + (1.0 if q[-1] in ",.?!" else 0) for q in ws]; c = s
        for q, u in zip(ws, w): d = (e - s) * u / sum(w); words.append(dict(text=q, start=round(c + shift, 3), end=round(c + d + shift, 3))); c += d
    out += [x[int(a * sr):int(b * sr)], np.zeros(int(gap * sr))]; shift += gap
v = np.concatenate(out); sf.write("voice.wav", v, sr); sf.write("ivan_raw.flac", x, sr)
end = words[-1]["end"]; cd = next(w for w in words if w["text"] == "секунд.")["end"] + .3
json.dump(dict(words=words, lines=lines, end=end, count=round(cd, 3)), open("../../src/videos/samolet/voice.json", "w"), ensure_ascii=False, indent=0)
print("end", end, "count", cd, lines)
