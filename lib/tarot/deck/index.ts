import type { Card, CardRow } from "../types.ts";
import { MAJOR } from "./major.ts";
import { WANDS } from "./wands.ts";
import { CUPS } from "./cups.ts";
import { SWORDS } from "./swords.ts";
import { PENTACLES } from "./pentacles.ts";

function toCard(r: CardRow): Card {
  const [slug, name, nameEn, suit, num, keywords, upright, reversed] = r;
  return {
    slug,
    name,
    nameEn,
    arcana: suit === "none" ? "major" : "minor",
    suit,
    num,
    keywords,
    upright,
    reversed,
  };
}

/** All 78 cards. Order is stable: majors, then wands/cups/swords/pentacles. */
export const DECK: Card[] = [...MAJOR, ...WANDS, ...CUPS, ...SWORDS, ...PENTACLES].map(toCard);

export const cardBySlug = new Map(DECK.map((c) => [c.slug, c]));

export function cardImage(slug: string): string {
  return `/cards/${slug}.webp`;
}

/** Reading categories. `id` is stored on every reading row. */
export const CATEGORIES = [
  { id: "general", name: "ภาพรวม", hint: "ดวงโดยรวมช่วงนี้ ทั้งงาน เงิน ความรัก และใจ" },
  { id: "love", name: "ความรัก", hint: "สถานะความรัก คนที่สนใจ และทิศทางความสัมพันธ์" },
  { id: "career", name: "การงาน", hint: "งานที่ทำอยู่ การเปลี่ยนสาย และโอกาสที่กำลังมา" },
  { id: "finance", name: "การเงิน", hint: "รายรับรายจ่าย การลงทุน และความมั่นคงทางเงิน" },
  { id: "relationship", name: "ความสัมพันธ์", hint: "คนรอบตัว ครอบครัว เพื่อน และคนที่ค้างใจ" },
  { id: "advice", name: "คำแนะนำ", hint: "สิ่งที่ควรทำต่อ และสิ่งที่ควรปล่อยวาง" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];
