// Überlingen 2002 - narration (German) with voice-direction tags in [brackets].
// Tags are for the voice (ElevenLabs v3 style); they are stripped from the on-screen captions.
// Until the real voiceover arrives, each segment's length is estimated from its word count (RATE words/s)
// plus PAUSE seconds per [pause] tag. When the voiceover is in, set `dur` (seconds) per segment to the real length.

export type SceneKind =
  | "open" | "title" | "tu154" | "b757" | "map" | "radar" | "tcas" | "profile" | "impact" | "memorial" | "explain" | "chain" | "end";

export type Seg = { id: string; scene: SceneKind; text: string; dur?: number; extra?: number };

export const RATE = 2.3; // words per second, calm documentary German
export const PAUSE = 0.8;

export const SEGMENTS: Seg[] = [
  { id: "01", scene: "open", extra: 1.5,
    text: "[quiet, tense] Ein Juliabend über dem Bodensee. Kurz nach halb zwölf in der Nacht. [pause] Zwei Flugzeuge. Gleiche Höhe. Fast elf Kilometer über dem Wasser. [slow] Und nur ein einziger Mensch, der beide sehen kann." },
  { id: "02", scene: "title", extra: 1.5,
    text: "[serious] Überlingen, 1. Juli 2002. [pause] Die letzten fünfzig Sekunden." },
  { id: "03", scene: "tu154",
    text: "[calm, narrating] Das erste Flugzeug: eine Tupolew 154 der Bashkirian Airlines, unterwegs von Moskau nach Barcelona. An Bord: neunundsechzig Menschen. [soft] Fünfundvierzig davon sind Kinder aus Ufa, auf dem Weg in die Ferien nach Spanien. [thoughtful] Eigentlich sollten sie gar nicht in dieser Maschine sitzen. Sie hatten ihren Flug verpasst." },
  { id: "04", scene: "b757",
    text: "[matter-of-fact] Das zweite Flugzeug: eine Boeing 757 von DHL. Ein Frachtflug von Bergamo nach Brüssel. Nur zwei Piloten an Bord." },
  { id: "05", scene: "map",
    text: "[calm] Beide Maschinen fliegen auf Flugfläche dreihundertsechzig. Ihre Kurse kreuzen sich über dem Bodensee. [pause] Der Luftraum hier ist deutsch, aber überwacht wird er aus der Schweiz." },
  { id: "06", scene: "radar",
    text: "[serious] Zuständig ist die Flugsicherung Skyguide in Zürich. Und dort sitzt in dieser Nacht nur ein einziger Lotse am Radar. Sein Kollege macht Pause. [tense] Er betreut zwei Arbeitsplätze gleichzeitig, und ein verspäteter Airbus im Anflug auf Friedrichshafen hält ihn zusätzlich beschäftigt. [lower voice] Wegen Wartungsarbeiten ist das Haupttelefonsystem abgeschaltet, und die optische Konfliktwarnung am Radar funktioniert nicht." },
  { id: "07", scene: "tcas",
    text: "[building tension] Dreiundzwanzig Uhr vierunddreißig und zweiundvierzig Sekunden. In beiden Cockpits meldet sich das Kollisionswarnsystem TCAS. [faster] Sieben Sekunden später bemerkt auch der Lotse die Gefahr. Er weist die Tupolew an: sinken. Schnell." },
  { id: "08", scene: "tcas",
    text: "[urgent] Nur sieben Sekunden danach gibt TCAS eine klare Anweisung. Der Tupolew befiehlt es: steigen. Der Boeing: sinken. [pause] [slow, intense] Die Maschine sagt: hoch. Der Mensch am Boden sagt: runter." },
  { id: "09", scene: "profile",
    text: "[tense] Der Lotse wiederholt seine Anweisung. Die russische Crew gehorcht ihm und sinkt. [heavy] Die DHL-Piloten folgen ihrem TCAS und sinken ebenfalls." },
  { id: "10", scene: "radar",
    text: "[fast, nervous] Dann gibt der Lotse der Tupolew noch eine Verkehrsinformation, aber mit falscher Richtung. Er meldet das andere Flugzeug rechts. In Wahrheit kommt es von links. [pause] Die DHL-Crew meldet über Funk: TCAS-Sinkflug. Doch die Meldung geht unter." },
  { id: "11", scene: "impact", extra: 3.5,
    text: "[whispering] Beide Flugzeuge sinken. Direkt aufeinander zu. [very quietly] Dreiundzwanzig Uhr fünfunddreißig und zweiunddreißig Sekunden." },
  { id: "12", scene: "memorial",
    text: "[calm, heavy] In knapp elf Kilometern Höhe trifft das Leitwerk der Boeing den Rumpf der Tupolew. Die Trümmer stürzen bei Überlingen zu Boden. [long pause] Einundsiebzig Menschen sterben. Unter ihnen alle fünfundvierzig Kinder." },
  { id: "13", scene: "explain",
    text: "[explaining, calm] Warum folgte die Crew nicht dem System? [pause] Die Vorschriften waren damals nicht eindeutig. Was hat Vorrang, der Lotse oder TCAS? [emphasis] Dabei funktioniert TCAS nur, wenn beide Flugzeuge folgen. Es stimmt die Ausweichmanöver aufeinander ab: Einer steigt, der andere sinkt. Weicht nur einer ab, laufen beide in dieselbe Richtung." },
  { id: "14", scene: "chain",
    text: "[serious, slow] Die deutsche Bundesstelle für Flugunfalluntersuchung kam zu dem Ergebnis: Es war nicht ein einzelner Fehler, sondern eine Kette. Ein Lotse allein. Abgeschaltete Systeme. Unklare Regeln. [pause] [firm] Seitdem gilt weltweit: Wenn TCAS eine Ausweichanweisung gibt, wird sie befolgt. Immer. Auch gegen den Lotsen." },
  { id: "15", scene: "end", extra: 2.5,
    text: "[quiet] Fünfzig Sekunden. Mehr Zeit hatten sie nicht." },
];

export const stripTags = (t: string) => t.replace(/\[[^\]]*\]\s*/g, "").replace(/\s+/g, " ").trim();
export const pauses = (t: string) => (t.match(/\[(?:long )?pause\]/g) || []).length + (t.match(/\[long pause\]/g) || []).length;
export const words = (t: string) => stripTags(t).split(" ").filter(Boolean).length;
/** estimated spoken length (s) and the hold after it */
export const segDur = (s: Seg) => s.dur ?? (words(s.text) / RATE + pauses(s.text) * PAUSE + 0.7 + (s.extra ?? 0));
