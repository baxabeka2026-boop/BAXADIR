// Dump the Lathen timeline (segments + sound cues + voice placement) as JSON for the sound-design generator.
import { PLACED, WORDS, TOTAL_SEC, LEAD, GAPS } from "../src/videos/lathen/timeline";
const wordAt = (segStart: number, segEnd: number, w: string) => WORDS.find((x) => x.start >= segStart - 0.01 && x.start < segEnd && x.text.startsWith(w))?.start ?? null;
const sc = (n: string) => PLACED.find((s) => s.scene === n)!;
const out = {
  total: TOTAL_SEC, lead: LEAD, gaps: GAPS,
  segs: PLACED.map((s) => ({ id: s.id, scene: s.scene, start: s.start, end: s.end, speechEnd: s.speechEnd, chapter: !!s.chapter })),
  cues: {
    hookCut: wordAt(PLACED[0].start, PLACED[0].end, "Und") ?? PLACED[0].start + (PLACED[0].speechEnd - PLACED[0].start) * 0.6,
    hookHit: PLACED[0].speechEnd + 0.15,
    impactHit: sc("impact").speechEnd + 0.1,
    release: sc("lock").start + (sc("lock").end - sc("lock").start) * 0.7,
  },
};
console.log(JSON.stringify(out));
