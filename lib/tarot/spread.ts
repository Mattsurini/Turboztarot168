import { DECK, CATEGORIES, cardBySlug, type CategoryId } from "./deck/index.ts";
import type { Card } from "./types.ts";
import { analyzeSpread, shortKeywords } from "./reading-view.ts";

export type SpreadId = "one" | "three" | "soulmate";

export type Position = { title: string; blurb: string };

/**
 * Position labels — the reading UI and the AI prompt both read from here so the
 * narrative order can never drift between them.
 */
export const SPREADS: Record<SpreadId, { count: number; positions: Position[] }> = {
  one: {
    count: 1,
    positions: [{ title: "ไพ่ใบเดียว", blurb: "สารที่คุณต้องรู้ตอนนี้" }],
  },
  three: {
    count: 3,
    positions: [
      { title: "อดีต", blurb: "รากของสถานการณ์นี้" },
      { title: "ปัจจุบัน", blurb: "สิ่งที่กำลังเกิดขึ้น" },
      { title: "แนวโน้ม", blurb: "ทิศทางที่ปรับได้" },
    ],
  },
  soulmate: {
    count: 5,
    positions: [
      { title: "ตัวตนเนื้อคู่", blurb: "บุคลิกและจิตใจของคนคนนี้" },
      { title: "รูปลักษณ์", blurb: "ภาพที่คุณอาจจำได้เมื่อเจอ" },
      { title: "ที่พบกัน", blurb: "สถานที่หรือสถานการณ์ที่นำมาพบ" },
      { title: "จังหวะเวลา", blurb: "ช่วงที่ความสัมพันธ์นี้เป็นไปได้" },
      { title: "สัญญาณรู้จัก", blurb: "สิ่งที่ทำให้รู้ว่านี่คือคนนั้น" },
    ],
  },
};

/** `isReversed` because Card.reversed holds the reversed-meaning text. */
export type DrawnCard = Card & { isReversed: boolean; position: Position };

/** Deterministic PRNG (mulberry32) so a reading is reproducible from its seed. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates over a copy; orientation comes from the same stream. */
export function draw(seed: number, spread: SpreadId): DrawnCard[] {
  const next = rng(seed);
  const pool = [...DECK];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const positions = SPREADS[spread].positions;
  // สไตล์ไทย: ไพ่ไม่กลับหัว — อ่านจากด้านตั้งเสมอ
  return pool.slice(0, positions.length).map((card, i) => ({
    ...card,
    isReversed: false,
    position: positions[i],
  }));
}

function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Same reading id always redraws the same cards, so the server can re-render a result. */
export function drawFor(id: string, spread: SpreadId): DrawnCard[] {
  return draw(hash(`${id}:${spread}`), spread);
}

/**
 * The user's actual picks from the fan, in place order. Orientation still comes
 * from a seeded stream so a re-render reproduces the same reading. Bad input
 * (unknown/duplicated slugs, wrong count) falls back to the id draw.
 */
export function drawPicks(id: string, spread: SpreadId, picks: string[]): DrawnCard[] {
  const positions = SPREADS[spread].positions;
  const known = picks.filter((s) => cardBySlug.has(s));
  if (known.length !== positions.length || new Set(known).size !== known.length) {
    return drawFor(id, spread);
  }
  return known.map((slug, i) => ({
    ...cardBySlug.get(slug)!,
    isReversed: false,
    position: positions[i],
  }));
}

export function categoryName(id: CategoryId): string {
  return CATEGORIES.find((c) => c.id === id)?.name ?? id;
}

/**
 * DB-only reading: the stored meanings, stitched. Fallback when the AI provider
 * is unset or fails, and the material the AI prompt is written against.
 */
const POSITION_LENS: Record<string, string> = {
  อดีต: "สิ่งที่ผ่านมาได้หล่อหลอม",
  ปัจจุบัน: "ตอนนี้",
  แนวโน้ม: "แนวโน้มที่ยังปรับได้",
};

export function dbReading(cards: DrawnCard[], category: CategoryId) {
  const analysis = analyzeSpread(cards);
  return {
    summary: `ไพ่ชุดนี้ตอบเรื่อง${categoryName(category)}: ${cards
      .map((c) => `${c.position.title} ${shortKeywords(c)}`)
      .join(" · ")}`,
    sections: cards.map((c) => ({
      title: `${c.position.title} — ${c.name}${c.isReversed ? " (ไพ่กลับหัว)" : ""}`,
      body: `${POSITION_LENS[c.position.title] ?? "สัญญาณจากไพ่"}: ${c.isReversed ? c.reversed : c.upright}`,
      cardSlug: c.slug,
    })),
    advice: `${analysis.patterns[0]} อนาคตเป็นแนวโน้มที่ปรับได้ คุณเลือกก้าวเล็ก ๆ ได้เสมอ`,
    source: "db" as const,
  };
}
