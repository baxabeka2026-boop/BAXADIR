// Timeline: segment start/end (seconds), estimated word timings for captions, and the in-story clock.
import { SEGMENTS, Seg } from "./script";
import type { Word } from "../../shared/WordCaptions";

export const FPS = 30;
export const LEAD = 0.6; // silence before the first word

export type Placed = Seg & { start: number; end: number; speechEnd: number };

// Real voiceover (ElevenLabs, aligned with Whisper -> words.json). The video adds silence the voice file lacks:
// LEAD at the start, GAPS after given voice times (the black hold after the impact), TAIL at the end.
import ALIGNED from "./words.json";
type AW = { seg: string; text: string; start: number; end: number };
const AWS = ALIGNED as AW[];
export const GAPS: { after: number; add: number }[] = [{ after: 139.95, add: 3.7 }];
export const TAIL = 3.5;
/** voice-file time -> video time */
export const v2t = (t: number) => LEAD + t + GAPS.filter((g) => t >= g.after).reduce((a, g) => a + g.add, 0);

export const PLACED: Placed[] = (() => {
  const ids = SEGMENTS.map((s) => s.id);
  const first = (id: string) => AWS.find((w) => w.seg === id)!;
  const last = (id: string) => [...AWS].reverse().find((w) => w.seg === id)!;
  return SEGMENTS.map((s, i) => {
    const start = i === 0 ? 0 : v2t((last(ids[i - 1]).end + first(s.id).start) / 2);
    const end = i === ids.length - 1 ? v2t(last(s.id).end) + TAIL : v2t((last(s.id).end + first(ids[i + 1]).start) / 2);
    return { ...s, start, end, speechEnd: v2t(last(s.id).end) };
  });
})();

export const TOTAL_SEC = PLACED[PLACED.length - 1].end;
export const TOTAL_FRAMES = Math.ceil(TOTAL_SEC * FPS);

export const WORDS: Word[] = AWS.map((w) => ({ text: w.text, start: v2t(w.start), end: v2t(w.end) }));

export const segAt = (t: number): Placed => PLACED.find((s) => t >= s.start && t < s.end) ?? PLACED[PLACED.length - 1];

// in-story clock (seconds after 23:34:00) per segment: [atStart, atSpeechEnd]
const CLOCK: Record<string, [number, number]> = {
  "07": [42, 55], "08": [56, 62], "09": [63, 72], "10": [73, 83], "11": [84, 92],
};
export const clockAt = (t: number): number | null => {
  const s = segAt(t);
  const c = CLOCK[s.id];
  if (!c) return null;
  const k = Math.min(1, Math.max(0, (t - s.start) / Math.max(0.1, s.speechEnd - s.start)));
  return Math.floor(c[0] + (c[1] - c[0]) * k);
};
export const fmtClock = (sec: number) => {
  const m = 34 + Math.floor(sec / 60);
  const s = sec % 60;
  return `23:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};
