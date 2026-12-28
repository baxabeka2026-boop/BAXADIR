// Dump the Wuppertal cut list and voice placement for the sound script.
import { CARDS, CUT_LIST } from "../src/videos/wuppertal/Wuppertal";
import { GAPS, LEAD, segEnd, segStart, at, TOTAL_FRAMES, TOTAL_SEC, WORDS } from "../src/videos/wuppertal/timeline";
const w = (s: Parameters<typeof at>[0], x: string, n = 0) => at(s, x, n);
console.log(JSON.stringify({ total: TOTAL_SEC, frames: TOTAL_FRAMES, lead: LEAD, gaps: GAPS, cuts: CUT_LIST, cards: CARDS, words: WORDS, hit: segEnd("hook") + 0.12, lampOff: w("hook", "bleibt"), splash: w("history", "Er") - 0.5, free: w("night", "freigegeben"), stampFree: w("s3", "Strecke") - 0.1, annul: w("court", "hebt") + 0.1, sentence: w("court", "vier", 1), noTest: w("s4", "Er") + 0.5, end: segStart("end"), endVoice: segEnd("end"), toll: segStart("toll") }));
