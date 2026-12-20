// Dump the Eschede timeline (segments + sound cues + voice placement) as JSON for the sound-design generator.
import { PLACED, WORDS, TOTAL_SEC, LEAD, GAPS } from "../src/videos/eschede/timeline";
const sc = (n: string) => PLACED.find((s) => s.scene === n)!;
const wordAt = (n: string, w: string, nth = 0) => {
  const s = sc(n);
  const ws = WORDS.filter((x) => x.start >= s.start - 0.01 && x.start < s.end && x.text.replace(/[^\p{L}\d]/gu, "").startsWith(w));
  const x = ws[nth] ?? ws[0];
  return x ? x.start : s.start + (s.speechEnd - s.start) * 0.6;
};
const out = {
  total: TOTAL_SEC, lead: LEAD, gaps: GAPS,
  segs: PLACED.map((s) => ({ id: s.id, scene: s.scene, start: s.start, end: s.end, speechEnd: s.speechEnd, chapter: !!s.chapter })),
  cues: {
    hookCut: wordAt("hook", "Bis"),
    hookHit: sc("hook").speechEnd + 0.15,
    breakSnap: wordAt("break", "bricht") + 0.25,
    cabinCut: wordAt("break", "Ein", 1),
    cabinOut: wordAt("cabin", "Der", 1),
    pier: wordAt("bridge", "Pfeiler") + 0.2,
    impactBlack: sc("impact").speechEnd + 0.15,
  },
};
console.log(JSON.stringify(out));
