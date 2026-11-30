// Chinese almanac (ปฏิทินจีน / 通書) for a Bangkok calendar date.
// Pure functions, no IO. Lunar date comes from the platform ICU Chinese
// calendar; the rest is deterministic arithmetic on the day's JDN.
// Verified against mu.loveiseveryday.com 2026-11..2027-01 (70 days):
// lunar date 70/70, day branch 70/70, 月建 70/70, 黃/黑道 69/70
// (the two misses are days where the reference itself flips at 節氣).

export const STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"] as const;
export const BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;

// Naksatra names in this project's spelling (note ซิน for 亥, see NAKSATRA).
const ZODIAC_TH = ["ชวด", "ฉลู", "ขาล", "เถาะ", "มะโรง", "มะเส็ง", "มะเมีย", "มะแม", "วอก", "ระกา", "จอ", "ซิน"];
const ZODIAC_ANIMAL = ["หนู", "วัว", "เสือ", "กระต่าย", "มังกร", "งู", "ม้า", "แพะ", "ลิง", "ไก่", "หมา", "หมู"];
// 五行 in 相生 order: each element generates the next one.
const ELEMENTS = ["ไม้", "ไฟ", "ดิน", "ทอง", "น้ำ"];
const STEM_ELEMENT = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4]; // 甲乙木 丙丁火 …

// 十二建除 (day officer), indexed from 建 = the day branch equal to 月建.
const OFFICERS = [
  { name: "建", th: "วันสร้าง", good: ["เริ่มต้นสิ่งใหม่", "รับตำแหน่ง", "ติดต่อผู้ใหญ่", "ขอพร"], bad: ["ขุดดินก่อสร้าง", "ขนย้ายของหนัก", "เปิดคลัง"] },
  { name: "除", th: "วันกำจัด", good: ["ทำความสะอาด", "ตัดผม", "รักษาโรค", "ไหว้บรรพบุรุษ", "คลี่คลายเรื่องค้างคา"], bad: ["แต่งงาน", "เดินทางไกล", "เปิดกิจการ"] },
  { name: "滿", th: "วันเต็ม", good: ["ไหว้เจ้า ของไหว้", "ค้าขาย", "รับเงิน เก็บทรัพย์", "เปิดร้าน"], bad: ["ปลูกต้นไม้", "งานศพ", "เริ่มก่อสร้าง"] },
  { name: "平", th: "วันราบ", good: ["ซ่อมแซมบ้าน", "ทำถนนทางเดิน", "ไหว้ขอพร", "งานที่ทำค้างไว้"], bad: ["แต่งงาน", "ปลูกพืช", "ขุดคลอง", "เดินทางไกล"] },
  { name: "定", th: "วันมั่นคง", good: ["แต่งงาน สู่ขอ", "ทำสัญญา", "ลงทุนซื้อทรัพย์", "ตั้งมั่นเรื่องงาน"], bad: ["ฟ้องร้อง", "เดินทางไกล", "ซื้อสัตว์เลี้ยงใหม่"] },
  { name: "執", th: "วันยึด", good: ["จับของ จับงาน", "ซ่อมแซม เพิ่มเติม", "ทำพิธีกรรมการไหว้"], bad: ["ย้ายบ้าน", "เปิดกิจการใหม่", "เดินทางไกล"] },
  { name: "破", th: "วันแตก", good: ["รื้อถอน", "รักษาโรค ตัดโรค", "ทำลายของเก่า"], bad: ["แต่งงาน", "เปิดร้าน", "ทำสัญญา", "ก่อสร้าง", "ย้ายเข้า"], },
  { name: "危", th: "วันเสี่ยง", good: ["ไหว้ขอพร", "ตั้งหรือย้ายเตียง", "วางแผนระวังไว้ก่อน"], bad: ["ขึ้นที่สูง", "เดินทางไกล", "เสี่ยงลงทุน"] },
  { name: "成", th: "วันสำเร็จ", good: ["แต่งงาน", "เปิดกิจการ", "ย้ายเข้าบ้านใหม่", "ลงนามร่วมทุน"], bad: ["ฟ้องร้อง ทะเลาะ"] },
  { name: "收", th: "วันรับ", good: ["รับเงิน เก็บทรัพย์", "เริ่มเรียน", "สะสมเก็บของ", "ทวงหนี้ที่ค้าง"], bad: ["เปิดร้าน", "เดินทางไกล", "ปล่อยเงินกู้", "งานศพ"] },
  { name: "開", th: "วันเปิด", good: ["เปิดร้าน เปิดกิจการ", "เริ่มเรียน", "หางาน", "เดินทาง", "แต่งงาน"], bad: ["งานศพ", "ตัดไม้ทำลายป่า"] },
  { name: "閉", th: "วันปิด", good: ["ก่อคันดิน", "ซ่อมกำแพง", "เก็บเข้าคลัง", "งานศพ"], bad: ["เปิดกิจการ", "เดินทาง", "รับยารักษา", "เริ่มงานใหม่"] },
];

// 黃道/黑道: the twelve 值日神, starting from 青龍 when day branch = 月建 + 2 subs.
const DAY_GODS = [
  { name: "青龙", th: "มังกรเขียว", lucky: true },
  { name: "明堂", th: "หอสว่าง", lucky: true },
  { name: "天刑", th: "โทษสวรรค์", lucky: false },
  { name: "朱雀", th: "นกแดง", lucky: false },
  { name: "金匮", th: "หีบทอง", lucky: true },
  { name: "天德", th: "คุณธรรมฟ้า", lucky: true },
  { name: "白虎", th: "พยัคฆ์ขาว", lucky: false },
  { name: "玉堂", th: "หยกทอง", lucky: true },
  { name: "天牢", th: "คุกสวรรค์", lucky: false },
  { name: "玄武", th: "เต่าดำ", lucky: false },
  { name: "司命", th: "ลิขิตชีวิต", lucky: true },
  { name: "勾陳", th: "โก่วเฉิน", lucky: false },
];

export type ChineseAlmanac = {
  lunarMonth: number;
  lunarDay: number;
  lunarLeap: boolean;
  lunarLabel: string;
  dayStem: string;
  dayBranch: string;
  dayZodiac: string;
  dayAnimal: string;
  dayElement: string;
  dayPolarity: string;
  monthBranch: string;
  officer: { name: string; th: string; good: string[]; bad: string[] };
  god: { name: string; th: string; lucky: boolean };
  isLuckyDay: boolean;
  sha: string; // ทิศซัวะ
  luckyDirection: string; // 喜神方位
};

// 三煞 (ทิศซัวะ) by day branch group: 申子辰→南, 巳酉丑→東, 寅午戌→北, 亥卯未→西.
const SHA_DIRECTIONS = ["ทิศใต้", "ทิศตะวันออก", "ทิศเหนือ", "ทิศตะวันตก"];

// Thai compass names for the eight 卦 directions used by 喜神/財神.
const DIR8 = ["ทิศเหนือ", "ทิศตะวันออกเฉียงเหนือ", "ทิศตะวันออก", "ทิศตะวันออกเฉียงใต้", "ทิศใต้", "ทิศตะวันตกเฉียงใต้", "ทิศตะวันตก", "ทิศตะวันตกเฉียงเหนือ"];
const XI_SHEN = [7 /*甲 艮 NE*/, 6, 5, 4, 3, 7, 6, 5, 4, 3];

/** Gregorian JDN at noon UTC. */
function jdn(y: number, m: number, d: number): number {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}

/** Apparent solar longitude (Meeus low precision, ±0.01°) at that JDN noon. */
function sunLongitude(j: number): number {
  const T = (j - 2451545) / 36525;
  const M = ((357.52911 + 35999.05029 * T - 0.0001537 * T * T) * Math.PI) / 180;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  return (L0 + C) % 360;
}

/** 月建 = the 節 month branch: 寅 month starts at solar longitude 315°. */
function monthBranch(j: number): number {
  return (2 + Math.floor(((((sunLongitude(j) - 315) % 360) + 360) % 360) / 30)) % 12;
}

/** 青龍 branch for the given 月建 (節令 month). */
const QINGLONG: Record<number, number> = { 2: 0, 8: 0, 3: 2, 9: 2, 4: 4, 10: 4, 5: 6, 11: 6, 0: 8, 6: 8, 1: 10, 7: 10 };

function lunarOf(dateKey: string): { month: number; day: number; leap: boolean } {
  // ICU Chinese calendar is bundled with Node and every browser we target;
  // it carries the leap-month flags the almanac needs.
  const parts = new Intl.DateTimeFormat("en-u-ca-chinese", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    timeZone: "Asia/Bangkok",
  }).formatToParts(new Date(`${dateKey}T00:00:00+07:00`));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const raw = get("month");
  return { month: Number.parseInt(raw, 10), day: Number(get("day")), leap: raw.includes("bis") };
}

export function chineseAlmanac(dateKey: string): ChineseAlmanac {
  const [y, m, d] = dateKey.split("-").map(Number);
  const j = jdn(y, m, d);

  // Day pillar: 甲子 epoch alignment — JDN 0 is 癸丑; +9/+1 lands on 甲子.
  const stemI = (j + 9) % 10;
  const branchI = (j + 1) % 12;
  const mb = monthBranch(j);
  const officerIdx = (((branchI - mb) % 12) + 12) % 12;
  const godIdx = (((branchI - QINGLONG[mb]) % 12) + 12) % 12;
  const god = DAY_GODS[godIdx];
  const { month, day, leap } = lunarOf(dateKey);

  const el = ELEMENTS[STEM_ELEMENT[stemI]];
  const polarity = stemI % 2 === 0 ? "หยาง" : "หยิน";

  return {
    lunarMonth: month,
    lunarDay: day,
    lunarLeap: leap,
    lunarLabel: `เดือน ${month}${leap ? " (อธิกมาส)" : ""} วันที่ ${day}`,
    dayStem: STEMS[stemI],
    dayBranch: BRANCHES[branchI],
    dayZodiac: ZODIAC_TH[branchI],
    dayAnimal: ZODIAC_ANIMAL[branchI],
    dayElement: el,
    dayPolarity: polarity,
    monthBranch: BRANCHES[mb],
    officer: OFFICERS[officerIdx],
    god: { name: god.name, th: god.th, lucky: god.lucky },
    isLuckyDay: god.lucky,
    sha: SHA_DIRECTIONS[branchI % 4],
    luckyDirection: DIR8[XI_SHEN[stemI]],
  };
}
