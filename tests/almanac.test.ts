import { test } from "node:test";
import assert from "node:assert/strict";
import { chineseAlmanac } from "../lib/almanac.ts";

// Expected values scraped from mu.loveiseveryday.com/chinese-calendar/<date>
// (a 通書-derived almanac) — the site this feature is modelled on.
const REFERENCE = [
  { date: "2026-11-01", lunar: [9, 23], zodiac: "เถาะ", lucky: false, sha: "ทิศตะวันตก" },
  { date: "2026-11-02", lunar: [9, 24], zodiac: "มะโรง", lucky: true, sha: "ทิศใต้" },
  { date: "2026-11-24", lunar: [10, 16], zodiac: "ขาล", lucky: false, sha: "ทิศเหนือ" },
  { date: "2026-11-25", lunar: [10, 17], zodiac: "เถาะ", lucky: false, sha: "ทิศตะวันตก" },
  { date: "2026-12-08", lunar: [10, 30], zodiac: "มะโรง", lucky: false, sha: "ทิศใต้" },
];

test("almanac matches the reference almanac day by day", () => {
  for (const r of REFERENCE) {
    const a = chineseAlmanac(r.date);
    assert.deepEqual([a.lunarMonth, a.lunarDay], r.lunar, `${r.date} lunar`);
    assert.equal(a.dayZodiac, r.zodiac, `${r.date} day zodiac`);
    assert.equal(a.isLuckyDay, r.lucky, `${r.date} 黃/黑道`);
    assert.equal(a.sha, r.sha, `${r.date} ทิศซัวะ`);
  }
});

test("day pillar, officer and element are internally consistent", () => {
  const a = chineseAlmanac("2026-11-24");
  assert.equal(a.dayStem + a.dayBranch, "壬寅"); // cross-checked with sojson/xlongwei
  assert.equal(a.officer.name.length, 1);
  assert.equal(a.dayElement, "น้ำ"); // 壬 = yang water
  assert.equal(a.dayPolarity, "หยาง");
  // 六十甲子: stem and branch parity always agree, so 60 distinct pillars
  const pillars = new Set<string>();
  for (let i = 0; i < 60; i++) {
    const d = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
    const x = chineseAlmanac(d);
    pillars.add(x.dayStem + x.dayBranch);
  }
  assert.equal(pillars.size, 60);
});

test("officer good/bad lists are non-empty and disjoint", () => {
  for (let i = 0; i < 60; i++) {
    const d = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
    const { officer } = chineseAlmanac(d);
    assert.ok(officer.good.length > 0 && officer.bad.length > 0, d);
    assert.deepEqual(officer.good.filter((g) => officer.bad.includes(g)), [], d);
  }
});

test("leap month is flagged (2025 เดือน 6 อธิกมาส)", () => {
  const leap = chineseAlmanac("2025-07-26");
  assert.equal(leap.lunarLeap, true);
  assert.equal(leap.lunarMonth, 6);
  assert.match(leap.lunarLabel, /อธิกมาส/);
});
