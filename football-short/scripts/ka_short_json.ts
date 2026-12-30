// Timing of the Kaprun Short for the sound script. usage: npx tsx scripts/ka_short_json.ts > out/kaprun_short/cuts.json
import { CUE, CUTS, KA_SHORT_FRAMES, LEAD, SHORT_WORDS } from "../src/videos/kaprun/Short";
console.log(JSON.stringify({ total: KA_SHORT_FRAMES / 30, frames: KA_SHORT_FRAMES, lead: LEAD, cuts: CUTS.map(({ id, from, shot }) => ({ id, from: +from.toFixed(3), shot })), words: SHORT_WORDS, ...CUE }));
