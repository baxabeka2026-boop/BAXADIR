// Lathen 2006 (Transrapid) - narration (German) with voice-direction tags in [brackets] (ElevenLabs v3 style).
// Tags are stripped from captions. Until the voiceover exists, lengths are estimated (RATE words/s + pauses).
// Facts checked against press reports (dpa/AFP via tt.com, leinetal24, taz, Landtag Niedersachsen); see LATHEN_YOUTUBE.md.

export type SceneKind =
  | "hook" | "title" | "track" | "map" | "explain" | "morning" | "control" | "lock" | "approach" | "impact"
  | "rescue" | "layers" | "verdict" | "legacy" | "end";

export type Seg = { id: string; scene: SceneKind; chapter?: string; text: string; extra?: number };

export const RATE = 2.3;
export const PAUSE = 0.8;

export const SEGMENTS: Seg[] = [
  { id: "01", scene: "hook", extra: 0.4,
    text: "[quiet, intense] Dieser Zug hat keine Räder. Er schwebt. Er kann nicht entgleisen. [pause] [very quietly] Und trotzdem sterben an diesem Morgen dreiundzwanzig Menschen." },
  { id: "02", scene: "title", extra: 1.2,
    text: "[serious] Lathen, Emsland. 22. September 2006. [pause] Ein Zug der Zukunft. Und ein Fahrzeug, das niemand mehr auf dem Schirm hat." },
  { id: "03", scene: "track", chapter: "Kapitel 1 · Die Teststrecke",
    text: "[calm, narrating] Zwischen Wiesen und Feldern im Emsland steht eine Strecke, wie es sie sonst nirgends in Deutschland gibt. Gut einunddreißig Kilometer Fahrweg aus Beton, auf Stelzen, mit einer Schleife an jedem Ende. [proud] Hier testet die Industrie den Transrapid. Deutschland will die Magnetschwebebahn in die ganze Welt verkaufen." },
  { id: "04", scene: "map",
    text: "[matter-of-fact] Die Versuchsanlage liegt zwischen Lathen und Dörpen, nicht weit von der niederländischen Grenze. Immer wieder fahren hier auch Besucher mit." },
  { id: "05", scene: "explain",
    text: "[explaining, fascinated] Das Prinzip ist einfach und genial. Der Zug umgreift den Fahrweg wie eine Klammer. Elektromagneten ziehen ihn von unten an den Träger heran, er schwebt etwa einen Zentimeter darüber. Der Motor steckt im Fahrweg selbst. [emphasis] Und weil er den Träger umklammert, kann der Transrapid nicht entgleisen." },
  { id: "06", scene: "morning", chapter: "Kapitel 2 · Der Morgen",
    text: "[calm] Jeden Morgen, bevor der Zug fährt, rollt ein Werkstattwagen über die Strecke. Ein Dieselfahrzeug, rund fünfzig Tonnen schwer. Arbeiter kontrollieren den Fahrweg und räumen Äste und Schmutz beiseite. [pause] An diesem Freitag ist der Wagen gegen acht Uhr losgefahren." },
  { id: "07", scene: "control",
    text: "[serious] Im Leitstand sitzen die Fahrdienstleiter. Die Regel ist klar: Solange der Werkstattwagen auf dem Fahrweg ist, darf der Transrapid nicht fahren. [pause] [heavy] Aber das Sicherungssystem kennt den Werkstattwagen nicht. Er ist dort nicht eingebunden. Ob die Strecke frei ist, wissen nur die Menschen im Leitstand." },
  { id: "08", scene: "lock",
    text: "[tense, slow] Für genau diesen Fall gibt es Sperren, einen Riegel im Leitsystem, der die Fahrt blockiert. [pause] An diesem Morgen wird keine verbindliche Sperre gesetzt. Gefunkt wird über verschiedene Systeme. [emphasis] Dann geben die Fahrdienstleiter die Fahrt frei. Der Werkstattwagen steht noch auf dem Fahrweg." },
  { id: "09", scene: "approach", chapter: "Kapitel 3 · Die Fahrt",
    text: "[building tension] Der Transrapid hebt ab. An Bord sind Mitarbeiter und Besucher. Er beschleunigt auf rund hundertsiebzig Stundenkilometer. [faster] Für die Menschen an Bord ist es eine Fahrt wie viele andere. [pause] [whispering] Vor ihnen, auf dem Betonträger, steht der Werkstattwagen." },
  { id: "10", scene: "impact", extra: 3.5,
    text: "[very quietly] Der Zug prallt mit voller Wucht auf das Fahrzeug." },
  { id: "11", scene: "rescue", chapter: "Kapitel 4 · Danach",
    text: "[calm, heavy] Dreiundzwanzig Menschen sterben. Elf werden verletzt. [pause] Es ist der erste tödliche Unfall einer Magnetschwebebahn. Rund zweihundert Helfer arbeiten an der Unglücksstelle, auf einem Fahrweg hoch über dem Boden." },
  { id: "12", scene: "layers",
    text: "[explaining, calm] Das Bittere: Der Transrapid war gebaut, um die Fehler der Technik auszuschließen. Er kann nicht entgleisen. Weil der Antrieb im Fahrweg steckt, können zwei Magnetzüge kaum zusammenstoßen. [emphasis] Doch gegen ein Hindernis, das das System nicht kennt, schützt nur eines: ein Mensch, der daran denkt." },
  { id: "13", scene: "verdict",
    text: "[serious, slow] Das Landgericht Osnabrück verurteilt zwei Fahrdienstleiter wegen fahrlässiger Tötung in dreiundzwanzig Fällen. Sie erhalten Bewährungsstrafen. [pause] Später stehen auch zwei Betriebsleiter vor Gericht." },
  { id: "14", scene: "legacy",
    text: "[reflective] Der Transrapid erholt sich davon nie. Das Projekt in München wird gestoppt, Ende zweitausendelf wird die Teststrecke stillgelegt. [pause] [quiet irony] Im Liniendienst fährt die deutsche Technik nur an einem Ort der Welt: in Shanghai." },
  { id: "15", scene: "end", extra: 3.0,
    text: "[quiet] Ein Zug, der nicht entgleisen kann. [pause] Und ein Fahrzeug, das niemand mehr auf dem Schirm hatte." },
];

export const stripTags = (t: string) => t.replace(/\[[^\]]*\]\s*/g, "").replace(/\s+/g, " ").trim();
