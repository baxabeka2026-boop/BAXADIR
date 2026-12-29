#!/usr/bin/env python3
"""Kaprun: caption words with times -> src/videos/kaprun/words.json [{seg,text,start,end}].
  ka_words.py                      estimate (until the voice arrives)
  ka_words.py --align islands.json [--hole seg:n seg2 a b] aligned to the ASR islands [{text,start,end}] of the joined voice file (seconds)
Caption text differs from the spoken text only for numbers: {caption|spoken}."""
import json, re, sys, difflib, os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SEG = [
("hook","Ein Heizlüfter. Ein Gerät für die Wohnung. ~ Für Fahrzeuge ist es nicht zugelassen. Trotzdem steckt es in diesem Zug. ~ {155|Hundertfünfundfünfzig} Menschen sterben. Nur zwölf entkommen. Weil sie dorthin laufen, wo es brennt."),
("title","Kaprun, Österreich. {11.|Elfter} November {2000.|zweitausend.} ~ Die größte Katastrophe in Österreich seit dem Zweiten Weltkrieg."),
("glacier","Über dem Ort Kaprun, im Salzburger Land, liegt ein Gletscher: das Kitzsteinhorn. Hier fährt man Ski, wenn unten im Tal noch Herbst ist. ~ Und einer der Wege nach oben führt nicht über den Berg. Er führt mitten hindurch."),
("bahn","Seit {1974|neunzehnhundertvierundsiebzig} fährt hier eine Standseilbahn, die Gletscherbahn Kaprun {2.|zwei.} Zwei Züge, verbunden durch ein Stahlseil, fünf Zentimeter dick. Fährt der eine hinauf, kommt der andere herunter. Einen eigenen Motor haben die Züge nicht. Gezogen werden sie von einer Winde, oben am Berg."),
("line","Fast vier Kilometer ist die Strecke lang. Mehr als drei davon liegen im Tunnel. Eine enge Röhre, steil wie eine Treppe. ~ Ohne Notbeleuchtung. Ohne Entlüftung."),
("cars","In den {90er-Jahren|Neunzigerjahren} bekommt die Bahn neue, moderne Wagen. Und in die Führerstände kommt etwas, dem niemand Beachtung schenkt: kleine Heizlüfter, gegen die Kälte."),
("board","Es ist Samstag, kurz vor neun. In der Talstation drängen sich Skifahrer und Snowboarder in den Zug. Väter mit ihren Kindern. Freunde. Ein Skiclub aus Bayern. {161|Hunderteinundsechzig} Fahrgäste und ein Wagenbegleiter. ~ {9:02|Neun} {Uhr.|Uhr zwei.} Die Türen schließen. Der Zug fährt an."),
("ends","Der Wagenbegleiter steht ganz vorn, im oberen Führerstand. ~ Am anderen Ende des Zuges gibt es einen zweiten. Er ist leer. Und genau dort läuft der Heizlüfter."),
("smoke","Schon nach etwa {20|zwanzig} Metern bemerkt ein Fahrgast Rauch. Nur ein wenig, hinten, am leeren Führerstand. So berichten es später Augenzeugen. ~ Eine Notbremse gibt es nicht. Eine Sprechanlage auch nicht. Hinten sieht man den Rauch. Der Mann vorn weiß von nichts."),
("ahead","Noch fährt der Zug im Freien, unter offenem Himmel. Vor ihm: ein schwarzes Loch im Berg. ~ Hier draußen wäre noch Luft. Hier draußen wäre noch Zeit. Das ist sie. Die Sekunde davor. ~~ Dann verschluckt ihn der Tunnel."),
("fire","Im leeren Führerstand, am Heizlüfter, bricht Feuer aus. Kunststoff brennt. Leitungen platzen. Hydrauliköl schießt heraus, unter hohem Druck, insgesamt {180|hundertachtzig} Liter. Das Feuer breitet sich rasend schnell aus. ~ Durch das Leck fällt der Druck. Und die Technik tut genau das, wofür sie gebaut wurde: Sie bremst. Der Zug bleibt stehen. Rund {600|sechshundert} Meter tief im Tunnel."),
("call","Es ist etwa {9:10|neun} {Uhr.|Uhr zehn.} Die Leitstelle fragt nach: Warum steht der Zug? ~ Der Wagenbegleiter antwortet, er habe ihn nicht angehalten. Erst nach Minuten erkennt er das Feuer. Die Anweisung lautet: Türen von Hand öffnen, eine nach der anderen. Dann bricht der Kontakt ab."),
("dark","Die Flammen zerstören ein Starkstromkabel neben den Schienen. Im Skigebiet fällt der Strom aus. ~ Im Tunnel ist es stockdunkel."),
("fists","Die Fahrgäste können die Türen nicht selbst öffnen. Also schlagen sie auf die Fenster ein. Mit Skistöcken. Mit Skischuhen. Mit bloßen Händen. Doch die Scheiben sind aus zähem Kunststoff. ~ Nothämmer gibt es keine."),
("window","Ganz hinten, nah am Feuer, gibt ein Fenster nach. Zwölf Menschen zwängen sich hinaus. ~ Unter ihnen das Feuer. Über ihnen mehr als zweieinhalb Kilometer Tunnel. Nach oben? Oder nach unten?"),
("choice","Jeder Instinkt sagt: weg von den Flammen. Also nach oben. ~ Doch unter den zwölf ist ein freiwilliger Feuerwehrmann. Und er rät zum Gegenteil. Nach unten. Am Feuer vorbei."),
("chimney","Um zu verstehen, warum das richtig ist, muss man sich den Berg von innen ansehen. ~ Der Tunnel ist eine steile Röhre, unten offen, oben offen. Heiße Luft steigt auf. Und sie zieht von unten frische Luft nach. Genau so funktioniert ein Kamin. ~ Oberhalb des Feuers: Hitze und giftiger Rauch. Unterhalb des Feuers: Luft zum Atmen."),
("pass","Die zwölf drängen sich am brennenden Führerstand vorbei. Schritt für Schritt, in Skischuhen, durch die Dunkelheit. ~ Dann, weit unten: ein heller Punkt. Tageslicht. Zwölf Menschen stehen wieder unter freiem Himmel."),
("rescue","Um Viertel nach neun rückt die Feuerwehr Kaprun aus. Später bringen Hubschrauber Retter auf den Berg. ~ Doch aus diesem Zug wird niemand mehr gerettet."),
("flee","Viele sterben noch in den Wagen. Wer hinauskommt, flieht nach oben, weg vom Feuer. Es ist das, was fast jeder von uns tun würde. ~ Der Rauch ist schneller. ~~"),
("counter","Und er tötet nicht nur in diesem Zug. Beide Züge hängen am selben Seil. Bleibt der eine stehen, steht auch der andere. Weiter oben im Tunnel ist jetzt der Gegenzug gefangen. An Bord: sein Wagenbegleiter und ein einziger Fahrgast. Auch sie sterben im Rauch."),
("top","In der Bergstation fällt eine Brandschutztür automatisch zu. Doch dann versuchen Menschen, aus dem Tunnel zu fliehen. Die Tür wird von Hand geöffnet. Und sie bleibt offen. ~ Der Rauch dringt in die Station. Drei weitere Menschen sterben, mehr als zwei Kilometer vom Feuer entfernt."),
("toll","{155|Hundertfünfundfünfzig} Tote. {92|Zweiundneunzig} kamen aus Österreich, {37|siebenunddreißig} aus Deutschland, die anderen aus sechs weiteren Ländern. ~ Zwölf Überlebende."),
("how","Wie kann ein Zug brennen, der keinen Motor hat und keinen Tropfen Benzin? ~ Der Führerstand ist bis auf das Stahlskelett verbrannt. Aber es gibt einen Zwilling: den Gegenzug. Baugleich. Und unbeschädigt. An ihm beginnt die Spurensuche."),
("s1","Spur eins: die Bestellung. Gewollt war ein Heizlüfter für die Industrie, geprüft und genehmigt. Doch der war nicht lieferbar. Also kam ein anderer, gebaut für die Wohnung. ~ Er wurde zerlegt und umgebaut. Damit erloschen seine Prüfzeichen, stellt der Prüfverband später fest. Und die Anleitung, die man der Bahn übergab? Sie gehörte zu einem anderen Gerät."),
("s2","Spur zwei: das Öl. Direkt am Heizlüfter verliefen Leitungen aus Kunststoff. Darin: brennbares Hydrauliköl, unter hohem Druck. Eine Heizung. Daneben Öl. In einem Raum, in dem auf dem Weg nach oben niemand sitzt. ~ Noch sechs Jahre später finden deutsche Kriminaltechniker Reste von Hydrauliköl in einem der Heizlüfter."),
("s3","Spur drei: die Stille. Kein Rauchmelder. Kein Feuerlöscher bei den Fahrgästen. Keine Notbremse. Keine Sprechanlage. ~ Warum? Weil man ein Feuer in dieser Bahn für ausgeschlossen hielt."),
("s4","Und Spur vier ist gar kein Gegenstand. Sie ist ein Wort. Fahrzeug. Der Hersteller hatte gewarnt: nicht für Fahrzeuge. Doch nach österreichischem Recht war dieser Zug kein Fahrzeug, sondern ein Fahrbetriebsmittel. ~ Ein Zug mit {162|hundertzweiundsechzig} Menschen. Und auf dem Papier ist er kein Fahrzeug."),
("court","In Salzburg stehen {16|sechzehn} Angeklagte vor Gericht. Im Februar {2004|zweitausendvier} fällt das Urteil. ~ {16|Sechzehn} Freisprüche. Das Gericht sieht den Fehler im Gerät selbst: feine Risse, ein Fehler aus der Herstellung, von außen nicht zu erkennen. Ausgetretenes Öl sei nicht die Ursache."),
("heil","Doch auch in Deutschland wird ermittelt, in Heilbronn. Und dort kommt man zu einem anderen Ergebnis. Das Gerät hatte keinen Defekt. Falsch war der Einbau. Mit einem geeigneten Heizlüfter hätte sich das Unglück vermeiden lassen. ~ Zwei Länder. Zwei Antworten. Und niemand wird verurteilt."),
("since","Eines aber hat sich geändert. Nach Kaprun fordern Experten Brandmelder, automatische Löschanlagen und eine Verbindung zum Zugführer. Diese Vorschläge werden später Gesetz."),
("memorial","Die Bahn fährt nie wieder. Der Tunnel ist verschlossen. ~ Gegenüber der Talstation steht heute ein langes, stilles Gebäude. Seine Form erinnert an einen Zug. In den Wänden: {155|hundertfünfundfünfzig} schmale Fenster aus farbigem Glas. Jedes trägt einen Namen. ~~"),
("sum","Ein kleines Gerät. Ein wenig Öl. Ein Wort auf dem Papier. ~ Jedes für sich sieht harmlos aus. Zusammen kosten sie {155|hundertfünfundfünfzig} Menschen das Leben."),
("ask","Und eine Frage bleibt. Du stehst im Dunkeln. Unter dir das Feuer. Über dir der Tunnel. ~ In welche Richtung wärst du gelaufen?"),
("sub","Schreib es in die Kommentare. Und abonniere den Kanal, wenn du wissen willst, was in der Sekunde davor geschah."),
]
def words():
    out = []
    for sid, t in SEG:
        for tok in re.findall(r"\{[^}]*\}\S*|\S+", t):
            if set(tok) == {"~"}: out.append({"seg": sid, "pause": 0.55 if tok == "~" else 1.5}); continue
            m = re.match(r"\{([^|]*)\|([^}]*)\}(.*)", tok); cap, spk = (m[1] + m[3], m[2] + m[3]) if m else (tok, tok); out.append({"seg": sid, "text": cap, "spoken": spk})
    return out
W = words()
def norm(s): return re.sub(r"[^a-zäöüß]", "", s.lower())
if "--check" in sys.argv:  # the spoken text must equal the script the user voices
    v = re.sub(r"\[[^\]]*\]|===", " ", open(ROOT + "/src/videos/kaprun/voice_de.txt").read()); a = norm(v); b = norm("".join(w.get("spoken", "") for w in W))
    print("same text" if a == b else [(a[i-20:i+30], b[i-20:i+30]) for i in [next((i for i, (x, y) in enumerate(zip(a, b)) if x != y), min(len(a), len(b)))]]); sys.exit()
res = []; est = []; t, prev = 0.3, None
for w in W:
    if prev and w["seg"] != prev: t += 0.75
    prev = w["seg"]
    if "pause" in w: t += w["pause"]; continue
    d = 0.07 + 0.058 * len(norm(w["spoken"])); est.append({"seg": w["seg"], "text": w["text"], "start": round(t * .8, 3), "end": round((t + d) * .8, 3)}); t += d + 0.03 + (0.42 if re.search(r"[.!?:]$", w["spoken"]) else 0.16 if w["spoken"].endswith(",") else 0)
if "--align" in sys.argv:
    isl = json.load(open(sys.argv[sys.argv.index("--align") + 1])); from num2words import num2words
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
    miss = 0
    for j, w in enumerate(ws):
        ts = [st[i] for i in range(len(sc)) if sw[i] == j and st[i] is not None]
        w["start"], w["end"] = (ts[0] - 0.03, ts[-1] + 0.05) if ts else (None, None); miss += not ts
    for j, w in enumerate(ws):
        if w["start"] is None:
            p = next((ws[i]["end"] for i in range(j - 1, -1, -1) if ws[i]["end"] is not None), 0.0); q = next((ws[i]["start"] for i in range(j + 1, len(ws)) if ws[i]["start"] is not None), p + 0.4); w["start"], w["end"] = p + 0.02, max(p + 0.1, q - 0.02)
    res = [{k: (round(w[k], 3) if k in ("start", "end") else w[k]) for k in ("seg", "text", "start", "end")} for w in ws]; print("words", len(ws), "without match", miss)
    if "--hole" in sys.argv:  # --hole seg:n seg2 a b : words after the n-th of seg up to the end of seg2 are not voiced yet, squeeze their estimate into a..b
        k = sys.argv.index("--hole"); seg, _, cnt = sys.argv[k + 1].partition(":"); g2 = sys.argv[k + 2]; a, b = map(float, sys.argv[k + 3:k + 5]); m = min(i for i, r in enumerate(res) if r["seg"] == seg) + int(cnt); n = max(i for i, r in enumerate(res) if r["seg"] == g2) + 1; z, y = est[m]["start"], est[n - 1]["end"]; f = (b - a) / (y - z)
        res[m:n] = [{**e, "start": round(a + (e["start"] - z) * f, 3), "end": round(a + (e["end"] - z) * f, 3)} for e in est[m:n]]; print("hole", res[m]["text"], "...", res[n - 1]["text"], "scale", round(f, 3))
else: res = est; print("estimate", len(res), "words", round(t * .8, 1), "s")
json.dump(res, open(ROOT + "/src/videos/kaprun/words.json", "w"), ensure_ascii=False, separators=(",", ":"))
