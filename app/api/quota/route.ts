import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { FREE_LIMIT, usedToday } from "@/lib/quota";
import { visitorHash } from "@/lib/tarot/visitor";

export const runtime = "nodejs";

/** Remaining free readings for this visitor, in Bangkok time. */
export async function GET() {
  const v = await visitorHash();
  const used = v ? await usedToday(db(), v) : 0;
  return NextResponse.json({ limit: FREE_LIMIT, used, remaining: Math.max(0, FREE_LIMIT - used) });
}
