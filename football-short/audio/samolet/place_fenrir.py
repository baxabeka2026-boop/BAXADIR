"""Fenrir (Gemini TTS): the whole narration as ONE take (fenrir/full.flac) -> voice.wav + src/videos/samolet/voice.json.
The take is kept as recorded; only the pause after "Пять секунд" is stretched for the 5 s countdown, and the whispered lines are lifted.
Phrase times were measured from the pauses; words inside a phrase are spread by length."""
import json, os, re, numpy as np, soundfile as sf
os.chdir(os.path.dirname(os.path.abspath(__file__)))
S = [[(.0, 1.37, "Почти все отвечают неправильно."), (1.70, 1.96, "А ты?")], [(2.78, 3.47, "Внимание,"), (3.56, 4.16, "вопрос!")],
 [(5.11, 6.08, "Вторая мировая."), (6.57, 8.44, "Бомбардировщики возвращаются с войны..."), (9.06, 9.75, "в дырах.")],
 [(10.73, 11.19, "Крылья..."), (11.92, 12.44, "хвост..."), (13.21, 13.70, "фюзеляж."), (14.34, 14.48, "О!"), (14.78, 16.06, "А двигатели почти целые!")],
 [(16.98, 17.79, "Брони мало."), (18.36, 19.74, "На весь самолёт не хватит.")], [(20.70, 21.20, "Куда..."), (21.84, 22.33, "её..."), (22.93, 23.48, "ставить?")],
 [(24.48, 24.75, "Думай..."), (25.42, 25.94, "Пять секунд.")], [(28.80, 29.34, "Есть ответ?"), (29.58, 30.53, "Пиши в комментарии!")],
 [(31.43, 32.15, "Первые десять,"), (32.17, 33.11, "кто ответит правильно,"), (33.28, 33.94, "победители!")], [(34.54, 35.71, "Назову их в следующем видео.")],
 [(36.53, 36.94, "Подпишись,"), (36.95, 37.57, "чтобы не потерять."), (37.98, 38.52, "Поставь лайк.")], [(39.34, 41.74, "И обязательно напиши ответ в комментариях!")]]
LEAD, CUT, ADD = .06, 27.4, 5.64 - (28.80 - 25.94)
x, sr = sf.read("fenrir/full.flac"); t = np.arange(len(x)) / sr
db = np.interp(t, [16.6, 16.9, 19.8, 20.2, 24.1, 24.4, 24.95, 25.3, 26.1, 26.5], [0, 2.5, 2.5, 0, 0, 8, 8, 4.5, 4.5, 0]); x = x * 10 ** (db / 20)
c = int(CUT * sr); f = int(.05 * sr); a, b = x[:c].copy(), x[c:].copy(); a[-f:] *= np.linspace(1, 0, f); b[:f] *= np.linspace(0, 1, f)
v = np.concatenate([np.zeros(int(LEAD * sr)), a, np.zeros(int(ADD * sr)), b]); v *= .9 / abs(v).max(); sf.write("voice.wav", v, sr)
m = lambda s: s + LEAD + (ADD if s > CUT else 0)
words, lines, marks = [], {}, {}
for i, segs in enumerate(S):
    lines[f"l{i + 1}"] = round(m(segs[0][0]), 3); marks[f"l{i + 1}"] = round(max(0, m(segs[0][0]) - .4), 3)
    for s, e, txt in segs:
        ws = txt.split(); w = [len(re.sub(r"\W", "", q)) + 1.2 + (.8 if q[-1] in ",.?!" else 0) for q in ws]; p = s
        for q, u in zip(ws, w): d = (e - s) * u / sum(w); words.append(dict(text=q, start=round(m(p), 3), end=round(m(p + d), 3))); p += d
cd = next(w for w in words if w["text"] == "секунд.")["end"] + .3
json.dump(dict(words=words, lines=lines, marks=marks, end=words[-1]["end"], count=round(cd, 3)), open("../../src/videos/samolet/voice.json", "w"), ensure_ascii=False, indent=0)
print("end", words[-1]["end"], "count", cd, "l8", lines["l8"], "len", len(v) / sr, "peak", abs(v).max())
