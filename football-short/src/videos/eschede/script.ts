// Eschede 1998 (ICE 884) - narration (German) with voice-direction tags in [brackets] (ElevenLabs v3 style).
// Tags are stripped from captions. Until the voiceover exists, lengths are estimated (RATE words/s + pauses).
// Facts checked (Wikipedia EN/DE summaries, t-online, Berliner Zeitung, Tagesspiegel, Irish Times, NASA safety message, aerointernational).

export type SceneKind =
  | "hook" | "title" | "ice" | "map" | "wheel" | "fatigue" | "morning" | "break" | "cabin" | "switches"
  | "bridge" | "impact" | "powercar" | "rescue" | "cause" | "clue1" | "clue2" | "clue3" | "clue4" | "clue5" | "chain"
  | "verdict" | "legacy" | "end";

export type Seg = { id: string; scene: SceneKind; chapter?: string; text: string; extra?: number };

export const RATE = 2.3;
export const PAUSE = 0.8;

export const SEGMENTS: Seg[] = [
  { id: "01", scene: "hook", extra: 0.4,
    text: "[quiet, intense] Ein Riss im Stahl. Kleiner als ein Fingernagel. [pause] Niemand sieht ihn. Niemand hört ihn. [very quietly] Bis der schnellste Zug Deutschlands mit zweihundert Stundenkilometern auf eine Brücke zurast." },
  { id: "02", scene: "title", extra: 1.2,
    text: "[serious] Eschede, Niedersachsen. 3. Juni 1998. [pause] Das schwerste Zugunglück in der Geschichte der Bundesrepublik." },
  { id: "03", scene: "ice", chapter: "Kapitel 1 · Der Stolz der Bahn",
    text: "[calm, narrating] Der ICE ist der Stolz der Deutschen Bahn. Seit 1991 fährt er mit bis zu zweihundertachtzig Stundenkilometern durchs Land. [pause] An diesem Mittwochmorgen ist der ICE 884 „Wilhelm Conrad Röntgen“ unterwegs von München nach Hamburg. An Bord: fast dreihundert Menschen." },
  { id: "04", scene: "map",
    text: "[matter-of-fact] Hinter Hannover führt die Strecke durch die Lüneburger Heide. Kurz vor dem Dorf Eschede, im Landkreis Celle, überquert eine Straßenbrücke die Gleise." },
  { id: "05", scene: "wheel",
    text: "[explaining] Das Problem steckt in den Rädern. Ursprünglich hatte der ICE Räder aus einem Stück, sogenannte Monoblockräder. Doch im Speisewagen vibrierte es, Fahrgäste beschwerten sich. [pause] Also baute man ein anderes Rad ein: innen ein Radkörper, darum ein Gummiring, außen ein dünner Stahlreifen. So kennt man es von Straßenbahnen. [emphasis] Doch ein ICE ist keine Straßenbahn." },
  { id: "06", scene: "fatigue",
    text: "[serious, slow] Mit jeder Umdrehung wird der Reifen gestaucht und wieder gedehnt. Hunderttausende Male am Tag. Und je weiter er abgefahren ist, desto dünner wird er. [pause] Von innen wächst ein Riss. Bei den Kontrollen bleibt er unentdeckt." },
  { id: "07", scene: "morning", chapter: "Kapitel 2 · Die Fahrt",
    text: "[calm] Kurz vor elf Uhr. Der ICE fährt mit rund zweihundert Stundenkilometern nach Norden. Ein ganz normaler Vormittag. [pause] Im ersten Wagen sitzt ein Fahrgast mit seiner Familie." },
  { id: "08", scene: "break",
    text: "[tense] Etwa sechs Kilometer vor Eschede bricht der Radreifen. [pause] Der Stahlring springt vom Rad und verkeilt sich unter dem Wagen. [fast] Ein Stück Metall schlägt von unten durch den Boden des ersten Wagens, mitten durch eine Armlehne." },
  { id: "09", scene: "cabin",
    text: "[nervous] Der Fahrgast steht auf und holt den Zugbegleiter, um ihm das Loch zu zeigen. Der Zug fährt weiter, zweihundert Stundenkilometer. Im Führerstand ahnt niemand etwas. [pause] [whispering] Noch knapp zwei Minuten bis Eschede." },
  { id: "10", scene: "switches", chapter: "Kapitel 3 · Die Brücke",
    text: "[building tension] Kurz vor der Brücke liegen zwei Weichen. [pause] Der lose Radreifen schlägt gegen die erste Weiche und reißt eine Schiene heraus, einen sogenannten Radlenker. Sie durchbohrt den Boden des ersten Wagens. [fast] Ein Radsatz entgleist und stellt die zweite Weiche um." },
  { id: "11", scene: "bridge",
    text: "[urgent] Die hinteren Wagen werden auf das Nachbargleis gelenkt. Der dritte Wagen schleudert seitlich gegen einen Pfeiler der Straßenbrücke. [pause] [very quietly] Zehn Uhr neunundfünfzig." },
  { id: "12", scene: "impact", extra: 3.5,
    text: "[whispering] Die Brücke stürzt ein. [pause] Die folgenden Wagen schieben sich mit voller Geschwindigkeit in die Trümmer. Wie eine Ziehharmonika." },
  { id: "13", scene: "powercar",
    text: "[heavy] Der vordere Triebkopf reißt ab und rollt noch rund drei Kilometer weiter, bis hinter den Bahnhof Eschede. Der Lokführer überlebt. [long pause] Hinter ihm liegt ein Trümmerfeld." },
  { id: "14", scene: "rescue", chapter: "Kapitel 4 · Danach",
    text: "[calm, heavy] Hunderte Helfer eilen nach Eschede. Feuerwehr, Rettungsdienste, Bundeswehr, Menschen aus dem Dorf. [pause] Einhunderteins Menschen sterben, darunter zwei Bahnarbeiter, die an der Brücke arbeiteten. Fast neunzig werden schwer verletzt." },
  { id: "15", scene: "cause", chapter: "Kapitel 5 · Die Spurensuche",
    text: "[serious] Wie kann ein einziges Rad hunderteins Menschenleben kosten? [pause] Die Ermittler gehen zurück, Schritt für Schritt. Und sie finden nicht einen Fehler. [emphasis] Sie finden eine Kette." },
  { id: "16", scene: "clue1",
    text: "[explaining] Spur eins: das Rad selbst. Das gummigefederte Rad stammt von der Straßenbahn. Für die Belastung bei Hochgeschwindigkeit wurde es nie ausreichend geprüft. [pause] [emphasis] Mit den alten Monoblockrädern wäre an diesem Tag nichts abgesprungen. Es gab dort keinen Reifen, der hätte abspringen können." },
  { id: "17", scene: "clue2",
    text: "[explaining] Spur zwei: der Verschleiß. Ein neuer Radreifen misst neunhundertzwanzig Millimeter. Abgefahren werden durfte er bis auf achthundertvierundfünfzig. [pause] Je dünner der Reifen, desto stärker wird er bei jeder Umdrehung verformt. [slow] Nach dem Unglück gilt eine neue Grenze: achthundertneunzig Millimeter." },
  { id: "18", scene: "clue3",
    text: "[serious] Spur drei: die Kontrolle. Der Riss wuchs von innen, dort, wo man ihn mit bloßem Auge nicht sieht. [pause] Bei den Prüfungen in der Werkstatt wurde er nicht entdeckt. [quiet] Ein Riss, nach dem niemand sucht, wird nicht gefunden." },
  { id: "19", scene: "clue4",
    text: "[tense] Spur vier: die zwei Minuten. Zwischen dem Bruch und der Brücke liegen etwa sechs Kilometer. Bei einer Schnellbremsung aus zweihundert Stundenkilometern steht ein ICE nach rund zwei Kilometern. [pause] [slow] Hätte der Zug sofort gebremst, als das Metall durch den Boden schlug, wäre er wohl lange vor den Weichen zum Stehen gekommen." },
  { id: "20", scene: "clue5",
    text: "[heavy] Spur fünf: die Brücke. Ihr Pfeiler stand direkt neben dem Gleis. Als der entgleiste Wagen dagegenschlug, gab er nach, und die Brücke stürzte auf den Zug. [pause] Die schwersten Zerstörungen entstanden genau dort, wo die Trümmer der Brücke lagen und die folgenden Wagen auffuhren." },
  { id: "21", scene: "chain",
    text: "[slow, firm] Fünf Stellen. An jeder einzelnen hätte die Kette reißen können. [pause] Ein anderes Rad. Eine strengere Grenze. Eine bessere Prüfung. Eine schnelle Bremsung. Eine Brücke ohne Pfeiler am Gleis. [quiet] An diesem Tag hat keine davon gehalten." },
  { id: "22", scene: "verdict",
    text: "[matter-of-fact] Fünf Jahre später, vor dem Landgericht Lüneburg: Das Verfahren gegen drei Ingenieure wird gegen Geldauflagen eingestellt. Niemand wird verurteilt. [pause] Viele Angehörige empfinden das bis heute als Unrecht." },
  { id: "23", scene: "legacy",
    text: "[thoughtful] Die Bahn tauscht innerhalb weniger Wochen alle gummigefederten Räder der ICE-Flotte aus. Wieder Räder aus einem Stück. [pause] [soft] In Eschede erinnert heute eine Gedenkstätte an die Opfer. Einhunderteins Kirschbäume. Einer für jeden Menschen." },
  { id: "24", scene: "end", extra: 3.0,
    text: "[quiet] Ein Riss, kleiner als ein Fingernagel. [pause] Und zwei Minuten, in denen niemand wusste, was unter dem Zug geschah." },
];

export const stripTags = (t: string) => t.replace(/\[[^\]]*\]\s*/g, "").replace(/\s+/g, " ").trim();
export const pauses = (t: string) => (t.match(/\[(?:long )?pause\]/g) || []).length + (t.match(/\[long pause\]/g) || []).length;
export const words = (t: string) => stripTags(t).split(" ").filter(Boolean).length;
export const segDur = (s: Seg) => words(s.text) / RATE + pauses(s.text) * PAUSE + 0.7 + (s.extra ?? 0);
