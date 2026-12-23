"""Offline Kokoro-82M (Apache-2.0) narration: one clip per clause -> voice.wav + words.json (+ line starts).
usage: tts.py <model.onnx> <voice.bin> <outdir> [speed]
Word times: every clause is synthesized alone (so clause edges are exact); inside it time is split by phoneme count."""
import sys, os, json, re, numpy as np, onnxruntime as ort, soundfile as sf, espeakng_loader
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
from phonemizer.backend import EspeakBackend
model, voice, out = sys.argv[1:4]; speed = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 24000
VOCAB = {";":1,":":2,",":3,".":4,"!":5,"?":6," ":16,"ʣ":18,"ʦ":20,"A":24,"I":25,"O":31,"Q":33,"T":36,"W":39,"Y":41,"ᵊ":42,"a":43,"b":44,"c":45,"d":46,"e":47,"f":48,"h":50,"i":51,"j":52,"k":53,"l":54,"m":55,"n":56,"o":57,"p":58,"q":59,"r":60,"s":61,"t":62,"u":63,"v":64,"w":65,"x":66,"y":67,"z":68,"ɑ":69,"ɐ":70,"ɒ":71,"æ":72,"ɔ":76,"ð":81,"ʤ":82,"ə":83,"ɚ":85,"ɛ":86,"ɜ":87,"ɡ":92,"ɪ":102,"ŋ":112,"θ":119,"ɹ":123,"ɾ":125,"ʃ":131,"ʧ":133,"ʊ":135,"ʌ":138,"ʒ":147,"ʔ":148,"ˈ":156,"ˌ":157,"ː":158,"ᵻ":177}
be = EspeakBackend("en-gb", preserve_punctuation=False, with_stress=True, tie="^", words_mismatch="ignore")
MAP = [("a^ɪ","I"),("a^ʊ","W"),("d^ʒ","ʤ"),("e^ɪ","A"),("t^ʃ","ʧ"),("ɔ^ɪ","Y"),("ə^ʊ","Q"),("o^ʊ","Q"),("e^ə","ɛː"),("i^ə","ɪə"),("ʊ^ə","ʊə"),("ɪ^ə","ɪə"),("ə^l","ᵊl"),("r","ɹ"),("x","k"),("ɬ","l"),("ɐ","ə"),("^",""),("\u0329",""),("g","ɡ")]
SAY = {"Schmeichel":"ʃmˈIkəl","Vilfort":"vˈɪlfɔːt","Jensen":"jˈɛnsən","Yugoslavia":"jˌuːɡQslˈɑːviə","Euros":"jˈʊəɹQz","UN":"jˌuː ˈɛn","1992":"nˌIntiːn nˈInti tˈuː","Basten":"bˈɑːstən","Van":"vˌan"}
def ph(w):
    core = re.sub(r"[^\w'-]", "", w)
    if core in SAY: return SAY[core]
    p = be.phonemize([core.replace("-", " ")], strip=True)[0]
    for a, b in MAP: p = p.replace(a, b)
    return p
FN = {"the":"ðə","a":"ə","to":"tə","of":"əv","and":"ənd","for":"fə","in":"ɪn","is":"ɪz","with":"wɪð","their":"ðɛː","they":"ðA","his":"hɪz","that":"ðat"}
sess = ort.InferenceSession(model); V = np.fromfile(voice, np.float32).reshape(-1, 1, 256)
names = [i.name for i in sess.get_inputs()]
audio, words, lines, t = [np.zeros(int(SR * 0.12))], [], {}, 0.12
GAPK = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
for key, text, gap in json.load(open(f"{HERE}/lines.json")):
    # sentences inside one entry are separate clips, so their pause is exact too
    parts = re.findall(r"[^.?!]+[.?!]", text)
    for k, part in enumerate(parts):
        ws = part.split(); ps = []
        for i, w in enumerate(ws):
            lw = w.lower()
            p = FN[lw] if lw in FN and i < len(ws) - 1 else ph(w)
            if lw == "the" and i + 1 < len(ws) and ws[i + 1][0] in "aeiouAEIO": p = "ði"
            ps.append(p + (w[-1] if w[-1] in ",.?!" else ""))
        s = " ".join(ps); bad = {c for c in s if c not in VOCAB}
        if bad: print("UNKNOWN", bad, s)
        ids = [VOCAB[c] for c in s if c in VOCAB]
        a = sess.run(None, {names[0]: np.array([[0, *ids, 0]], np.int64), names[1]: V[len(ids)], names[2]: np.array([speed], np.float32)})[0].squeeze()
        env = np.convolve(np.abs(a), np.ones(240) / 240, "same"); on = np.where(env > 0.012 * max(1, env.max() / 0.12))[0]
        a = a[max(0, on[0] - 360): on[-1] + 1200].astype(np.float64); n = len(a)
        a[:120] *= np.linspace(0, 1, 120); a[-600:] *= np.linspace(1, 0, 600)
        if k == 0: lines[key] = round(t, 3)
        wt = [sum(1.6 if c in "ɑɔɜuiAIOQWY" else 0.3 if c in "ˈˌ" else 0.8 if c == "ː" else 1.0 if c.isalpha() else 2.2 if c == "," else 0 for c in p) + 0.4 for p in ps]
        c = np.concatenate([[0], np.cumsum(wt)]) / sum(wt) * (n - 1000) / SR
        for i, w in enumerate(ws): words.append({"text": w, "start": round(t + c[i], 3), "end": round(t + c[i + 1], 3)})
        g = gap * GAPK if k == len(parts) - 1 else 0.17
        audio += [a, np.zeros(int(SR * g))]; t += n / SR + int(SR * g) / SR
        print(f"{t:6.2f} {part.strip():55s} {s}")
os.makedirs(out, exist_ok=True); x = np.concatenate(audio); sf.write(f"{out}/voice.wav", x / np.abs(x).max() * 0.9, SR)
json.dump({"words": words, "lines": lines, "end": round(len(x) / SR, 3)}, open(f"{out}/voice.json", "w"), indent=0)
print("TOTAL", len(x) / SR, "words", len(words))
