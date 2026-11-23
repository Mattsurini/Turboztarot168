import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { DECK, CATEGORIES } from "../lib/tarot/deck/index.ts";
import { SPREADS, drawFor, dbReading } from "../lib/tarot/spread.ts";

test("deck is 78 unique cards: 22 major + 14 per suit", () => {
  assert.equal(DECK.length, 78);
  assert.equal(new Set(DECK.map((c) => c.slug)).size, 78);
  assert.equal(DECK.filter((c) => c.arcana === "major").length, 22);
  for (const suit of ["wands", "cups", "swords", "pentacles"])
    assert.equal(DECK.filter((c) => c.suit === suit).length, 14, suit);
});

test("every card has Thai name, keywords and both meanings, and an image on disk", () => {
  for (const c of DECK) {
    assert.match(c.name, /[\u0E00-\u0E7F]/, c.slug);
    assert.ok(c.keywords.length > 5, c.slug);
    assert.ok(c.upright.length > 30, `${c.slug} upright`);
    assert.ok(c.reversed.length > 30, `${c.slug} reversed`);
    assert.ok(
      existsSync(new URL(`../public/cards/${c.slug}.webp`, import.meta.url)),
      `${c.slug} image`
    );
  }
});

test("six categories, ids unique", () => {
  assert.equal(CATEGORIES.length, 6);
  assert.equal(new Set(CATEGORIES.map((c) => c.id)).size, 6);
});

test("draw is deterministic per reading id and never repeats a card", () => {
  for (const spread of ["one", "three", "soulmate"] as const) {
    const a = drawFor("reading-abc", spread);
    const b = drawFor("reading-abc", spread);
    assert.equal(a.length, SPREADS[spread].count);
    assert.deepEqual(
      a.map((c) => c.slug + c.isReversed),
      b.map((c) => c.slug + c.isReversed)
    );
    assert.equal(new Set(a.map((c) => c.slug)).size, a.length, `${spread} distinct`);
  }
  assert.notEqual(drawFor("a", "three")[0].slug, drawFor("b", "three")[0].slug);
});

test("orientations are mixed, not all one way", () => {
  const all = Array.from({ length: 200 }, (_, i) => drawFor(`seed${i}`, "soulmate")).flat();
  const reversed = all.filter((c) => c.isReversed).length;
  assert.ok(reversed > all.length * 0.35 && reversed < all.length * 0.65, `${reversed}/${all.length}`);
});

test("dbReading always returns full text for every card, no placeholders", () => {
  const cards = drawFor("r1", "soulmate");
  const r = dbReading(cards, "love");
  assert.equal(r.sections.length, 5);
  assert.ok(r.summary.includes("ความรัก"));
  for (const s of r.sections) {
    assert.ok(s.body.length > 30, s.title);
    assert.match(s.body, /[\u0E00-\u0E7F]/);
  }
  assert.ok(r.advice.length > 50);
  assert.equal(r.source, "db");
});
