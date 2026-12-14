// Bad Aibling 2016 - narration (German) with voice-direction tags in [brackets] (ElevenLabs v3 style).
// Tags are stripped from captions. Until the voiceover exists, lengths are estimated (RATE words/s + pauses).

export type SceneKind =
  | "hook" | "title" | "morning" | "map" | "block" | "desk" | "signal" | "approach" | "call" | "impact"
  | "rescue" | "layers" | "verdict" | "end";

export type Seg = { id: string; scene: SceneKind; chapter?: string; text: string; extra?: number };

export const RATE = 2.3;
export const PAUSE = 0.8;

export const SEGMENTS: Seg[] = [
  { id: "01", scene: "hook", extra: 0.4,
    text: "[quiet, ominous] Ein Mann sitzt allein in einem Stellwerk und spielt auf seinem Handy. [pause] [very quietly] Wenige Minuten später sterben zwölf Menschen." },
  { id: "02", scene: "title", extra: 1.2,
    text: "[serious] Bad Aibling, Oberbayern. 9. Februar 2016. [pause] Ein Gleis. Zwei Züge." },
  { id: "03", scene: "morning", chapter: "Kapitel 1 · Der Morgen",
    text: "[calm, narrating] Faschingsdienstag. Kurz vor sieben Uhr, draußen ist es noch dunkel. Auf der Mangfalltalbahn zwischen Holzkirchen und Rosenheim fahren die Pendlerzüge des Meridian. [soft] Weil Faschingsferien sind, sitzen weniger Schüler in den Zügen als sonst. [thoughtful] Das wird an diesem Morgen Leben retten." },
  { id: "04", scene: "map",
    text: "[matter-of-fact] Die Strecke ist eingleisig. Züge aus entgegengesetzten Richtungen können sich nur in Bahnhöfen begegnen. Einer wartet, der andere fährt vorbei." },
  { id: "05", scene: "block",
    text: "[explaining] Wer wann fahren darf, entscheidet der Fahrdienstleiter im Stellwerk Bad Aibling. Und ein Sicherungssystem, das genau eine Sache verhindern soll: [emphasis] dass zwei Züge gleichzeitig auf dasselbe Gleisstück fahren." },
  { id: "06", scene: "desk", chapter: "Kapitel 2 · Das Stellwerk",
    text: "[serious] An diesem Morgen hat der Fahrdienstleiter sein Handy in der Hand. Er spielt ein Online-Spiel, auch während er Züge steuert. [pause] Ein Zug hat Verspätung. Die Begegnung der beiden Züge muss neu geplant werden. [tense] Und genau hier verliert er den Überblick." },
  { id: "07", scene: "signal",
    text: "[tense, slow] Er will den Zug aus Holzkirchen weiter nach Kolbermoor schicken. Doch das Stellwerk verweigert die Fahrt. Das Signal bleibt rot. Das System weiß: Der Abschnitt ist nicht frei. [pause] [heavy] Der Fahrdienstleiter glaubt, die Strecke sei frei. Er stellt ein Ersatzsignal. Damit darf ein Zug im Ausnahmefall an einem roten Signal vorbeifahren. [emphasis] Mit einem einzigen Handgriff ist der Schutz aufgehoben." },
  { id: "08", scene: "approach", chapter: "Kapitel 3 · Die Kurve",
    text: "[building tension] Der Lokführer sieht das Ersatzsignal und fährt los, so wie es die Vorschrift verlangt. Aus der anderen Richtung kommt der Zug aus Kolbermoor. [faster] Zwei Züge auf einem Gleis. Dazwischen eine lange Kurve, Bäume, ein Hang. Die Lokführer können einander nicht sehen." },
  { id: "09", scene: "call",
    text: "[urgent] Im Stellwerk bemerkt der Fahrdienstleiter seinen Fehler. Er setzt einen Notruf ab. [fast, panicked] Doch er drückt die falsche Taste. Der Ruf erreicht die Lokführer nicht. Ein zweiter Versuch. [pause] [whispering] Zu spät." },
  { id: "10", scene: "impact", extra: 3.5,
    text: "[very quietly] In der Kurve stoßen die beiden Züge frontal zusammen." },
  { id: "11", scene: "rescue", chapter: "Kapitel 4 · Danach",
    text: "[calm, heavy] Zwölf Menschen sterben. Fast neunzig werden verletzt. [pause] Die Unfallstelle liegt zwischen einem Kanal und einem steilen Hang. Viele Retter kommen nur mit Booten und Hubschraubern heran." },
  { id: "12", scene: "layers",
    text: "[explaining, calm] Das Bittere: Die Technik hat funktioniert. Das Stellwerk hat die Fahrt verweigert. Die automatische Zugbeeinflussung hätte den Zug gebremst. [emphasis] Aber das Ersatzsignal ist dafür gemacht, genau diese Schutzschichten zu überstimmen. Es verlässt sich darauf, dass der Mensch im Stellwerk sich absolut sicher ist." },
  { id: "13", scene: "verdict",
    text: "[serious, slow] Das Landgericht Traunstein verurteilt den Fahrdienstleiter wegen fahrlässiger Tötung zu dreieinhalb Jahren Haft. [pause] Das Gericht stellt fest: Das Handyspiel hat ihn in den entscheidenden Minuten abgelenkt." },
  { id: "14", scene: "end", extra: 3.0,
    text: "[quiet] Ein Gleis. Zwei Züge. [pause] Und ein Moment, in dem niemand hinsah." },
];

export const stripTags = (t: string) => t.replace(/\[[^\]]*\]\s*/g, "").replace(/\s+/g, " ").trim();
