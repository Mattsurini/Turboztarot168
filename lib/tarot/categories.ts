export const CATEGORIES = [
  { id: "general", name: "ภาพรวม", hint: "ดวงโดยรวมช่วงนี้ ทั้งงาน เงิน ความรัก และใจ" },
  { id: "love", name: "ความรัก", hint: "สถานะความรัก คนที่สนใจ และทิศทางความสัมพันธ์" },
  { id: "career", name: "การงาน", hint: "งานที่ทำอยู่ การเปลี่ยนสาย และโอกาสที่กำลังมา" },
  { id: "finance", name: "การเงิน", hint: "รายรับรายจ่าย การลงทุน และความมั่นคงทางเงิน" },
  { id: "relationship", name: "ความสัมพันธ์", hint: "คนรอบตัว ครอบครัว เพื่อน และคนที่ค้างใจ" },
  { id: "advice", name: "คำแนะนำ", hint: "สิ่งที่ควรทำต่อ และสิ่งที่ควรปล่อยวาง" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export function categoryName(id: string): string {
  return CATEGORIES.find((c) => c.id === id)?.name ?? id;
}
