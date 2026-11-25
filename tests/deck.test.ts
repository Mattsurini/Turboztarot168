import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { DECK, CATEGORIES, cardBySlug } from "../lib/tarot/deck/index.ts";
import { SPREADS, drawFor, drawPicks, dbReading } from "../lib/tarot/spread.ts";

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

test("drawPicks returns exactly the user's picked cards, in place order, and is deterministic", () => {
  const picks = ["swords-08", "pentacles-13", "pentacles-03"];
  const a = drawPicks("reading-xyz", "three", picks);
  const b = drawPicks("reading-xyz", "three", picks);
  assert.deepEqual(a.map((c) => c.slug), picks);
  assert.deepEqual(a.map((c) => c.position.title), SPREADS.three.positions.map((p) => p.title));
  assert.deepEqual(
    a.map((c) => c.slug + c.isReversed),
    b.map((c) => c.slug + c.isReversed),
    "same id + picks must reproduce the same orientations"
  );
  for (const c of a) assert.equal(c.name, cardBySlug.get(c.slug)!.name);
});

test("drawPicks rejects bad input (unknown slug, duplicate, wrong count) and falls back to the id draw", () => {
  const base = drawFor("reading-xyz", "three").map((c) => c.slug + c.isReversed);
  const bad = [
    ["no-such-card", "pentacles-13", "pentacles-03"],
    ["swords-08", "swords-08", "pentacles-03"],
    ["swords-08", "pentacles-13"],
    ["swords-08", "pentacles-13", "pentacles-03", "wands-01"],
    [],
  ];
  for (const p of bad) {
    assert.deepEqual(drawPicks("reading-xyz", "three", p).map((c) => c.slug + c.isReversed), base, JSON.stringify(p));
  }
});

test("orientations are always upright — Thai style reads no reversed cards", () => {
  const all = Array.from({ length: 20 }, (_, i) => drawFor(`seed${i}`, "soulmate")).flat();
  for (const c of all) assert.equal(c.isReversed, false);
  const picked = drawPicks("seed-p", "three", ["swords-08", "pentacles-13", "pentacles-03"]);
  for (const c of picked) assert.equal(c.isReversed, false);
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
