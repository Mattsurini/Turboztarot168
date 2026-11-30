import { test } from "node:test";
import assert from "node:assert/strict";
import {
  thaiSignByDate,
  ageInBangkok,
  naksatraByYear,
  birthDayInfo,
  luckyNumberInfo,
  dailyFortune,
  signCompatibility,
  naksatraCompatibility,
  wednesdayVariant,
  birthLord,
} from "../lib/fortune.ts";

test("thaiSignByDate covers sign boundaries", () => {
  // Thai convention: sign runs 16th..15th. 20 Nov 1996 = Scorpio (reference screenshot)
  assert.equal(thaiSignByDate("1996-11-20").index, 7);
  // boundary: 15 พ.ย. is still Libra, 16 พ.ย. is Scorpio
  assert.equal(thaiSignByDate("1996-11-15").index, 6);
  assert.equal(thaiSignByDate("1996-11-16").index, 7);
  // year wrap: 15 ม.ค. Sagittarius, 16 ม.ค. Capricorn
  assert.equal(thaiSignByDate("2000-01-15").index, 8);
  assert.equal(thaiSignByDate("2000-01-16").index, 9);
  // Feb wrap: 15 ก.พ. Capricorn, 16 ก.พ. Aquarius
  assert.equal(thaiSignByDate("2000-02-15").index, 9);
  assert.equal(thaiSignByDate("2000-02-16").index, 10);
});

test("ageInBangkok", () => {
  assert.equal(ageInBangkok("1996-11-20", "2026-11-19"), 29);
  assert.equal(ageInBangkok("1996-11-20", "2026-11-20"), 30);
});

test("naksatraByYear", () => {
  // 1996 = Rat (ปีชวด, as in the reference screenshot)
  assert.equal(naksatraByYear("1996-11-20").item.name, "ชวด");
  assert.equal(naksatraByYear("1984-01-01").item.name, "ชวด");
  assert.equal(naksatraByYear("1985-01-01").item.name, "ฉลู");
  assert.ok(naksatraByYear("1990-06-01").text.length > 0);
});

test("birthDayInfo weekday + color", () => {
  // 20 Nov 1996 was a Wednesday (day 3)
  assert.equal(birthDayInfo("1996-11-20").name, "วันพุธ");
  assert.ok(birthDayInfo("1996-11-20").color.length > 0);
});

test("luckyNumberInfo deterministic 1..9", () => {
  // reference case: 1996-11-20 → digit sum 29 → 2 (user-confirmed)
  assert.equal(luckyNumberInfo("1996-11-20").number, 2);
  // text is a per-number reading (คำทำนาย), not the same sentence for everyone
  assert.ok(luckyNumberInfo("1996-11-20").text.startsWith("เลข 2 "));
  assert.notEqual(luckyNumberInfo("1996-11-20").text, luckyNumberInfo("1996-11-21").text);
  const a = luckyNumberInfo("1996-11-20");
  const b = luckyNumberInfo("1996-11-20");
  assert.equal(a.number, b.number);
  assert.ok(a.number >= 1 && a.number <= 9);
  assert.notEqual(luckyNumberInfo("1996-11-20").number, luckyNumberInfo("1996-11-21").number);
  // formula uses all digits; same m/d in another year collides by design
  // (it's a "number from your birthday"), so the adjacent-day
  // and adjacent-month checks are the real guards
  assert.notEqual(luckyNumberInfo("1996-11-20").number, luckyNumberInfo("1996-12-20").number);
  // digit sum divisible by 9 → 9, not 0
  assert.equal(luckyNumberInfo("1998-09-09").number, 9);
});

test("dailyFortune deterministic per date+sign, in range", () => {
  const f = dailyFortune(7, "2026-11-29", "1996-11-20");
  const f2 = dailyFortune(7, "2026-11-29", "1996-11-20");
  assert.deepEqual(f, f2);
  for (const v of [f.overall, f.love, f.work, f.money, f.health]) {
    assert.ok(v >= 1 && v <= 5, `score ${v} out of range`);
  }
  assert.ok(f.mainColor.length > 0 && f.workColor.length > 0 && f.moneyColor.length > 0);
  assert.ok(f.avoidColors.length >= 1);
  // personal colors never include a color of an avoided planet (avoid = กาลกิณี both)
  assert.ok(f.loveText.length > 0 && f.workText.length > 0 && f.moneyText.length > 0 && f.healthText.length > 0);
  // different date -> different seed (scores may collide, but not always)
  assert.notDeepEqual(dailyFortune(7, "2026-11-29", "1996-11-20"), dailyFortune(7, "2026-11-30", "1996-11-20"));
});

test("dailyFortune four domains come from taksa birth lord + today lord", () => {
  const sun = dailyFortune(7, "2026-11-29", "1996-11-17"); // วันอาทิตย์
  const mon = dailyFortune(7, "2026-11-29", "1996-11-18"); // วันจันทร์
  const domains = (f: ReturnType<typeof dailyFortune>) => [f.love, f.work, f.money, f.health];
  assert.notDeepEqual(domains(sun), domains(mon));
  const otherSign = dailyFortune(0, "2026-11-29", "1996-11-17");
  assert.deepEqual(domains(sun), domains(otherSign));
});

test("personalColors follows orangecathora personalColors formula", () => {
  // Birth 1996-11-21 = วันพฤหัสบดี; today 2026-11-29 = อาทิตย์.
  // Live-verified against orangecathora /fortune-colors.mjs personalColors:
  // natal(พฤหัสบดี): เดช=ศุกร์, ศรี=อาทิตย์, มูละ=จันทร์, มนตรี=พุธ, กาล=เสาร์
  // today(อาทิตย์): เดช=อังคาร, ศรี=พุธ, มูละ=เสาร์, มนตรี=ราหู, กาล=ศุกร์
  const f = dailyFortune(7, "2026-11-29", "1996-11-21");
  assert.equal(f.mainColor, "สีเขียว"); // main = พุธ ( ศรี: พื้น 0 + วันนี้ 4 )
  assert.equal(f.workColor, "สีชมพู"); // เดช: today อังคาร 3 > ราหู (มนตรี) 1
  assert.equal(f.moneyColor, "สีขาว"); // มูละ: จันทร์ (พื้น 4) > เสาร์ (วันนี้ 3, but เสาร์ ∈ avoid)
  assert.deepEqual(f.avoidColors, ["สีดำ", "สีฟ้า"]); // เสาร์(พื้น) + ศุกร์(วันนี้)
  // luckyNumbers still read from today's day-lord Taksa (ศรี/เดช/มูละ)
  assert.deepEqual(f.luckyNumbers, [4, 3, 7]); // ศรี=พุธ เดช=อังคาร มูละ=เสาร์
  // different birth lord changes the personal colors
  const g = dailyFortune(7, "2026-11-29", "1996-11-20"); // วันพุธ
  assert.notEqual(g.mainColor, f.mainColor);
});

test("wednesdayVariant / birthLord: พุธกลางวัน vs พุธกลางคืน", () => {
  // 1996-11-20 = วันพุธ; 1996-11-21 = วันพฤหัสบดี
  assert.equal(wednesdayVariant("1996-11-21"), null); // non-Wednesday
  assert.equal(wednesdayVariant("1996-11-20"), "day"); // no time → วัน (พฤติกรรมเดิม)
  assert.equal(wednesdayVariant("1996-11-20", "06:00"), "day");
  assert.equal(wednesdayVariant("1996-11-20", "17:59"), "day");
  assert.equal(wednesdayVariant("1996-11-20", "18:00"), "night");
  assert.equal(wednesdayVariant("1996-11-20", "23:59"), "night");
  assert.equal(wednesdayVariant("1996-11-21", "00:00"), "night"); // พุธ 18:00 → เช้าพฤหัส
  assert.equal(wednesdayVariant("1996-11-21", "05:59"), "night");
  assert.equal(wednesdayVariant("1996-11-21", "06:00"), null); // พฤหัสปกติ ไม่เกี่ยวพุธ
  assert.equal(birthLord("1996-11-20"), "พุธ");
  assert.equal(birthLord("1996-11-20", "18:00"), "ราหู");
  assert.equal(birthLord("1996-11-21", "05:59"), "ราหู");
  assert.equal(birthLord("1996-11-21"), "พฤหัสบดี"); // non-Wednesday ไม่เปลี่ยน
  // personal colors: พุธกลางคืน (ราหู) ≠ พุธกลางวัน (พุธ) — same date
  const night = dailyFortune(7, "2026-11-29", "1996-11-20", "18:00");
  const day = dailyFortune(7, "2026-11-29", "1996-11-20");
  assert.notDeepEqual(night.avoidColors, day.avoidColors);
});

test("signCompatibility matches reference tables", () => {
  const c = signCompatibility(7); // Scorpio
  assert.deepEqual(c.best.map((s) => s.index), [3, 11, 5]);
  assert.deepEqual(c.caution.map((s) => s.index), [4, 1]);
  // every sign has best + caution, no self-pairs
  for (let i = 0; i < 12; i++) {
    const cc = signCompatibility(i);
    const all = [...cc.best, ...cc.caution];
    assert.ok(all.length >= 4 && all.length <= 5, `sign ${i} count ${all.length}`);
    for (const s of all) assert.notEqual(s.index, i, `sign ${i} lists itself`);
  }
});

test("naksatraCompatibility matches reference tables", () => {
  // Rat (1996): best Dragon, Monkey, Ox; caution Horse, Rooster
  const r = naksatraCompatibility(0);
  assert.deepEqual(r.best.map((s) => s.name), ["มะโรง", "วอก", "ฉลู"]);
  assert.deepEqual(r.caution.map((s) => s.name), ["มะเมีย", "ระกา"]);
  // every zodiac has best + caution, no self-pairs (self-listings are source
  // typos, excluded by construction)
  const names = ["ชวด", "ฉลู", "ขาล", "เถาะ", "มะโรง", "มะเส็ง", "มะเมีย", "มะแม", "วอก", "ระกา", "จอ", "กุน"];
  for (let i = 0; i < 12; i++) {
    const cc = naksatraCompatibility(i);
    assert.ok(cc.best.length >= 2 && cc.caution.length >= 1, `nak ${i} too short`);
    for (const s of [...cc.best, ...cc.caution]) assert.notEqual(s.name, names[i], `nak ${i} lists itself`);
  }
});
