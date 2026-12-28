// The whole challenge as data. Change words, moves or tempo here; picture and sound both follow.
(function (g) {
  const DURATION = 30;
  const TEXT = {
    hook: "TOO EASY?", rule: ["20 PUSH-UPS.", "KEEP UP."],
    D: "DOWN", L: "ARCHER LEFT", R: "ARCHER RIGHT", C: "CLAP IT!", HL: "HOLD LEFT", HR: "HOLD RIGHT",
    hold: "HOLD IT...", plank: "PLANK.", plank2: "DON'T DROP.", last: "LAST ONE.",
    q1: "WHERE DID YOU", q2: "DROP?", cta: "COMMENT YOUR RANK", channel: "GUESS THE BALLER",
  };
  // [beat, move, holdBeats, clap?]  moves: D down, L / R archer, P plank
  const INTRO = { bpm: 126, beats: 6 };
  const RANKS = [
    { name: "ROOKIE", bpm: 126, beats: 8, col: "#2E7BFF", n: [[0, "D"], [2, "D"], [4, "L"], [6, "R"]] },
    { name: "ACADEMY", bpm: 132, beats: 8, col: "#14C9A0", n: [[0, "D"], [2, "D", 0, 1], [4, "D"], [6, "D", 0, 1]] },
    { name: "PRO", bpm: 138, beats: 12, col: "#8E52FF", n: [[0, "L", 2], [4, "R", 2], [8, "D"], [10, "D", 0, 1]] },
    { name: "LEGEND", bpm: 144, beats: 16, col: "#FF6B1F", n: [[0, "L"], [2, "R"], [4, "D", 0, 1], [6, "D", 0, 1], [8, "P", 7.2]] },
    { name: "GOAT", bpm: 150, beats: 10, col: "#FFC21E", n: [[0, "D", 0, 1], [2, "L"], [4, "R"], [8, "D"]] },
  ];
  const beats = [], notes = [], acts = [];
  let t = 0, n = 0;
  const ib = 60 / INTRO.bpm;
  for (let i = 0; i < INTRO.beats; i++) beats.push({ t: i * ib, d: ib, seg: -1, i });
  notes.push({ t: 2 * ib, k: "D", hold: 0, clap: 0, d: ib, n: 0, rank: 0 }); // one uncounted demo rep
  t = INTRO.beats * ib;
  RANKS.forEach((r, ri) => {
    const d = 60 / r.bpm;
    r.t0 = t; r.d = d; r.from = n + 1;
    for (let i = 0; i < r.beats; i++) beats.push({ t: t + i * d, d, seg: ri, i });
    r.n.forEach(([b, k, h, c]) => notes.push({ t: t + b * d, k, hold: (h || 0) * d, clap: c || 0, d, n: k === "P" ? n : ++n, rank: ri, plank: k === "P" }));
    r.to = n; t += r.beats * d; r.t1 = t;
  });
  const FIN = t, ed = 60 / 150;
  for (let i = 0; FIN + i * ed < DURATION; i++) beats.push({ t: FIN + i * ed, d: ed, seg: 5, i });
  const TOTAL = n;

  acts.push({ t: 2 * ib, d: ib, hold: 0, lane: "D", n: 0, rank: 0, w: null });
  notes.filter((x) => x.n).forEach((x) => {
    acts.push({ t: x.t, d: x.d, hold: x.hold, lane: x.plank ? "P" : x.k, n: x.n, rank: x.rank, w: x.plank ? TEXT.plank : x.hold ? TEXT["H" + x.k] : x.n === TOTAL ? TEXT.last : TEXT[x.k] });
    if (x.clap) acts.push({ t: x.t + x.d, d: x.d, hold: 0, lane: "C", n: x.n, rank: x.rank, w: TEXT.C });
  });
  const cues = [{ t: 0, w: TEXT.hook, lane: "W" }, { t: 2 * ib, w: TEXT.rule, lane: "W" }];
  acts.forEach((a, i) => {
    if (!a.w) return;
    const p = acts[i - 1];
    cues.push({ t: p && p.w ? p.t + p.hold + p.d * 0.28 : a.t - ib * 0.45, w: a.w, lane: a.n === TOTAL && a.lane === "D" ? "W" : a.lane });
    if (a.hold) cues.push({ t: a.t + (a.lane === "P" ? a.d * 2.4 : a.d * 0.8), w: a.lane === "P" ? TEXT.plank2 : TEXT.hold, lane: a.lane });
  });
  g.CHART = { DURATION, TEXT, INTRO, RANKS, beats, notes, acts, cues, FIN, ib, ed, TOTAL };
  if (typeof module !== "undefined") module.exports = g.CHART;
})(typeof window !== "undefined" ? window : globalThis);
