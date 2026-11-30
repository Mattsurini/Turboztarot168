import { test } from "node:test";
import assert from "node:assert/strict";
import { dbReading, drawFor } from "../lib/tarot/spread.ts";

const cards = drawFor("p1", "three");
const reading = dbReading(cards, "general");

test("base-meaning reading titles follow the three positions", () => {
  assert.equal(reading.sections.length, 3);
  assert.ok(reading.sections[0].title.startsWith("อดีต —"));
  assert.ok(reading.sections[1].title.startsWith("ปัจจุบัน —"));
  assert.ok(reading.sections[2].title.startsWith("แนวโน้ม —"));
});

test("base-meaning reading interprets the same card by position", () => {
  assert.ok(reading.sections[0].body.startsWith("สิ่งที่ผ่านมา"));
  assert.ok(reading.sections[1].body.startsWith("ตอนนี้"));
  assert.ok(reading.sections[2].body.startsWith("แนวโน้มที่ยังปรับได้"));
});

test("base-meaning advice stays a choice, not a verdict", () => {
  assert.ok(reading.advice.includes("ปรับได้"));
});
