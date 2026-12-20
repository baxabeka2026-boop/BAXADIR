// Eschede timeline (same model as Lathen).
// Timeline: segment placement, caption word timings, cross-fade windows.
// Estimate mode (words.json empty): RATE words/s + pauses. Voice mode: words.json = aligned words of the real voiceover
// ({seg,text,start,end} in voice-file seconds); GAPS adds silence the voice file lacks (e.g. the black hold after impact).
import { SEGMENTS, Seg, RATE, PAUSE } from "./script";
import ALIGNED from "./words.json";
import type { Word } from "../../shared/WordCaptions";

export const FPS = 30;
export const LEAD = 0.3;
export type Placed = Seg & { start: number; end: number; speechEnd: number };
type AW = { seg: string; text: string; start: number; end: number };
const AWS = ALIGNED as AW[];
export const VOICE_MODE = AWS.length > 0;

// voice mode settings (voice-file seconds)
export const GAPS: { after: number; add: number }[] = [{ after: 11.5, add: 0.9 }, { after: 151.3, add: 3.2 }];
export const TAIL = 3.5;
export const v2t = (t: number) => LEAD + t + GAPS.filter((g) => t >= g.after).reduce((a, g) => a + g.add, 0);

const estWords: { seg: string; text: string; start: number; end: number }[] = [];
const estimate = (): Placed[] => {
  let t = LEAD;
  return SEGMENTS.map((s) => {
    const start = t;
    const tokens = s.text.match(/\[[^\]]*\]|[^\s\[]+/g) || [];
    for (const tok of tokens) {
      if (tok.startsWith("[")) { if (/pause/.test(tok)) t += PAUSE; continue; }
      estWords.push({ seg: s.id, text: tok, start: t, end: t + 0.92 / RATE });
      t += 1 / RATE;
    }
    const speechEnd = t;
    t += 0.6 + (s.extra ?? 0);
    return { ...s, start, end: t, speechEnd };
  });
};
const fromVoice = (): Placed[] => {
  const ids = SEGMENTS.map((s) => s.id);
  const first = (id: string) => AWS.find((w) => w.seg === id)!;
  const last = (id: string) => [...AWS].reverse().find((w) => w.seg === id)!;
  return SEGMENTS.map((s, i) => {
    const start = i === 0 ? 0 : v2t((last(ids[i - 1]).end + first(s.id).start) / 2);
    const end = i === ids.length - 1 ? v2t(last(s.id).end) + TAIL : v2t((last(s.id).end + first(ids[i + 1]).start) / 2);
    return { ...s, start, end, speechEnd: v2t(last(s.id).end) };
  });
};

export const PLACED: Placed[] = VOICE_MODE ? fromVoice() : estimate();
export const TOTAL_SEC = PLACED[PLACED.length - 1].end;
export const TOTAL_FRAMES = Math.ceil(TOTAL_SEC * FPS);
export const WORDS: Word[] = VOICE_MODE ? AWS.map((w) => ({ text: w.text, start: v2t(w.start), end: v2t(w.end) })) : estWords.map(({ text, start, end }) => ({ text, start, end }));

export const segIndexAt = (t: number) => { const i = PLACED.findIndex((s) => t >= s.start && t < s.end); return i < 0 ? PLACED.length - 1 : i; };
