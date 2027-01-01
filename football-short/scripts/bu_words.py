#!/usr/bin/env python3
"""Bahnuebergang: caption words with times -> src/videos/bahnuebergang/words.json [{seg,text,start,end}], parts.json [{start,len,voiced}].
  bu_words.py            parts with out/bahn/audio/islN.json + teilN.mp3 are aligned, the others estimated
  bu_words.py --check    the spoken text must equal BAHNUEBERGANG_OVOZ_MATNI.md
Caption text differs from the spoken text only for numbers: {caption|spoken}."""
import json, re, sys, difflib, os, subprocess
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); AU = ROOT + "/out/bahn/audio/"; JOIN = 0.55
SEG = [[
("hook","Der Motor ist aus. ~ Du stehst mitten auf den Gleisen. ~ Und hinter dir springt die Ampel auf Gelb. Du siehst es nicht einmal. ~ Ab jetzt bleiben dir {26|sechsundzwanzig} Sekunden. ~ Raus? Oder Gas? Die eine Antwort rettet dich. Die andere kostet dich Sekunden, die du nicht hast. Und welche die richtige ist, hängt an einer einzigen Frage."),
("golm","Dezember {2026.|zweitausendsechsundzwanzig.} In der Nacht zum {19.,|neunzehnten,} kurz nach Mitternacht, trifft ein ICE bei Potsdam ein Auto auf einem Bahnübergang. Zwei junge Menschen sterben. ~ Warum ihr Auto dort war, wird noch untersucht. Deshalb geht es in diesem Video nicht um sie. Es geht um das, was jeder wissen sollte, bevor er das nächste Mal über ein Gleis fährt."),
("mg","Denn nur sechs Tage später, am ersten Weihnachtstag, steht wieder ein Auto auf den Schienen. Mönchengladbach, gegen Viertel nach acht am Abend. Ein Mann, {41|einundvierzig} Jahre alt, ist mit seinem Wagen ins Gleisbett geraten. Er bekommt ihn nicht mehr heraus. Dann kommt eine Regionalbahn. ~ Das Auto wird zerstört. Der Mann bleibt unverletzt. ~ Was er richtig gemacht hat, siehst du am Ende."),
("stats","{180|Hundertachtzig} Unfälle an Bahnübergängen zählten die Ermittler des Bundes im Jahr {2025.|zweitausendfünfundzwanzig.} Im Schnitt alle zwei Tage einer. Früher waren es noch viel mehr: {1993|neunzehnhundertdreiundneunzig} {782.|siebenhundertzweiundachtzig.} ~ Also sehen wir uns diese {26|sechsundzwanzig} Sekunden an. Eine nach der anderen."),
("contact","Ein Bahnübergang wartet nicht, bis er den Zug sieht. Weit draußen an der Strecke, bei schnellen Zügen mehr als einen Kilometer entfernt, liegt ein Kontakt am Gleis. Der Zug rollt darüber. ~ Und ab diesem Moment läuft die Uhr."),
("clock","Sekunde {0.|null.} Gelb. ~ Sekunde {3.|drei.} Rot. ~ Ab jetzt darf niemand mehr hinauffahren. Aber die Schranken bewegen sich noch nicht. Diese Zeit ist für die gedacht, die schon auf dem Übergang sind. Für dich. ~ Sekunde {12.|zwölf.} Die Schranken senken sich. ~ Sekunde {18.|achtzehn.} Sie sind unten. ~ Und dann bleiben noch acht Sekunden. Acht. ~~ Dann ist der Zug da."),
("min","Das ist das Minimum, mit dem moderne Anlagen in Deutschland geplant werden. Oft dauert es länger, manchmal Minuten. Aber das weißt du nicht, wenn du dort stehst."),
], [
("see","Aber der Lokführer sieht mich doch? ~ Vielleicht. Nur hilft dir das kaum."),
("speed","Auf Strecken mit Bahnübergängen dürfen Züge in Deutschland bis zu {160|hundertsechzig} fahren. Das sind {44|vierundvierzig} Meter. In jeder Sekunde. ~ Als hinter dir das Gelb anging, war so ein Zug noch über {1100|elfhundert} Meter entfernt. Wenn die Schranken unten sind, sind es noch {350.|dreihundertfünfzig.}"),
("brake","Ein Auto steht bei einer Vollbremsung aus Tempo {100|hundert} nach etwa {40|vierzig} Metern. Ein schwerer Zug braucht dafür bis zu {1000.|tausend.} Stahl auf Stahl. Das rollt wunderbar, aber es bremst schlecht. Und ausweichen kann ein Zug nicht."),
("calc","Rechnen wir es durch. Der Lokführer sieht dein Auto auf {300|dreihundert} Meter und löst sofort die Schnellbremsung aus. Wie schnell ist er, wenn er dich erreicht? ~~ Noch immer rund {130.|hundertdreißig.}"),
("crash","Was dann passiert, dauert keine Sekunde. ~ Ein Auto wiegt eineinhalb Tonnen. Ein Zug ein paar hundert. Für ihn ist dein Auto kein Hindernis. Knautschzone, Airbag, Gurt: Das alles wurde für Unfälle auf der Straße gebaut. Nicht für das hier."),
("tech","Und gibt es keine Technik, die merkt, dass da noch ein Auto steht? ~ Doch. Aber nicht überall. Wenn Schranken einen Übergang auf beiden Seiten ganz verschließen, wird vorher geprüft, ob er leer ist. Von einem Menschen, per Kamera oder per Radar. Steht dort ein Auto, bekommt der Zug keine freie Fahrt."),
("half","Bei Halbschranken ist das anders. Sie versperren nur die Einfahrt. Die Ausfahrt bleibt offen, damit niemand eingeschlossen wird. ~ Und weil man ja immer herauskommt, wird dort in der Regel nicht geprüft, ob noch jemand auf dem Gleis steht. ~~ Der Zug kommt. Ob du da bist oder nicht."),
("errs","Und jetzt zu den Fehlern, die in diesen Sekunden Leben kosten. ~ Fehler Nummer eins: der Zündschlüssel. Man startet. Und startet. Und startet. Drei, vier Versuche, und die Hälfte deiner Zeit ist weg. ~ Fehler Nummer zwei: retten, was im Auto liegt. Das Handy. Die Tasche auf dem Rücksitz. ~ Fehler Nummer drei: schieben. Wer das Auto schiebt, steht selbst auf dem Gleis. ~ Und Fehler Nummer vier: direkt daneben stehen bleiben. Denn das Auto bleibt nicht dort, wo es steht."),
("mine","Hinter all dem steckt derselbe Gedanke: mein Auto. ~ Ein Auto kann man ersetzen."),
], [
("ask","Raus oder Gas? ~ Hier ist die Frage, von der alles abhängt. Fährt das Auto noch?"),
("drive","Ja, es fährt? Dann gib Gas. Nach vorn, nicht zurück. ~ Bei einer Halbschranke ist der Weg vor dir frei. Und wenn vor dir eine geschlossene Schranke ist? ~ Fahr durch."),
("really","Ja, wirklich. Genau das raten die Österreichischen Bundesbahnen. Und die Kantonspolizei Zürich sagt dasselbe. Schranken sind so gebaut, dass sie nachgeben. Sie haben eine Sollbruchstelle. Der Schaden: Blech, Lack und ein Anruf bei Polizei und Versicherung. ~ Das Problem ist nicht die Schranke. Das Problem ist der Kopf. Wir haben gelernt: Eine geschlossene Schranke hält uns auf. In diesem einen Moment darf sie das nicht. ~ Nur mit dem Motorrad oder dem Moped funktioniert es nicht."),
("out","Und wenn das Auto nicht mehr fährt? Dann gibt es nur eine Antwort. Raus. Sofort. Alle. ~ Das raten auch die Deutsche Bahn und der ADAC. Kein zweiter Startversuch. Kein Griff nach hinten, außer zu einem Kind."),
("where","Und wohin? ~ Weg vom Gleis, so weit du kannst. Und jetzt kommt der Teil, der sich falsch anfühlt. Lauf schräg in die Richtung, aus der der Zug kommt. ~ Nicht auf dem Gleis, sondern davon weg. So empfiehlt es die amerikanische Organisation Operation Lifesaver, und der Grund ist einfach: Der Zug schleudert das Auto in seine Fahrtrichtung. Wer dorthin flieht, den kann es noch treffen."),
("phone","Erst dann das Telefon. Eins, eins, zwei. Sag als Erstes: Auto auf dem Gleis. Dann: wo. Ort, Straße, Bahnübergang. ~ Und das gilt auch, wenn noch gar kein Licht leuchtet. Erst raus. Dann anrufen."),
("again","Und jetzt noch einmal. Dieselbe Straße. Dasselbe Auto. Dieselben {26|sechsundzwanzig} Sekunden."),
("replay","Sekunde {0.|null.} Gelb. Der Motor ist aus. Ein Startversuch. ~ Nichts. Raus. ~ Sekunde {8.|acht.} Du stehst auf der Straße. ~ Sekunde {12.|zwölf.} Die Schranken senken sich, und du läufst schon. Weg vom Gleis, schräg dem Zug entgegen. ~ Sekunde {18.|achtzehn.} Die Schranken sind unten. Du hast das Telefon in der Hand. ~~ Sekunde {26.|sechsundzwanzig.} ~~ Es war nur ein Auto."),
("back","Und damit zurück nach Mönchengladbach, zum ersten Weihnachtstag. Der Mann hat nicht um sein Auto gekämpft, bis der Zug kam. Er hat es stehen lassen, ist zu Fuß in Sicherheit gegangen und hat den Notruf gewählt. ~ Die Regionalbahn kam erst einige hundert Meter weiter zum Stehen. Das Auto war Schrott. Verletzt wurde niemand."),
("rules","Am besten kommt es aber gar nicht so weit. Drei Regeln. Erstens: Fahr nur los, wenn hinter dem Gleis Platz für dein ganzes Auto ist. Sonst warte vor dem Andreaskreuz. Zweitens: Leuchtet Gelb oder Rot, bleibst du stehen. Auch wenn die Schranke noch oben ist. Du weißt jetzt, wie wenig danach noch kommt. Drittens: Ein Zug ist durch, und die Schranken bleiben unten? Dann rechne mit einem zweiten."),
("harm","Ein Bahnübergang sieht harmlos aus. Zwei Schienen, ein Stück Asphalt, ein paar Sekunden Fahrt. Und doch ist er einer der wenigen Orte, an denen niemand mehr für dich bremsen kann."),
("final","Stell dir vor, du stehst dort. Der Motor läuft. Vor dir ist die Schranke zu. ~ Hättest du Gas gegeben? ~~ Schreib es ehrlich in die Kommentare. Und abonniere den Kanal, wenn du wissen willst, was in der Sekunde davor geschieht."),
]]
def norm(s): return re.sub(r"[^a-zäöüß]", "", s.lower())
def words(seg):
    out = []
    for sid, t in seg:
        for tok in re.findall(r"\{[^}]*\}\S*|\S+", t):
            if set(tok) == {"~"}: out.append({"seg": sid, "pause": 0.55 if tok == "~" else 1.5}); continue
            m = re.match(r"\{([^|]*)\|([^}]*)\}(.*)", tok); cap, spk = (m[1] + m[3], m[2] + m[3]) if m else (tok, tok); out.append({"seg": sid, "text": cap, "spoken": spk})
    return out
if "--check" in sys.argv:
    md = open(ROOT + "/../BAHNUEBERGANG_OVOZ_MATNI.md").read(); blocks = re.findall(r"```\n(.*?)```", md, re.S)
    for n, (b, s) in enumerate(zip(blocks, SEG)):
        a = norm(re.sub(r"\[[^\]]*\]", " ", b)); c = norm("".join(w.get("spoken", "") for w in words(s))); i = next((i for i, (x, y) in enumerate(zip(a, c)) if x != y), min(len(a), len(c))); print("part", n + 1, "same text" if a == c else (a[i-20:i+30], c[i-20:i+30]))
    sys.exit()
def estimate(W):
    res, t, prev = [], 0.3, None
    for w in W:
        if prev and w["seg"] != prev: t += 0.75
        prev = w["seg"]
        if "pause" in w: t += w["pause"]; continue
        d = 0.07 + 0.058 * len(norm(w["spoken"])); res.append({"seg": w["seg"], "text": w["text"], "start": t * .9, "end": (t + d) * .9}); t += d + 0.03 + (0.42 if re.search(r"[.!?:]$", w["spoken"]) else 0.16 if w["spoken"].endswith(",") else 0)
    return res, t * .9 + 0.3
def align(W, isl):
    from num2words import num2words
    ac, at = [], []
    for i in isl:
        n = norm(re.sub(r"\d+", lambda m: num2words(int(m.group()), lang="de"), i["text"]))
        for k, c in enumerate(n): ac.append(c); at.append(i["start"] + (i["end"] - i["start"]) * (k + 0.5) / max(1, len(n)))
    ws = [w for w in W if "text" in w]; sc, sw = [], []
    for j, w in enumerate(ws):
        for c in norm(w["spoken"]): sc.append(c); sw.append(j)
    st = [None] * len(sc)
    for a, b, n in difflib.SequenceMatcher(None, "".join(sc), "".join(ac), autojunk=False).get_matching_blocks():
        for k in range(n): st[a + k] = at[b + k]
    miss = []
    for j, w in enumerate(ws):
        ts = [st[i] for i in range(len(sc)) if sw[i] == j and st[i] is not None]; w["start"], w["end"] = (ts[0] - 0.03, ts[-1] + 0.05) if ts else (None, None)
        if not ts: miss.append(w["text"])
    for j, w in enumerate(ws):
        if w["start"] is None:
            p = next((ws[i]["end"] for i in range(j - 1, -1, -1) if ws[i]["end"] is not None), 0.0); q = next((ws[i]["start"] for i in range(j + 1, len(ws)) if ws[i]["start"] is not None), p + 0.4); w["start"], w["end"] = p + 0.02, max(p + 0.1, q - 0.02)
    print("  words", len(ws), "without match", miss); return ws
off, out, parts = 0.0, [], []
for n, s in enumerate(SEG, 1):
    W = words(s); isl, mp3 = f"{AU}isl{n}.json", f"{AU}teil{n}.mp3"; ok = os.path.exists(isl) and os.path.exists(mp3)
    if ok: L = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3])); ws = align(W, json.load(open(isl)))
    else: ws, L = estimate(W)
    print("part", n, "aligned" if ok else "estimated", "offset", round(off, 2), "length", round(L, 2)); parts.append({"start": round(off, 3), "len": round(L, 3), "voiced": ok})
    out += [{"seg": w["seg"], "text": w["text"], "start": round(w["start"] + off, 3), "end": round(w["end"] + off, 3)} for w in ws]; off += L + JOIN
D = ROOT + "/src/videos/bahnuebergang/"; json.dump(out, open(D + "words.json", "w"), ensure_ascii=False, separators=(",", ":")); json.dump(parts, open(D + "parts.json", "w")); print("total", round(off - JOIN, 1))
