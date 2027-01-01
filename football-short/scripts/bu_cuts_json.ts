// npx tsx scripts/bu_cuts_json.ts: cut list, caption cards, gaps and sound cues of the level crossing film for the sound scripts
import { CARDS, checkCuts, clockAt, CUT_LIST } from "../src/videos/bahnuebergang/Bahn";
import { at, GAPS, LEAD, segEnd, segStart, TOTAL_FRAMES, TOTAL_SEC, WORDS } from "../src/videos/bahnuebergang/timeline";
checkCuts();
const clock: [number, number][] = []; for (let T = 0; T < TOTAL_SEC; T += 0.1) { const q = clockAt(T); if (q && q.o > 0.5) clock.push([+T.toFixed(2), +q.s.toFixed(3)]); }
console.log(JSON.stringify({ total: TOTAL_SEC, frames: TOTAL_FRAMES, lead: LEAD, gaps: GAPS, cuts: CUT_LIST, cards: CARDS, words: WORDS, clock, segs: Object.fromEntries([...new Set(WORDS.map((x) => x.seg))].map((s) => [s, [segStart(s), segEnd(s)]])), cue: { engineOff: at("hook", "Motor") - 0.15, mgHit: at("mg", "zerstört") - 0.08, hit: at("crash", "hier") + 0.22, brk: at("drive", "Fahr") - 0.08 + 0.55, brk2: at("really", "darf") - 0.08, hit2: at("where", "schleudert") - 0.08, r26: at("replay", "26") + 0.27 } }));
