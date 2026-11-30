import type { Card, Suit } from "./types.ts";
import { ELEMENTS, elementOf, type ElementId } from "./elements.ts";

export type ViewCard = Pick<Card, "slug" | "name" | "keywords" | "num" | "suit" | "arcana">;

const SUIT_NAME: Record<Suit, string> = {
  wands: "ไม้เท้า",
  cups: "ถ้วย",
  swords: "ดาบ",
  pentacles: "เหรียญ",
  none: "ชุดใหญ่",
};

export function shortKeywords(card: Pick<Card, "keywords">): string {
  return card.keywords.trim().split(/\s+/).slice(0, 2).join(" ");
}

/** Shortcut: fixed threshold at 2, upgrade when readers want per-count wording. */
export function analyzeSpread(cards: ViewCard[]) {
  const elements: Record<ElementId, number> = { fire: 0, water: 0, air: 0, earth: 0 };
  const suits: Partial<Record<Suit, number>> = {};
  const numbers: Record<number, number> = {};
  let majors = 0;

  for (const card of cards) {
    elements[elementOf(card)]++;
    numbers[card.num] = (numbers[card.num] ?? 0) + 1;
    if (card.arcana === "major") majors++;
    else suits[card.suit] = (suits[card.suit] ?? 0) + 1;
  }

  const patterns: string[] = [];
  if (majors >= 2) {
    patterns.push(`ไพ่ชุดใหญ่ ${majors} ใบจากทั้งหมด ${cards.length} ใบ — เรื่องใหญ่ระดับชีวิตกำลังเข้ามาร่วมกับเรื่องราวประจำวัน`);
  }
  for (const [suit, count] of Object.entries(suits)) {
    if (count && count >= 2) {
      patterns.push(`ชุด${SUIT_NAME[suit as Suit]}ออก ${count} ใบ — ${ELEMENTS[elementOf({ arcana: "minor", suit: suit as Suit, num: 0 })]?.life ?? ""}เป็นแกนของช่วงนี้`);
    }
  }
  for (const [num, count] of Object.entries(numbers)) {
    if (count >= 2) patterns.push(`เลข ${num} ซ้ำ ${count} ใบ — จังหวะเดียวกันปรากฏในหลายมุม ควรฟังให้มากขึ้น`);
  }
  const repeated = (Object.entries(elements) as [ElementId, number][]).filter(([, count]) => count >= 2);
  if (repeated.length) {
    patterns.push(
      `ธาตุ${repeated.map(([id, count]) => `${ELEMENTS[id].name} ${count} ใบ`).join(", ")} ซ้ำหรือวางติดกัน — พลังนี้เสริมกันจนเห็นชัด`
    );
  } else {
    for (let i = 1; i < cards.length; i++) {
      if (elementOf(cards[i]) === elementOf(cards[i - 1])) {
        patterns.push(`ธาตุ${ELEMENTS[elementOf(cards[i])].name}วางติดกัน — เรื่องนี้ต่อเนื่องจากตำแหน่งก่อนหน้า`);
        break;
      }
    }
  }
  if (!patterns.length) patterns.push("สำรับนี้กระจายสมดุล");

  return { majors, minors: cards.length - majors, elements, patterns };
}
