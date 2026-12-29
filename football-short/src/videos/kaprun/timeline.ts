// Kaprun 2000: caption words (scripts/ka_words.py: estimate until the voice arrives, then aligned) plus added silences.
import ALIGNED from "./words.json";
import type { Word } from "../../shared/WordCaptions";
export const FPS = 30, LEAD = 0.35, TAIL = 7.5;
export type SegId = "hook" | "title" | "glacier" | "bahn" | "line" | "cars" | "board" | "ends" | "smoke" | "ahead" | "fire" | "call" | "dark" | "fists" | "window" | "choice" | "chimney" | "pass" | "rescue" | "flee" | "counter" | "top" | "toll" | "how" | "s1" | "s2" | "s3" | "s4" | "court" | "heil" | "since" | "memorial" | "sum" | "ask" | "sub";
const AWS = ALIGNED as { seg: SegId; text: string; start: number; end: number }[];
/** silence added after a voice-file second (black holds) */
export const GAPS: { after: number; add: number }[] = [{ after: 15.2, add: 0.45 }, { after: 135.6, add: 0.8 }];
export const v2t = (t: number) => LEAD + t + GAPS.filter((g) => t >= g.after).reduce((a, g) => a + g.add, 0);
export const WORDS: (Word & { seg: SegId })[] = AWS.map((w) => ({ seg: w.seg, text: w.text, start: v2t(w.start), end: v2t(w.end) }));
const clean = (s: string) => s.replace(/[^\p{L}\d-]/gu, "");
/** absolute start of the nth word in a segment that begins with w */
export const at = (seg: SegId, w: string, nth = 0) => { const l = WORDS.filter((x) => x.seg === seg && clean(x.text).startsWith(w)); if (!l[nth]) throw new Error(`word ${w} (${nth}) not in ${seg}`); return l[nth].start; };
export const segEnd = (seg: SegId) => { const l = WORDS.filter((x) => x.seg === seg); return l[l.length - 1].end; };
export const segStart = (seg: SegId) => WORDS.find((x) => x.seg === seg)!.start;
export const TOTAL_SEC = WORDS[WORDS.length - 1].end + TAIL;
export const TOTAL_FRAMES = Math.ceil(TOTAL_SEC * FPS);
