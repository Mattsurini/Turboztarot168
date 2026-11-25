import test from "node:test";
import assert from "node:assert/strict";
import { fanLayout, layerCount, rowSlot } from "../components/ritual/fan.ts";

test("layerCount follows the planned breakpoints", () => {
  assert.equal(layerCount(1280), 1);
  assert.equal(layerCount(1024), 1);
  assert.equal(layerCount(1023), 2);
  assert.equal(layerCount(640), 2);
  assert.equal(layerCount(639), 3);
});

test("layout always covers all 78 cards across the layers", () => {
  const expectLayers: [number, number][] = [[360, 3], [768, 2], [1280, 1]];
  for (const [w, n] of expectLayers) {
    const layers = fanLayout(w);
    const total = layers.reduce((sum, l) => sum + l.count, 0);
    assert.equal(total, 78);
    assert.equal(layers.length, n);
    for (const l of layers) assert.equal(l.cards.length, l.count);
  }
});

test("each layer is a centred half-circle: symmetric x, topmost pair at centre", () => {
  const [layer] = fanLayout(1280);
  const xs = layer.cards.map((c) => c.x);
  // leftmost and rightmost are mirror images, and so is every mirrored pair
  assert.ok(Math.abs(xs[0] + xs[xs.length - 1]) < 1e-9);
  const n = xs.length;
  for (let i = 0; i < Math.floor(n / 2); i++) assert.ok(Math.abs(xs[i] + xs[n - 1 - i]) < 1e-9);
  // the topmost cards sit at the centre of the fan
  const topY = Math.min(...layer.cards.map((c) => c.y));
  const tops = layer.cards.filter((c) => c.y === topY);
  assert.ok(tops.length <= 2);
  assert.ok(tops.every((c) => Math.abs(c.x) < 40));
});

test("stacked layers are lifted above the pivot", () => {
  const layers = fanLayout(360);
  assert.equal(layers.length, 3);
  assert.ok(layers.every((l) => l.cards.every((c) => c.y < 0)));
  assert.ok(layers[1].pivotLift > layers[0].pivotLift);
});

test("fan never spills past the viewport on any width", () => {
  for (const w of [360, 640, 1024, 1280]) {
    const layers = fanLayout(w);
    const maxReach = Math.max(...layers.flatMap((l) => l.cards.map((c) => Math.abs(c.x))));
    assert.ok(maxReach <= (w - 24) / 2, `width ${w}: reach ${maxReach}`);
  }
});

test("rowSlot spreads picks evenly around centre", () => {
  const slots = [0, 1, 2].map((i) => rowSlot(i, 3, 768));
  assert.ok(Math.abs(slots[1].x) < 1);
  assert.ok(slots[0].x < slots[1].x && slots[1].x < slots[2].x);
});
