// Dump the Tenerife cut list and voice placement for the sound script.
import { CARDS, CUT_LIST } from "../src/videos/teneriffa/Teneriffa";
import { GAPS, LEAD, segEnd, segStart, at, TOTAL_FRAMES, TOTAL_SEC, WORDS } from "../src/videos/teneriffa/timeline";
console.log(JSON.stringify({ total: TOTAL_SEC, frames: TOTAL_FRAMES, lead: LEAD, gaps: GAPS, cuts: CUT_LIST, cards: CARDS, words: WORDS, hit: segEnd("hook") + 0.18, black: segEnd("lift") + 0.1, bomb: at("bomb", "explodiert") + 0.15, squeal: at("squeal", "Pfeifen"), okay: at("squeal", "Okay"), end: segStart("end") }));
