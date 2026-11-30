import { test } from "node:test";
import assert from "node:assert/strict";
import { DECK, cardBySlug } from "../lib/tarot/deck/index.ts";
import { ELEMENTS, elementLabel, elementOf } from "../lib/tarot/elements.ts";

test("every card in the 78-card deck maps to one of four elements", () => {
  for (const card of DECK) {
    assert.ok(ELEMENTS[elementOf(card)], card.slug);
  }
});

test("major arcana follow traditional element correspondences", () => {
  const cases: [string, string][] = [
    ["00-major", "ลม"],
    ["01-major", "ลม"],
    ["02-major", "น้ำ"],
    ["03-major", "ดิน"],
    ["04-major", "ไฟ"],
    ["06-major", "ลม"],
    ["13-major", "น้ำ"],
    ["16-major", "ไฟ"],
    ["17-major", "ลม"],
    ["19-major", "ไฟ"],
    ["21-major", "ดิน"],
  ];
  for (const [slug, want] of cases) {
    assert.equal(ELEMENTS[elementOf(cardBySlug.get(slug)!)].name, want, slug);
  }
});

test("minor suits use their own element label", () => {
  assert.equal(elementLabel(cardBySlug.get("wands-01")!), "ไม้เท้า · ธาตุไฟ");
  assert.equal(elementLabel(cardBySlug.get("swords-01")!), "ดาบ · ธาตุลม");
});
