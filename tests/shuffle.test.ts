import { test } from "node:test";
import assert from "node:assert/strict";
import { shuffle } from "../lib/tarot/shuffle.ts";

test("shuffle reorders without dropping or duplicating cards", () => {
  const draws = [0.5, 0, 0.9];
  let i = 0;
  assert.deepEqual(shuffle(["a", "b", "c"], () => draws[i++]), ["c", "a", "b"]);
});

test("shuffle preserves all 78 positions", () => {
  const items = Array.from({ length: 78 }, (_, i) => i);
  let seed = 1;
  const random = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296);
  const out = shuffle(items, random);
  assert.equal(out.length, 78);
  assert.deepEqual([...out].sort((a, b) => a - b), items);
});
