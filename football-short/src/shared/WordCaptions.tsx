// Word-synced reel captions (the house style for every video, see .claude/skills/history-reels-3d):
// 1-3 words per card, cut exactly on the voice, white heavy sans with a soft dark shadow, no box,
// centred at ~69 % of the frame height. Feed it words.json ([{text, start, end}] in seconds, e.g. from
// scripts/words_timing.py or Whisper). Layout is authored at 1080 x 1920 and scaled to the composition.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

export type Word = { text: string; start: number; end: number };
export type Card = { text: string; start: number; end: number };

/** group words into cards: break on punctuation, on pauses > gap s, or after maxWords / maxChars */
export const toCards = (words: Word[], maxWords = 3, maxChars = 16, gap = 0.35): Card[] => {
  const cards: Card[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (!cur.length) return;
    cards.push({ text: cur.map((w) => w.text).join(" "), start: cur[0].start, end: cur[cur.length - 1].end });
    cur = [];
  };
  words.forEach((w, i) => {
    const prev = words[i - 1];
    const len = cur.map((x) => x.text).join(" ").length + w.text.length + 1;
    if (cur.length && (cur.length >= maxWords || len > maxChars || (prev && w.start - prev.end > gap))) flush();
    cur.push(w);
    if (/[.,!?:;]$/.test(w.text)) flush();
  });
  flush();
  // each card holds until the next one starts (no flicker in short gaps), max 0.6 s after its last word
  for (let i = 0; i < cards.length; i++) {
    const next = cards[i + 1];
    cards[i].end = next ? Math.min(next.start, cards[i].end + 0.6) : cards[i].end + 0.6;
  }
  return cards;
};

export const WordCaptions: React.FC<{ words: Word[]; y?: number; size?: number; font?: string; hide?: [number, number][]; /** dark outline in px for pale scenes */ stroke?: number }> = ({
  words, y = 0.69, size = 74, font = '"Montserrat", "Inter Display", Inter, sans-serif', hide = [], stroke = 0,
}) => {
  const f = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = f / fps;
  if (hide.some(([a, b]) => t >= a && t < b)) return null;
  const cards = React.useMemo(() => toCards(words), [words]);
  const c = cards.find((x) => t >= x.start - 0.03 && t < x.end);
  if (!c) return null;
  const k = Math.min(1, (t - (c.start - 0.03)) * fps / 3); // 3-frame pop
  return (
    <AbsoluteFill style={{ width: 1080, height: 1920, transform: `scale(${width / 1080})`, transformOrigin: "0 0" }}>
      <div style={{ position: "absolute", left: 60, right: 60, top: 1920 * y - size * 0.6, textAlign: "center",
        fontFamily: font, fontWeight: 800, fontSize: size, lineHeight: 1.05, color: "#ffffff", ...(stroke ? { WebkitTextStroke: `${stroke}px #1b1322`, paintOrder: "stroke fill" as const } : {}), letterSpacing: "-0.01em",
        textShadow: "0 3px 6px rgba(0,0,0,0.55), 0 0 2px rgba(0,0,0,0.6)", transform: `scale(${0.92 + 0.08 * k})`, opacity: 0.4 + 0.6 * k }}>
        {c.text}
      </div>
    </AbsoluteFill>
  );
};
