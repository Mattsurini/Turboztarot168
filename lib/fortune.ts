// Static Thai fortune tables + deterministic per-date generation.
// Tables are lookup data (no ephemeris); XALEN is reserved for future
// birth-time features (ascendant/moon sign). Keep pure: no Date.now(), no IO.

export type Gender = "f" | "m";

export interface BirthProfile {
  date: string; // YYYY-MM-DD (Bangkok wall time)
  gender: Gender;
  time?: string; // HH:MM (Bangkok, optional) — needed for พุธกลางวัน/พุธกลางคืน
}

export interface ThaiSign {
  index: number; // 0..11
  name: string;
  latin: string;
  glyph: string;
  range: string;
  element: string;
  desc: string;
  strength: string;
  weakness: string;
}

export interface Naksatra {
  char: string;
  name: string;
}

export interface DailyFortune {
  dateKey: string; // YYYY-MM-DD Bangkok
  overall: number; // 1..5
  overallLabel: string;
  love: number;
  work: number;
  money: number;
  health: number;
  loveText: string;
  workText: string;
  moneyText: string;
  healthText: string;
  luckyNumbers: number[]; // [ศรี, เดช, มูละ] ตามทักษา 1..8
  mainColor: string; // สีเด่นวันนี้ (สูตรเฉพาะบุคคล orangecathora)
  workColor: string; // สีเน้นงาน/ความมั่นใจ (ภูมิเดช)
  moneyColor: string; // สีเน้นเงิน/ความมั่นคง (ภูมิมูละ)
  avoidColors: string[]; // สีควรเลี่ยง = ดาวกาลกิณีพื้นดวง + วันนี้
}

// Fixed per-zodiac compatibility (source: hdmall.co.th profile pages; the
// reference only lists best + caution pairs, no middle tier).
export interface NakCompat {
  best: Naksatra[];
  caution: Naksatra[];
}

export interface SignCompat {
  best: ThaiSign[];
  caution: ThaiSign[];
}

// ---- Thai zodiac (sun sign by date) -------------------------------------

export const THAI_SIGNS: ThaiSign[] = [
  { index: 0, name: "ราศีเมษ", latin: "Aries", glyph: "♈", range: "16 เม.ย. - 15 พ.ค.", element: "ธาตุไฟ", desc: "กล้าหาญ มุ่งมั่น มีพลังขับเคลื่อนสูง แต่บางครั้งเร่งรีบจนลืมรอบคอบ", strength: "กล้าตัดสินใจ", weakness: "ใจร้อน โกรธง่าย" },
  { index: 1, name: "ราศีพฤษภ", latin: "Taurus", glyph: "♉", range: "16 พ.ค. - 15 มิ.ย.", element: "ธาตุดิน", desc: "มั่นคง จริงจัง อดทนสูง รักความมั่นคงแต่ยึดติดกับสิ่งเดิม ๆ", strength: "พึ่งพาได้", weakness: "ดื้อ ไม่ยืดหยุ่น" },
  { index: 2, name: "ราศีเมถุน", latin: "Gemini", glyph: "♊", range: "16 มิ.ย. - 15 ก.ค.", element: "ธาตุลม", desc: "ช่างพูด ช่างคิด เรียนรู้ไว มีเสน่ห์ทางภาษา แต่สมาธิกระจัดกระจาย", strength: "เจรจาเก่ง", weakness: "เปลี่ยนใจง่าย" },
  { index: 3, name: "ราศีกรกฎ", latin: "Cancer", glyph: "♋", range: "16 ก.ค. - 15 ส.ค.", element: "ธาตุน้ำ", desc: "อ่อนโยน รักครอบครัว ใจเย็นและเอาใจใส่คนอื่นสูง แต่บางทีเก็บอารมณ์จนกลายเป็นทุกข์", strength: "ปกป้องคนรัก", weakness: "อ่อนไหว จำแค้น" },
  { index: 4, name: "ราศีสิงห์", latin: "Leo", glyph: "♌", range: "16 ส.ค. - 15 ก.ย.", element: "ธาตุไฟ", desc: "มั่นใจ มีเสน่ห์เป็นผู้นำ ชอบอยู่ศูนย์กลางแต่บางครั้งลืมฟังคนอื่น", strength: "เป็นผู้นำ", weakness: "เอาแต่ใจ ฟอร์มจัด" },
  { index: 5, name: "ราศีกันย์", latin: "Virgo", glyph: "♍", range: "16 ก.ย. - 15 ต.ค.", element: "ธาตุดิน", desc: "พิถีพิถัน กระตือรือร้น มีวินัยในตนเอง แต่บางทีวิจารณ์ตัวเองและคนอื่นเกินไป", strength: "ทำงานละเอียด", weakness: "จู้จี้ น้อยใจง่าย" },
  { index: 6, name: "ราศีตุล", latin: "Libra", glyph: "♎", range: "16 ต.ค. - 15 พ.ย.", element: "ธาตุลม", desc: "รักความสมดุล มีเสน่ห์ เข้าใจคนง่าย แต่บางทีตัดสินใจไม่เด็ดขาด", strength: "ประนีประนอมเก่ง", weakness: "กลัวขัดแย้ง" },
  { index: 7, name: "ราศีพิจิก", latin: "Scorpio", glyph: "♏", range: "16 พ.ย. - 15 ธ.ค.", element: "ธาตุน้ำ", desc: "ลึกซึ้ง จริงจัง จ้องสิ่งตรงหน้าแบบไม่มีอะไรหลุดรอด แต่บางทีเก็บความแค้นไว้นาน", strength: "เป็นเพื่อนที่วางใจได้", weakness: "ขี้หึง" },
  { index: 8, name: "ราศีธนู", latin: "Sagittarius", glyph: "♐", range: "16 ธ.ค. - 15 ม.ค.", element: "ธาตุไฟ", desc: "รักอิสระ ใจกว้าง มองโลกในแง่ดี แต่บางทีพูดแรงโดยไม่ทันคิด", strength: "มองการณ์ไกล", weakness: "ไม่อดทน" },
  { index: 9, name: "ราศีมกร", latin: "Capricorn", glyph: "♑", range: "16 ม.ค. - 15 ก.พ.", element: "ธาตุดิน", desc: "มีวินัย ตั้งเป้าหมายชัด อดทนสูง แต่บางทีจริงจังกับตัวเองเกินไปจนลืมพัก", strength: "รับผิดชอบสูง", weakness: "เครียดง่าย" },
  { index: 10, name: "ราศีกุมภ์", latin: "Aquarius", glyph: "♒", range: "16 ก.พ. - 15 มี.ค.", element: "ธาตุลม", desc: "คิดนอกกรอบ มนุษยธรรม ชอบช่วยเหลือคนแต่บางทีเย็นชาเกิน", strength: "สร้างสรรค์", weakness: "ดื้อเงียบ" },
  { index: 11, name: "ราศีมีน", latin: "Pisces", glyph: "♓", range: "16 มี.ค. - 15 เม.ย.", element: "ธาตุน้ำ", desc: "จินตนาการสูง อ่อนโยน เข้าใจคนอื่นดี แต่บางทีหนีปัญหาด้วยการหลีกโลก", strength: "มีเมตตาสูง", weakness: "ลังเล" },
];

// Thai convention: each sign runs from the 16th of its month to the 15th of
// the next (e.g. Scorpio = 16 พ.ย. - 15 ธ.ค.). Aries = 16 เม.ย. - 15 พ.ค.
export function thaiSignByDate(date: string): ThaiSign {
  const [, m, d] = date.split("-").map(Number);
  const idx = d >= 16 ? (m - 4 + 12) % 12 : (m - 5 + 12) % 12;
  return THAI_SIGNS[idx];
}

export function ageInBangkok(date: string, todayKey: string): number {
  const [by, bm, bd] = date.split("-").map(Number);
  const [ty, tm, td] = todayKey.split("-").map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age--;
  return Math.max(0, age);
}

// ---- Chinese zodiac ------------------------------------------------------

export const NAKSATRA: Naksatra[] = [
  { char: "鼠", name: "ชวด" }, { char: "牛", name: "ฉลู" }, { char: "虎", name: "ขาล" },
  { char: "兔", name: "เถาะ" }, { char: "龍", name: "มะโรง" }, { char: "蛇", name: "มะเส็ง" },
  { char: "馬", name: "มะเมีย" }, { char: "羊", name: "มะแม" }, { char: "猴", name: "วอก" },
  { char: "雞", name: "ระกา" }, { char: "狗", name: "จอ" }, { char: "猪", name: "ซิน" },
];

const NAKSATRA_TEXT = [
  "ช่างสังเกต ฉลาด รู้จักเก็บออม และมองหาทางออกเสมอ",
  "อดทน มั่นคง ใจเย็น ทำงานหนักจนได้ผลลัพธ์จริง",
  "กล้าหาญ มีพลัง นำคนเก่ง แต่ต้องระวังเรื่องอารมณ์",
  "อ่อนโยน มีเสน่ห์ เข้าสังคมง่าย แต่บางครั้งลังเลเกินไป",
  "มีวิสัยทัศน์ เป็นผู้นำ แต่บางครั้งยึดมั่นในทางของตนมากไป",
  "รอบคอบ ไหวพริบดี คิดก่อนลงมือ แต่ต้องระวังคิดมากเกิน",
  "รักอิสระ พลังสูง เรียนรู้ไว แต่บางทีไม่มีคนตามทัน",
  "ใจบุญ ชอบทำงานให้คนอื่น แต่บางทีลืมตัวเอง",
  "ฉลาด ไหวพริบดี แก้สถานการณ์เก่ง แต่บางทีพูดแรงไป",
  "ขยัน รับผิดชอบสูง แต่บางครั้งยึดติดจนไม่ยอมเปลี่ยน",
  "ซื่อสัตย์ กล้าหาญ เป็นที่พึ่งของคนอื่น แต่บางทีดื้อ",
  "ใจกว้าง ช่วยเหลือคนรอบตัว แต่บางครั้งเก็บไม่ลง",
];

export function naksatraByYear(date: string): { item: Naksatra; text: string; index: number } {
  const year = Number(date.slice(0, 4));
  const idx = (year - 4) % 12; // 1984 = Rat, 2539 BE = 1996 = Rat
  return { item: NAKSATRA[idx], text: NAKSATRA_TEXT[idx], index: idx };
}

// ---- Birth day -----------------------------------------------------------

const WEEKDAYS: { name: string; planet: string; color: string; text: string }[] = [
  { name: "วันอาทิตย์", planet: "พระอาทิตย์", color: "สีแดง", text: "มีพลังนำคนเก่ง แต่ต้องระวังอารมณ์ร้อนและความคิดถึงตัวเองมากไป" },
  { name: "วันจันทร์", planet: "พระจันทร์", color: "สีขาว", text: "ใจเย็น เข้าใจคนง่าย มีเสน่ห์ แต่ต้องระวังความลังเล" },
  { name: "วันอังคาร", planet: "พระอังคาร", color: "สีส้ม", text: "กล้า ทำเร็ว ลงมือก่อนใคร แต่ต้องระวังเรื่องความใจร้อน" },
  { name: "วันพุธ", planet: "พระพุธ", color: "สีเขียว", text: "เจรจาเก่ง เรียนรู้ไว เหมาะกับงานที่ต้องใช้สมอง" },
  { name: "วันพฤหัสบดี", planet: "พระพฤหัสบดี", color: "สีเหลือง", text: "มีเมตตา เป็นที่พึ่งของคนอื่น แต่ต้องระวังการคาดหวังสูง" },
  { name: "วันศุกร์", planet: "พระศุกร์", color: "สีชมพู", text: "มีเสน่ห์ ชีวิตมีสุข แต่ต้องระวังการหลงใหลในความสะดวกสบาย" },
  { name: "วันเสาร์", planet: "พระเสาร์", color: "สีน้ำเงิน", text: "รับผิดชอบสูง อดทนได้ แต่ต้องระวังความเครียดและจริงจังเกินไป" },
];

export function birthDayInfo(date: string): (typeof WEEKDAYS)[number] {
  // Parse as Bangkok wall time to get the correct weekday.
  const [y, m, d] = date.split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return WEEKDAYS[wd];
}

// ---- Lucky number --------------------------------------------------------

// Thai numerology: 1..9 digit readings (deterministic per number).
const LUCKY_TEXT = [
  "",
  "เลข 1 สื่อถึงพลังการเริ่มต้นใหม่ มีผู้นำในใจ ควรใช้พลังนี้เปิดเส้นทางของตัวเอง",
  "เลข 2 สื่อถึงความสมดุลและพลังจากคนรอบข้าง การทำงานร่วมกับผู้อื่นจะนำผลดีมาให้",
  "เลข 3 สื่อถึงความคิดสร้างสรรค์และเสน่ห์การสื่อสาร งานที่ต้องใช้คำพูดจะก้าวหน้า",
  "เลข 4 สื่อถึงความมั่นคงและการลงมือทำอย่างอดทน ผลจะมาจากความสม่ำเสมอ",
  "เลข 5 สื่อถึงการเปลี่ยนแปลงและโอกาสใหม่ ระวังการตัดสินใจเร็วเกินไป",
  "เลข 6 สื่อถึงความรักและความห่วงใย เรื่องครอบครัวและคนรักจะนำโชคมาให้",
  "เลข 7 สื่อถึงพลังทางจิตและการเรียนรู้ สิ่งที่ดูเหมือนปิดอยู่กำลังเปิดให้ค้นหา",
  "เลข 8 สื่อถึงความมั่งคั่งและการบริหารจัดการ การเงินจะดีขึ้นหากวางแผนให้รอบคอบ",
  "เลข 9 สื่อถึงความสมบูรณ์และการเริ่มต้นรอบใหม่ ปล่อยสิ่งเก่าไปเพื่อเปิดทางให้สิ่งใหม่",
];

export function luckyNumberInfo(date: string): { number: number; title: string; text: string } {
  // Digital root of all birth-date digits (1..9): e.g. 1996-11-20 → 1+9+9+6+1+1+2+0=29 → 11 → 2.
  const digits = date.replace(/-/g, "").split("").reduce((s, c) => s + Number(c), 0);
  const n = digits % 9 === 0 ? 9 : digits % 9;
  return {
    number: n,
    title: "เลขประจำตัว",
    text: LUCKY_TEXT[n],
  };
}

// ---- Deterministic daily generation --------------------------------------

export const LEVEL_LABEL = ["", "ต่ำ", "ต่ำ-กลาง", "ปานกลาง", "ดี", "ดีมาก"];

const LOVE_TEXT = [
  "วันนี้อารมณ์ไม่เข้ากันกับคนรัก ควรระวังคำพูด",
  "ความรักมีเรื่องให้คิด ควรคุยกันตรง ๆ ก่อนเรื่องเล็กจะใหญ่",
  "ความรักค่อนข้างราบรื่น มีเรื่องน่ารัก ๆ ให้เกิดขึ้น",
  "คนมีคู่ได้กำลังใจดี ส่วนคนโสดมีโอกาสเจอคนถูกใจ",
  "วันแห่งความรัก โชคดีทุกด้าน มีข่าวดีหรือความหวานเข้ามา",
];
const WORK_TEXT = [
  "วันนี้อึดอัด ควรระวังเพื่อนร่วมทีมที่เข้าใจผิดกัน",
  "งานมีเรื่องต้องคิดเยอะ ควรระมัดระวังการสื่อสาร",
  "เน้นงานที่ค้างคาอยู่ ระวังแผนด่วนที่ไม่ตรงเป้าหมาย",
  "งานก้าวหน้าดี มีคนช่วยหรือมีผู้ใหญ่สนับสนุน",
  "วันแห่งความสำเร็จในการงาน มีข่าวดีหรือผลตอบแทนที่ดีเข้ามา",
];
const MONEY_TEXT = [
  "การเงินตึงตัว ระวังรายจ่ายที่ไม่จำเป็น",
  "การเงินพอไปได้ แต่มีรายจ่ายเพิ่ม ควรใช้แต่พอดี",
  "การเงินราบรื่น มีรายจ่ายเพิ่มแต่ควบคุมได้",
  "เงินไหลเข้าดี มีโอกาสได้ของแถมหรือเงินโบนัส",
  "วันแห่งความมั่งคั่ง โชคเงินเข้าหา ควรใช้ให้ถูกทาง",
];
const HEALTH_TEXT = [
  "สุขภาพอ่อนแอ ควรพักให้พอ ระวังโรคเล็ก ๆ",
  "สุขภาพพอใช้ได้ แต่พักผ่อนน้อยเกินไป",
  "สุขภาพโอเค ไม่มีอะไรน่าเป็นห่วง แค่ระวังเมื่อยล้า",
  "ร่างกายฟิตดี มีพลัง ทำอะไรได้เต็มที่",
  "วันแห่งสุขภาพดี พลังงานล้น ควรออกกำลังกาย",
];

// ทักษาตามดาวประจำวัน (สูตร orangecathora): หมุนวงจร 8 ดาวตามเจ้าวัน
// (อาทิตย์=จันทร์=…=เสาร์ ตามลำดับวัน, พุธไม่ระบุเวลา → พุธกลางวัน).
// เลขมงคล = [ศรี, เดช, มูละ]; สีมงคล = สีดาวศรี; สีเลี่ยง = สีดาวกาลกิณี.
const TAKSA_CYCLE = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "เสาร์", "พฤหัสบดี", "ราหู", "ศุกร์"];
const TAKSA_HOUSES = ["บริวาร", "อายุ", "เดช", "ศรี", "มูละ", "อุตสาหะ", "มนตรี", "กาลกิณี"];
const PLANET_NUM: Record<string, number> = {
  อาทิตย์: 1, จันทร์: 2, อังคาร: 3, พุธ: 4, พฤหัสบดี: 5, ศุกร์: 6, เสาร์: 7, ราหู: 8,
};
const PLANET_COLOR: Record<string, string> = {
  อาทิตย์: "สีแดง", จันทร์: "สีขาว", อังคาร: "สีชมพู", พุธ: "สีเขียว",
  พฤหัสบดี: "สีเหลือง", ศุกร์: "สีฟ้า", เสาร์: "สีดำ", ราหู: "สีเทา",
};

function taksaHouses(dayLord: string): Record<string, string> {
  const i = TAKSA_CYCLE.indexOf(dayLord);
  if (i < 0) throw new Error(`Unknown day lord: ${dayLord}`);
  return Object.fromEntries(TAKSA_HOUSES.map((h, j) => [h, TAKSA_CYCLE[(i + j) % 8]]));
}

// shortcut: planet→domain weights are a heuristic, not a classic ทักษาปกรณ์ table; replace if a reference table is supplied.
const DOMAIN_HOUSES = {
  love: ["ศรี", "มนตรี"],
  work: ["เดช", "อุตสาหะ", "มนตรี"],
  money: ["มูละ", "ศรี"],
  health: ["อายุ"],
} as const;
const PLANET_DOMAIN: Record<string, number[]> = {
  อาทิตย์: [0, 2, 0, 1],
  จันทร์: [2, -1, 0, 1],
  อังคาร: [-2, 1, -1, -2],
  พุธ: [0, 1, 1, 0],
  พฤหัสบดี: [1, 1, 2, 2],
  ศุกร์: [2, 0, 1, 1],
  เสาร์: [-1, -1, -1, -2],
  ราหู: [-2, -2, -2, -2],
};
function taksaDomainScores(birthLord: string, todayLord: string) {
  const natal = taksaHouses(birthLord);
  const current = taksaHouses(todayLord);
  function score(houses: readonly string[], domain: number): number {
    const raw = houses.reduce(
      (sum, h) => sum + PLANET_DOMAIN[natal[h]][domain] + PLANET_DOMAIN[current[h]][domain],
      0,
    ) / houses.length;
    return Math.max(1, Math.min(5, 3 + Math.round(raw)));
  }
  return {
    love: score(DOMAIN_HOUSES.love, 0),
    work: score(DOMAIN_HOUSES.work, 1),
    money: score(DOMAIN_HOUSES.money, 2),
    health: score(DOMAIN_HOUSES.health, 3),
  };
}

export function dayLord(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

// พุธกลางวัน/พุธกลางคืน (เวลาเกิด Bangkok):
// - พุธ 18:00–23:59 = พุธกลางคืน; พุธ 06:00–17:59 (หรือไม่ใส่เวลา) = พุธกลางวัน
// - 00:00–05:59 ของเช้าวันพฤหัสบดี (หลังพุธ 18:00) = พุธกลางคืน
// คืน "night" → ดาวประจำวันคือราหู (ใช้กับทักษา/สีเฉพาะบุคคล)
export function wednesdayVariant(date: string, time?: string): "day" | "night" | null {
  const lord = dayLord(date);
  const [h] = time?.split(":").map(Number) ?? [];
  if (lord === "พุธ") return h !== undefined && h >= 18 ? "night" : "day";
  if (lord === "พฤหัสบดี") return h !== undefined && h < 6 ? "night" : null;
  return null;
}

export function birthLord(date: string, time?: string): string {
  return wednesdayVariant(date, time) === "night" ? "ราหู" : dayLord(date);
}

// สีมงคลเฉพาะบุคคล: พิจารณาทักษาพื้นดวง(วันเกิด) + ทักษาวันนี้.
// วันเกิดวันพุธ: birthLord() แยกพุธกลางวัน/พุธกลางคืนตามเวลาเกิด (กลางคืน → ราหู);
// ไม่ใส่เวลาเกิด → พุธกลางวัน (ตรงกับพฤติกรรม orangecathora เมื่อไม่กรอกเวลาเกิด).
// สูตรตรงตาม orangecathora /fortune-colors.mjs personalColors().
const PERSONAL_BORN = { ศรี: 5, เดช: 4, มูละ: 4, มนตรี: 2 } as const;
const PERSONAL_CURRENT = { ศรี: 4, เดช: 3, มูละ: 3, มนตรี: 1 } as const;

export function personalColors(lord: string, dateKey: string): {
  mainColor: string;
  workColor: string;
  moneyColor: string;
  avoidColors: string[];
} {
  const natal = taksaHouses(lord);
  const today = taksaHouses(dayLord(dateKey));
  const avoid = [...new Set([natal.กาลกิณี, today.กาลกิณี])];
  const score = (p: string) =>
    (Object.entries(PERSONAL_BORN) as [keyof typeof PERSONAL_BORN, number][])
      .reduce((a, [h, w]) => a + (natal[h] === p ? w : 0), 0) +
    (Object.entries(PERSONAL_CURRENT) as [keyof typeof PERSONAL_CURRENT, number][])
      .reduce((a, [h, w]) => a + (today[h] === p ? w : 0), 0);
  const available = TAKSA_CYCLE.filter((p) => !avoid.includes(p));
  const ranked = [...available].sort(
    (a, b) => score(b) - score(a) || TAKSA_CYCLE.indexOf(a) - TAKSA_CYCLE.indexOf(b),
  );
  // สีแยกหมวด: หมวดไหนได้คะแนนหมวดนั้นสูงสุด (total score ตัดผลเสมอ).
  const category = (h: keyof typeof PERSONAL_BORN) =>
    [...available].sort((a, b) => {
      const contrib = (p: string) =>
        (natal[h] === p ? PERSONAL_BORN[h] : 0) + (today[h] === p ? PERSONAL_CURRENT[h] : 0);
      return contrib(b) - contrib(a) || score(b) - score(a) || TAKSA_CYCLE.indexOf(a) - TAKSA_CYCLE.indexOf(b);
    })[0];
  return {
    mainColor: PLANET_COLOR[ranked[0]],
    workColor: PLANET_COLOR[category("เดช")],
    moneyColor: PLANET_COLOR[category("มูละ")],
    avoidColors: avoid.map((p) => PLANET_COLOR[p]),
  };
}

export function dailyFortune(signIndex: number, dateKey: string, birthDateKey: string, birthTime?: string): DailyFortune {
  const natalLord = birthLord(birthDateKey, birthTime);
  const taksa = taksaDomainScores(natalLord, dayLord(dateKey));
  const love = taksa.love;
  const work = taksa.work;
  const money = taksa.money;
  const health = taksa.health;
  const overall = Math.round((love + work + money + health) / 4);
  const t = taksaHouses(dayLord(dateKey));
  const pc = personalColors(natalLord, dateKey);
  return {
    dateKey,
    overall,
    overallLabel: LEVEL_LABEL[overall],
    love, work, money, health,
    loveText: LOVE_TEXT[love - 1],
    workText: WORK_TEXT[work - 1],
    moneyText: MONEY_TEXT[money - 1],
    healthText: HEALTH_TEXT[health - 1],
    luckyNumbers: [PLANET_NUM[t.ศรี], PLANET_NUM[t.เดช], PLANET_NUM[t.มูละ]],
    mainColor: pc.mainColor,
    workColor: pc.workColor,
    moneyColor: pc.moneyColor,
    avoidColors: pc.avoidColors,
  };
}

// ---- Compatibility -------------------------------------------------------

// Indexes: 0=เมษ 1=พฤษภ 2=เมถุน 3=กรกฎ 4=สิงห์ 5=กันย์ 6=ตุล 7=พิจิก
// 8=ธนู 9=มกร 10=กุมภ์ 11=มีน
const SIGN_COMPAT: Record<number, { best: number[]; caution: number[] }> = {
  0: { best: [4, 8, 10], caution: [3, 9] },
  1: { best: [5, 9, 3], caution: [4, 10] },
  2: { best: [6, 10, 4], caution: [7, 5] },
  3: { best: [7, 11, 1], caution: [0, 6] },
  4: { best: [0, 8, 6], caution: [1, 7] },
  5: { best: [1, 9, 3], caution: [8, 2] },
  6: { best: [2, 10, 4], caution: [3, 9] },
  7: { best: [3, 11, 5], caution: [4, 1] },
  8: { best: [0, 4, 10], caution: [7, 5] },
  9: { best: [1, 5, 7], caution: [0, 6] },
  10: { best: [2, 6, 8], caution: [1, 7] },
  11: { best: [3, 1, 7], caution: [2, 8] },
};

export function signCompatibility(signIndex: number): SignCompat {
  const c = SIGN_COMPAT[signIndex];
  const map = (i: number) => THAI_SIGNS[i];
  return { best: c.best.map(map), caution: c.caution.map(map) };
}

// Indexes: 0=ชวด 1=ฉลู 2=ขาล 3=เถาะ 4=มะโรง 5=มะเส็ง 6=มะเมีย 7=มะแม
// 8=วอก 9=ระกา 10=จอ 11=กุน
const NAK_COMPAT: Record<number, { best: number[]; caution: number[] }> = {
  0: { best: [4, 8, 1], caution: [6, 9] },
  1: { best: [5, 9], caution: [7] },
  2: { best: [4, 8, 1], caution: [8, 5] },
  3: { best: [0, 7, 11], caution: [9, 4] },
  4: { best: [2, 8, 9], caution: [6, 3] },
  5: { best: [8, 9, 1], caution: [2, 7] },
  6: { best: [2, 7, 11], caution: [0, 4] },
  7: { best: [3, 6, 11], caution: [1, 10] },
  8: { best: [4, 0, 5], caution: [2, 11] },
  9: { best: [5, 1, 4], caution: [3, 10] },
  10: { best: [3, 4], caution: [6, 9] },
  11: { best: [3, 7], caution: [5, 8] },
};

export function naksatraCompatibility(nakIndex: number): NakCompat {
  const c = NAK_COMPAT[nakIndex];
  const map = (i: number) => NAKSATRA[i];
  return { best: c.best.map(map), caution: c.caution.map(map) };
}

export const GENDER_LABEL: Record<Gender, string> = { f: "หญิง", m: "ชาย" };
