// Dump the Bad Aibling timeline (segments + sound cues) as JSON for the sound-design generator.
import { PLACED, WORDS, TOTAL_SEC } from "../src/videos/badaibling/timeline";
const wordAt = (segStart: number, segEnd: number, w: string) => WORDS.find((x) => x.start >= segStart - 0.01 && x.start < segEnd && x.text.startsWith(w))?.start ?? null;
const out = {
  total: TOTAL_SEC,
  segs: PLACED.map((s) => ({ id: s.id, scene: s.scene, start: s.start, end: s.end, speechEnd: s.speechEnd, chapter: !!s.chapter })),
  cues: {
    hookCut: wordAt(PLACED[0].start, PLACED[0].end, "Wenige"),
    hookHit: PLACED[0].speechEnd + 0.15,
    impactHit: PLACED.find((s) => s.scene === "impact")!.speechEnd + 0.1,
    wrongKey: (() => { const s = PLACED.find((p) => p.scene === "call")!; return s.start + (s.end - s.start) * 0.34; })(),
    zuSpaet: (() => { const s = PLACED.find((p) => p.scene === "call")!; return s.start + (s.end - s.start) * 0.84; })(),
    zs1: (() => { const s = PLACED.find((p) => p.scene === "signal")!; return s.start + (s.end - s.start) * 0.5; })(),
  },
};
console.log(JSON.stringify(out));
