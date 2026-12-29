// Dump the Kaprun cut list and voice placement for the sound script.
import { CARDS, CUT_LIST } from "../src/videos/kaprun/Kaprun";
import { GAPS, LEAD, TOTAL_FRAMES, TOTAL_SEC, WORDS } from "../src/videos/kaprun/timeline";
console.log(JSON.stringify({ total: TOTAL_SEC, frames: TOTAL_FRAMES, lead: LEAD, gaps: GAPS, cuts: CUT_LIST, cards: CARDS, words: WORDS }));
