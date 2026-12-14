// Timeline: segment start/end (seconds), estimated word timings for captions, and the in-story clock.
import { SEGMENTS, segDur, RATE, PAUSE, Seg } from "./script";
import type { Word } from "../../shared/WordCaptions";

export const FPS = 30;
export const LEAD = 0.6; // silence before the first word

export type Placed = Seg & { start: number; end: number; speechEnd: number };

export const PLACED: Placed[] = (() => {
  let t = LEAD;
  return SEGMENTS.map((s) => {
    const d = segDur(s);
    const p = { ...s, start: t, end: t + d, speechEnd: t + d - 0.7 - (s.extra ?? 0) };
    t += d;
    return p;
  });
})();

export const TOTAL_SEC = PLACED[PLACED.length - 1].end + 1.0;
export const TOTAL_FRAMES = Math.ceil(TOTAL_SEC * FPS);

/** estimated word timings (replace with real ones once the voiceover exists) */
export const WORDS: Word[] = (() => {
  const out: Word[] = [];
  for (const s of PLACED) {
    let t = s.start;
    const tokens = s.text.match(/\[[^\]]*\]|[^\s\[]+/g) || [];
    for (const tok of tokens) {
      if (tok.startsWith("[")) {
        if (/pause/.test(tok)) t += PAUSE * (/long/.test(tok) ? 2 : 1);
        continue;
      }
      const w = 1 / RATE;
      out.push({ text: tok, start: t, end: t + w * 0.92 });
      t += w;
    }
  }
  return out;
})();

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
