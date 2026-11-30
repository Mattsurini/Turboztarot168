import type { Card, Suit } from "./types.ts";

export type ElementId = "fire" | "water" | "air" | "earth";

export const ELEMENTS: Record<ElementId, { name: string; suit: string; life: string }> = {
  fire: { name: "ไฟ", suit: "ไม้เท้า", life: "พลังใจ การลงมือทำ แรงบันดาลใจ การงาน" },
  water: { name: "น้ำ", suit: "ถ้วย", life: "ความรู้สึก ความสัมพันธ์ อารมณ์ จิตใจ" },
  air: { name: "ลม", suit: "ดาบ", life: "ความคิด การตัดสินใจ อุปสรรค การสื่อสาร" },
  earth: { name: "ดิน", suit: "เหรียญ", life: "ความมั่นคง สิ่งที่จับต้องได้ การเงิน การสร้างรากฐาน" },
};

// Traditional major arcana correspondences, indexed by card number 0-21.
const MAJOR_ELEMENTS: ElementId[] = [
  "air", "air", "water", "earth", "fire", "earth", "air", "water", "fire", "earth", "fire",
  "air", "water", "water", "fire", "earth", "fire", "air", "water", "fire", "fire", "earth",
];

const SUIT_ELEMENT: Record<Exclude<Suit, "none">, ElementId> = {
  wands: "fire",
  cups: "water",
  swords: "air",
  pentacles: "earth",
};

export function elementOf(card: Pick<Card, "arcana" | "suit" | "num">): ElementId {
  if (card.arcana === "major") return MAJOR_ELEMENTS[card.num] ?? "earth";
  return card.suit === "none" ? "earth" : SUIT_ELEMENT[card.suit];
}

export function elementLabel(card: Pick<Card, "arcana" | "suit" | "num">): string {
  const element = ELEMENTS[elementOf(card)];
  const suit = card.arcana === "major" ? "ชุดใหญ่" : element.suit;
  return `${suit} · ธาตุ${element.name}`;
}
