// Bahnuebergang: caption words (scripts/bu_words.py: aligned to the voice files, estimate for a part that has not arrived) plus added silences.
import ALIGNED from "./words.json";
import type { Word } from "../../shared/WordCaptions";
export const FPS = 30, LEAD = 0.4, TAIL = 9;
export type SegId = "hook" | "golm" | "mg" | "stats" | "contact" | "clock" | "min" | "see" | "speed" | "brake" | "calc" | "crash" | "tech" | "half" | "errs" | "mine" | "ask" | "drive" | "really" | "out" | "where" | "phone" | "again" | "replay" | "back" | "rules" | "harm" | "final";
const AWS = ALIGNED as { seg: SegId; text: string; start: number; end: number }[];
/** silence added between two segments (title, black holds); the sound scripts read the same list */
const HOLD: Partial<Record<SegId, number>> = { hook: 2.5, clock: 0.8, crash: 1.2, half: 0.35, mine: 0.5, drive: 1.6, really: 0.6, where: 0.9, phone: 0.6, again: 0.5, replay: 1, back: 0.6, rules: 0.7, harm: 0.9 };
/** and one inside a sentence pair: the train passes at second 26 before the last line of the replay */
const MID: [SegId, string, number][] = [["replay", "26.", 0.9]];
const gap = (i: number, add: number) => ({ after: i + 1 < AWS.length ? (AWS[i].end + AWS[i + 1].start) / 2 : AWS[i].end + 0.1, add });
export const GAPS = [...(Object.entries(HOLD) as [SegId, number][]).map(([s, add]) => gap(AWS.map((w) => w.seg).lastIndexOf(s), add)), ...MID.map(([s, t, add]) => gap(AWS.findIndex((w) => w.seg === s && w.text === t), add))].sort((a, b) => a.after - b.after);
export const v2t = (t: number) => LEAD + t + GAPS.filter((g) => t >= g.after).reduce((a, g) => a + g.add, 0);
export const WORDS: (Word & { seg: SegId })[] = AWS.map((w) => ({ seg: w.seg, text: w.seg === "stats" && w.text === "1993" ? "1993:\u200b" : w.text, start: v2t(w.start), end: v2t(w.end) }));
const clean = (s: string) => s.replace(/[^\p{L}\d-]/gu, "");
/** absolute start of the nth word in a segment that begins with w */
export const at = (seg: SegId, w: string, nth = 0) => { const l = WORDS.filter((x) => x.seg === seg && clean(x.text).startsWith(w)); if (!l[nth]) throw new Error(`word ${w} (${nth}) not in ${seg}`); return l[nth].start; };
export const segEnd = (seg: SegId) => { const l = WORDS.filter((x) => x.seg === seg); return l[l.length - 1].end; };
export const segStart = (seg: SegId) => WORDS.find((x) => x.seg === seg)!.start;
export const TOTAL_SEC = WORDS[WORDS.length - 1].end + TAIL;
export const TOTAL_FRAMES = Math.ceil(TOTAL_SEC * FPS);
