// Dumps the timing of the Wuppertal Short for the sound script. usage: npx tsx scripts/wu_short_json.ts > out/wuppertal_short/cuts.json
import { CUE, CUT, GAP, LEAD, SHORT_WORDS, WU_SHORT_FRAMES } from "../src/videos/wuppertal/Short";
console.log(JSON.stringify({ total: WU_SHORT_FRAMES / 30, frames: WU_SHORT_FRAMES, lead: LEAD, gaps: [GAP], cuts: Object.entries(CUT).filter(([k]) => k !== "end").map(([id, from]) => ({ id, from })), words: SHORT_WORDS, ...CUE }));
