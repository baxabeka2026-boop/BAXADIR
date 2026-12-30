"""Kaprun Short: cut the owner's narration of the long film into a 9:16 story (no new recording). out/kaprun/audio/voice.wav + words.json -> out/kaprun_short/audio/voice.wav + src/videos/kaprun/short_words.json
Each piece = sentence prefix in a segment, silence after it. Order: hook, place, fire, stop, window, instinct, advice, why, channel, open question."""
import json, numpy as np
from scipy.io import wavfile
SR, v = wavfile.read("out/kaprun/audio/voice.wav"); v = v.astype(float) / 32768; v = v.mean(1) if v.ndim > 1 else v
W = json.load(open("src/videos/kaprun/words.json"))
P = [("hook", "Ein Heizlüfter.", .24), ("hook", "Ein Gerät für die Wohnung.", .24), ("hook", "Für Fahrzeuge ist es nicht zugelassen.", .24), ("hook", "Trotzdem steckt es in diesem Zug.", .34), ("hook", "155 Menschen sterben.", .26), ("hook", "Nur zwölf entkommen.", .26), ("hook", "Weil sie dorthin laufen, wo es brennt.", .42),
     ("title", "Kaprun, Österreich.", .36), ("fire", "Im leeren Führerstand, am Heizlüfter, bricht Feuer aus.", .26), ("fire", "Der Zug bleibt stehen. Rund 600 Meter tief im Tunnel.", .34), ("window", "Zwölf Menschen zwängen sich hinaus.", .34),
     ("choice", "Jeder Instinkt sagt: weg von den Flammen. Also nach oben.", .34), ("choice", "Doch unter den zwölf ist ein freiwilliger Feuerwehrmann.", .3), ("choice", "Und er rät zum Gegenteil.", .3), ("choice", "Nach unten.", .28), ("choice", "Am Feuer vorbei.", .38),
     ("chimney", "Oberhalb des Feuers: Hitze und giftiger Rauch.", .26), ("chimney", "Unterhalb des Feuers:", .2), ("chimney", "Luft zum Atmen.", .4), ("sub", "abonniere den Kanal, wenn du wissen willst, was in der Sekunde davor geschah.", .42),
     ("ask", "Du stehst im Dunkeln.", .36), ("ask", "Unter dir das Feuer.", .36), ("ask", "Über dir der Tunnel.", .5), ("ask", "In welche Richtung wärst du gelaufen?", 0.)]
env = np.sqrt(np.convolve(v ** 2, np.ones(480) / 480, "same")); out, words, t = [], [], 0.
for n, (seg, txt, gap) in enumerate(P):
    L = [i for i, w in enumerate(W) if w["seg"] == seg]; K = txt.split(); i0 = next(i for i in L if [w["text"] for w in W[i:i + len(K)]] == K); i1 = i0 + len(K) - 1
    lo = (W[i0 - 1]["end"] + W[i0]["start"]) / 2 if i0 else 0; hi = (W[i1]["end"] + W[i1 + 1]["start"]) / 2 if i1 + 1 < len(W) else len(v) / SR
    a = max(lo, W[i0]["start"] - .07); b = W[i1]["end"]
    while b < min(hi, W[i1]["end"] + .35) and env[min(len(env) - 1, int(b * SR))] > .004: b += .01   # let the last syllable ring out
    a = max(0, a); x = v[int(a * SR):int(b * SR)].copy(); f = int(.012 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    for k in range(i0, i1 + 1): w = W[k]; words.append(dict(seg=f"{n:02d}{seg}", text=(w["text"][0].upper() + w["text"][1:]) if k == i0 else w["text"], start=round(t + w["start"] - a, 3), end=round(t + w["end"] - a, 3)))
    print(f"{n:02d} {t:6.2f} {b - a:5.2f}  prev word {W[i0]['start'] - W[i0 - 1]['end'] if i0 else 9:.2f}s away  {txt}")
    out += [x, np.zeros(int(gap * SR))]; t += len(x) / SR + int(gap * SR) / SR
y = np.concatenate(out); wavfile.write("out/kaprun_short/audio/voice.wav", SR, (y * 32767).astype(np.int16)); json.dump(words, open("src/videos/kaprun/short_words.json", "w"), ensure_ascii=False); print("voice", round(len(y) / SR, 2), "s,", len(words), "words")
