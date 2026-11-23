import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { z } from "zod";

export const runtime = "nodejs";

const Schema = z.object({
  readingId: z.string().min(8).max(64),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(300).optional().default(""),
});

export async function POST(req: Request) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad-input" }, { status: 400 });

  const { readingId, rating, comment } = parsed.data;
  const exists = await db()
    .prepare("SELECT id FROM readings WHERE id = ?")
    .bind(readingId)
    .first();
  if (!exists) return NextResponse.json({ error: "not-found" }, { status: 404 });

  // Reading id is the feedback id: re-submitting overwrites instead of duplicating.
  await db()
    .prepare(
      `INSERT INTO feedback (id, reading_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET rating = excluded.rating, comment = excluded.comment`
    )
    .bind(readingId, readingId, rating, comment, new Date().toISOString())
    .run();

  return NextResponse.json({ ok: true });
}
