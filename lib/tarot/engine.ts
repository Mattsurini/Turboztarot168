import { db } from "../db";
import { markServed, refund, reserve } from "../quota";
import { getReading } from "../quota";
import { readWithAi } from "./ai";
import { PROMPT_VERSION } from "./prompts";
import { elementLabel } from "./elements.ts";
import { CATEGORIES, type CategoryId } from "./deck/index.ts";
import { SPREADS, categoryName, dbReading, drawPicks, type SpreadId } from "./spread.ts";
import { z } from "zod";

export const CreateReadingSchema = z.object({
  id: z.string().min(8).max(64),
  spread: z.enum(["one", "three", "soulmate"]),
  category: z.enum(["general", "love", "career", "finance", "relationship", "advice"]),
  question: z.string().max(500).optional().default(""),
  picks: z.array(z.string().min(1).max(40)).max(78).optional(),
});

export type CreateReading = z.infer<typeof CreateReadingSchema>;

export type StoredReading = {
  id: string;
  spread: SpreadId;
  category: CategoryId;
  question: string;
  cards: { slug: string; name: string; isReversed: boolean; position: string; blurb: string; meaning: string }[];
  summary: string;
  sections: { title: string; body: string }[];
  advice: string;
  soulmate?: { profile: string; timing: string; recognition: string };
  source: "ai" | "db";
  promptVersion: number;
};

/**
 * Reserve a slot, draw, interpret, store. The quota unit is only refunded when
 * nothing at all could be produced — a DB-only reading still counts.
 */
export async function createReading(
  visitor: string,
  input: CreateReading
): Promise<{ ok: true; reading: StoredReading } | { ok: false; reason: "quota" | "duplicate" | "failed" }> {
  const kind = input.spread === "soulmate" ? "soulmate" : input.spread === "three" ? "three" : "one";
  const res = await reserve(db(), input.id, visitor, kind);
  if (res === "quota") return { ok: false, reason: "quota" };
  if (res === "duplicate") {
    const existing = await loadReading(input.id);
    return existing ? { ok: true, reading: existing } : { ok: false, reason: "duplicate" };
  }

  try {
    const cards = drawPicks(input.id, input.spread, input.picks ?? []);
    const fallback = dbReading(cards, input.category);
    const ai = await readWithAi({
      spreadTitle: SPREADS[input.spread].positions.map((p) => p.title).join(" / "),
      categoryName: categoryName(input.category),
      question: input.question ?? "",
      soulmate: input.spread === "soulmate",
      cards: cards.map((c) => ({
        position: c.position.title,
        name: c.name,
        reversed: c.isReversed,
        meaning: c.isReversed ? c.reversed : c.upright,
        element: elementLabel(c),
      })),
    });

    const reading: StoredReading = ai
      ? {
          id: input.id,
          spread: input.spread,
          category: input.category,
          question: input.question ?? "",
          cards: cards.map((c) => ({
            slug: c.slug,
            name: c.name,
            isReversed: c.isReversed,
            position: c.position.title,
            blurb: c.position.blurb,
            meaning: c.isReversed ? c.reversed : c.upright,
          })),
          summary: ai.summary,
          sections: ai.sections,
          advice: ai.advice,
          soulmate: ai.soulmate,
          source: "ai",
          promptVersion: PROMPT_VERSION,
        }
      : {
          ...fallback,
          id: input.id,
          spread: input.spread,
          category: input.category,
          question: input.question ?? "",
          cards: cards.map((c) => ({
            slug: c.slug,
            name: c.name,
            isReversed: c.isReversed,
            position: c.position.title,
            blurb: c.position.blurb,
            meaning: c.isReversed ? c.reversed : c.upright,
          })),
          promptVersion: PROMPT_VERSION,
        };

    await db()
      .prepare(
        `UPDATE readings SET status='served', spread=?, category=?, question=?, cards=?, payload=?, source=?
         WHERE id=?`
      )
      .bind(
        input.spread,
        input.category,
        input.question ?? "",
        JSON.stringify(reading.cards),
        JSON.stringify(reading),
        reading.source,
        input.id
      )
      .run();
    await markServed(db(), input.id);
    return { ok: true, reading };
  } catch (e) {
    console.error("[reading] failed:", (e as Error).message);
    await refund(db(), input.id);
    return { ok: false, reason: "failed" };
  }
}

export async function loadReading(id: string): Promise<StoredReading | null> {
  const row = await db().prepare("SELECT payload FROM readings WHERE id = ?").bind(id).first<{ payload: string }>();
  if (!row?.payload) return null;
  try {
    return JSON.parse(row.payload) as StoredReading;
  } catch {
    return null;
  }
}

export async function readingMeta(id: string) {
  return getReading(db(), id);
}

export { CATEGORIES };
