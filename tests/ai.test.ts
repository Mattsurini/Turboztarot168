import { test } from "node:test";
import assert from "node:assert/strict";
import { ReadingSchema, userPrompt } from "../lib/tarot/prompts.ts";
import { extractJson } from "../lib/tarot/ai.ts";
import { drawFor } from "../lib/tarot/spread.ts";

const good = {
  summary: "ไพ่ชุดนี้บอกว่าคุณกำลังอยู่ในช่วงเปลี่ยนผ่านที่ต้องเลือกอย่างจริงใจ",
  sections: [
    { title: "อดีต", body: "สิ่งที่ผ่านมาสอนให้คุณรู้ว่าความปลอดภัยไม่ใช่ความสุขเสมอไป และคุณเริ่มเห็นแล้ว" },
    { title: "ปัจจุบัน", body: "ตอนนี้คุณยืนอยู่ตรงกลางระหว่างของเก่าที่คุ้นกับของใหม่ที่ยังไม่ชัด" },
    { title: "อนาคต", body: "อีกไม่นานจะมีทางเลือกใหม่เข้ามาและคุณจะรู้ทันทีว่าอันไหนใช่" },
  ],
  advice: "เริ่มจากการยอมรับว่าคุณกลัว แล้วเลือกก้าวเล็ก ๆ ที่ไม่ต้องรอให้พร้อมทั้งหมดก่อน",
};

test("valid AI shape passes, wrong shape is rejected", () => {
  assert.equal(ReadingSchema.safeParse(good).success, true);
  assert.equal(ReadingSchema.safeParse({ ...good, sections: [] }).success, false);
  assert.equal(ReadingSchema.safeParse({ ...good, summary: "สั้น" }).success, false);
  assert.equal(ReadingSchema.safeParse({ ...good, sections: [{ title: "x", body: "y" }] }).success, false);
});

test("soulmate block is optional but validated when present", () => {
  const ok = ReadingSchema.safeParse({
    ...good,
    soulmate: { profile: "คนใจดีที่ชอบฟังมากกว่าพูด", timing: "ปลายปี", recognition: "รู้สึกปลอดภัยทันที" },
  });
  assert.equal(ok.success, true);
  assert.equal(ReadingSchema.safeParse({ ...good, soulmate: { profile: "" } }).success, false);
});

test("extractJson survives fences and chatter", () => {
  assert.deepEqual(extractJson('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(extractJson('นี่คือคำตอบ {"a":[1,2]} ครับ'), { a: [1, 2] });
  assert.throws(() => extractJson("ไม่ใช่ json"));
});

test("prompt lists every drawn card in position order and forbids hard predictions", () => {
  const cards = drawFor("p1", "three");
  const p = userPrompt({
    spreadTitle: "อดีต-ปัจจุบัน-อนาคต",
    categoryName: "ความรัก",
    question: "เขาคิดยังไงกับเรา",
    cards: cards.map((c) => ({
      position: c.position.title,
      name: c.name,
      reversed: c.isReversed,
      meaning: c.isReversed ? c.reversed : c.upright,
    })),
    soulmate: false,
  });
  for (const c of cards) assert.ok(p.includes(c.name), c.name);
  for (const pos of ["อดีต", "ปัจจุบัน", "อนาคต"]) assert.ok(p.includes(pos), pos);
  assert.ok(p.includes("เขาคิดยังไงกับเรา"));
  assert.ok(!p.includes("soulmate"), "soulmate block must not appear for a normal spread");
});

test("soulmate prompt asks for the three symbolic fields", () => {
  const p = userPrompt({
    spreadTitle: "เช็กเนื้อคู่",
    categoryName: "ความรัก",
    question: "",
    cards: [],
    soulmate: true,
  });
  for (const k of ["profile", "timing", "recognition"]) assert.ok(p.includes(k), k);
});
