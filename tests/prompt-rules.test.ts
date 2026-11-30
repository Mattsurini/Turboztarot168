import { test } from "node:test";
import assert from "node:assert/strict";
import { userPrompt } from "../lib/tarot/prompts.ts";
import { SPREADS } from "../lib/tarot/spread.ts";

test("third position is a changeable trend, not a fixed future", () => {
  assert.deepEqual(SPREADS.three.positions.map((p) => p.title), ["อดีต", "ปัจจุบัน", "แนวโน้ม"]);
});

test("prompt sends each card's element so the reading can explain the whole spread", () => {
  const p = userPrompt({
    spreadTitle: "อดีต / ปัจจุบัน / แนวโน้ม",
    categoryName: "การงาน",
    question: "",
    cards: [
      { position: "อดีต", name: "ไพ่ไม้เท้า", reversed: false, meaning: "เริ่มต้น", element: "ไม้เท้า · ธาตุไฟ" },
      { position: "ปัจจุบัน", name: "ไพ่ถ้วย", reversed: false, meaning: "รู้สึก", element: "ถ้วย · ธาตุน้ำ" },
    ],
    soulmate: false,
  });
  assert.ok(p.includes("ไม้เท้า · ธาตุไฟ"));
  assert.ok(p.includes("ถ้วย · ธาตุน้ำ"));
  assert.ok(p.includes("ตำแหน่ง"));
});
