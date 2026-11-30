import { test } from "node:test";
import assert from "node:assert/strict";
import { cardBySlug } from "../lib/tarot/deck/index.ts";
import { analyzeSpread, shortKeywords } from "../lib/tarot/reading-view.ts";

const card = (slug: string) => cardBySlug.get(slug)!;

test("short keywords take only the first two words of a card", () => {
  assert.equal(shortKeywords(card("00-major")), "การเริ่มต้น ความไร้เดียงสา");
});

test("spread analysis counts major arcana", () => {
  const a = analyzeSpread([card("00-major"), card("01-major"), card("02-major")]);
  assert.equal(a.majors, 3);
  assert.ok(a.patterns.some((p) => p.includes("ชุดใหญ่ 3 ใบ")));
});

test("spread analysis names a dominant suit", () => {
  const a = analyzeSpread([card("wands-01"), card("wands-02"), card("cups-01")]);
  assert.ok(a.patterns.some((p) => p.includes("ไม้เท้า") && p.includes("2 ใบ")));
});

test("spread analysis reports repeated numbers", () => {
  const a = analyzeSpread([card("wands-05"), card("cups-05"), card("swords-02")]);
  assert.ok(a.patterns.some((p) => p.includes("เลข 5")));
});

test("spread analysis reports repeated elements", () => {
  const a = analyzeSpread([card("wands-01"), card("wands-02"), card("cups-01")]);
  assert.ok(a.patterns.some((p) => p.includes("ธาตุไฟ")));
});

test("balanced spread gets one plain sentence", () => {
  const a = analyzeSpread([card("00-major"), card("wands-01"), card("cups-02")]);
  assert.deepEqual(a.patterns, ["สำรับนี้กระจายสมดุล"]);
});

test("element tally is always present", () => {
  const a = analyzeSpread([card("wands-01"), card("cups-01")]);
  assert.deepEqual(a.elements, { fire: 1, water: 1, air: 0, earth: 0 });
});
