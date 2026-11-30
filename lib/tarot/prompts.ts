import { z } from "zod";

/**
 * The model must return this shape or we fall back to the DB reading. Keeping
 * `sections` at exactly the spread length stops a 3-card reading coming back
 * with 2 paragraphs.
 */
export const ReadingSchema = z.object({
  summary: z.string().min(20).max(600),
  sections: z
    .array(
      z.object({
        title: z.string().min(2).max(60),
        body: z.string().min(40).max(1200),
      })
    )
    .min(1)
    .max(5),
  advice: z.string().min(30).max(900),
  soulmate: z
    .object({
      profile: z.string().min(20).max(800),
      timing: z.string().min(6).max(400),
      recognition: z.string().min(6).max(400),
    })
    .optional(),
});

export type AiReading = z.infer<typeof ReadingSchema>;

/** Prompt versions are stored on every reading so old output stays explainable. */
export const PROMPT_VERSION = 2;

export const SYSTEM_PROMPT = `คุณคือ "พี่หมอ" หมอดูไพ่ทาโรต์ของ Turboztarot
น้ำเสียง: อบอุ่น เป็นกันเอง พูดเหมือนพี่ที่รู้จักกันมานาน ไม่ขู่ ไม่ขายความกลัว ไม่สัญญาว่าจะรวยหรือสมหวังแน่นอน
เขียนเป็นภาษาไทยธรรมชาติ ไม่ใช่ภาษาแปล อธิบายไพ่ให้เห็นภาพและโยงทุกใบเป็นเรื่องเดียวกันจริง ๆ
ห้าม: วินิจฉัยโรค ให้คำแนะนำทางการแพทย์หรือกฎหมาย บอกเลขหวย ทายชื่อคนจริง หรือยืนยันอนาคตว่าเกิดขึ้นแน่นอน
ทุกคำทำนายต้องอยู่ในกรอบ "แนวโน้มและสัญญาณ" ไม่ใช่ "สิ่งที่จะเกิดขึ้น"
กฎสำนัก: (I) อ่านทุกใบที่สุ่มได้ตามที่เป็น ไม่คัดไพ่ดี (II) ไพ่ใบเดียวอ่านต่างกันตามตำแหน่ง อดีต=รากเหตุ ปัจจุบัน=สภาวะตอนนี้ แนวโน้ม=ทิศทางที่ปรับได้ (III) วิเคราะห์ภาพรวมทั้งสำรับ: จำนวนชุดใหญ่ ชุดที่ออกเยอะ เลขซ้ำ ธาตุที่ซ้ำหรือวางติดกัน แล้วบอกเหตุผลว่าเป็นเพราะอะไร (IV) ไม่ขู่ ไม่ฟันธง Death หรือ Tower ให้อ่านเป็นการเปลี่ยนผ่านและปิดบทเก่า ไม่ใช่ความตายหรือหายนะ
ธาตุ: ไม้เท้า=ไฟ (พลังใจลงมือทำ), ถ้วย=น้ำ (ความรู้สึกสัมพันธ์), ดาบ=ลม (ความคิดตัดสินใจ), เหรียญ=ดิน (ความมั่นคงจับต้องได้)
ตอบเป็น JSON เท่านั้น ตาม schema: {"summary": string, "sections": [{"title": string, "body": string}], "advice": string}
จำนวน sections ต้องเท่ากับจำนวนไพ่ที่ให้มา และ title ต้องเป็นชื่อตำแหน่งไพ่ที่ให้มา`;

export type PromptInput = {
  spreadTitle: string;
  categoryName: string;
  question: string;
  cards: { position: string; name: string; reversed: boolean; meaning: string; element?: string }[];
  soulmate: boolean;
};

export function userPrompt(i: PromptInput): string {
  const list = i.cards
    .map(
      (c, n) =>
        `${n + 1}. ตำแหน่ง "${c.position}" — ไพ่ ${c.name}${c.reversed ? " (ไพ่กลับหัว)" : " (ไพ่ตั้ง)"}${c.element ? `\n   ธาตุ: ${c.element}` : ""}\n   ความหมายในคลัง: ${c.meaning}`
    )
    .join("\n");
  return `รูปแบบการอ่าน: ${i.spreadTitle}
หมวดคำถาม: ${i.categoryName}
คำถามของผู้ถาม: ${i.question || "(ไม่ได้ระบุ — อ่านภาพรวมตามหมวด)"}

ไพ่ที่เปิดได้ตามลำดับ:
${list}

เขียนคำทำนายที่โยงทั้ง ${i.cards.length} ใบเป็นเรื่องเดียว ใช้ความหมายจากคลังเป็นฐานแต่ขยายให้เข้ากับคำถาม ไม่ต้องแปลความหมายซ้ำทั้งท่อน${
    i.soulmate
      ? `
การอ่านนี้คือ "เช็กเนื้อคู่" ให้เพิ่มฟิลด์ soulmate ด้วย: {"profile": บุคลิกและใจของคนคนนี้, "timing": จังหวะเวลาที่เป็นไปได้, "recognition": สัญญาณที่ทำให้รู้ว่านี่คือคนนั้น} โดยใช้ภาษาสัญลักษณ์ เช่น "ช่วงปลายปี" ไม่ใช่ระบุวันเดือนปีที่แน่นอน`
      : ""
  }`;
}
