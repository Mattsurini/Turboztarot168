import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { hashVisitor, newVisitorId, VISITOR_COOKIE } from "@/lib/tarot/visitor";
import { db } from "@/lib/db";
import { hit, usedToday } from "@/lib/quota";
import { CreateReadingSchema, createReading } from "@/lib/tarot/engine";
import { FREE_LIMIT } from "@/lib/quota";

export const runtime = "nodejs";

function ipHash(ip: string): string {
  return ip.replace(/[^0-9a-f:.]/gi, "").slice(0, 45) || "local";
}

export async function POST(req: Request) {
  const h = await headers();
  const ip = ipHash(h.get("cf-connecting-ip") || h.get("x-forwarded-for") || "local");

  try {
    const r = await hit(db(), `reading:${ip}`, 10);
    if (!r.ok) return NextResponse.json({ error: "rate" }, { status: 429 });
  } catch (e) {
    console.error("[api] rate check failed:", (e as Error).message);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad-json" }, { status: 400 });
  }
  const parsed = CreateReadingSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "bad-input" }, { status: 400 });

  // Anonymous identity: create the cookie here if the visitor has none yet.
  const jar = await cookies();
  const existing = jar.get(VISITOR_COOKIE.name)?.value;
  const raw = existing || newVisitorId();
  const visitor = hashVisitor(raw);

  const result = await createReading(visitor, parsed.data);
  if (!result.ok) {
    const status = result.reason === "quota" ? 429 : result.reason === "failed" ? 500 : 409;
    return NextResponse.json({ error: result.reason }, { status });
  }

  const res = NextResponse.json({
    reading: result.reading,
    remaining: Math.max(0, FREE_LIMIT - (await usedToday(db(), visitor))),
  });
  if (!existing) {
    res.cookies.set(VISITOR_COOKIE.name, raw, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: VISITOR_COOKIE.maxAge,
    });
  }
  return res;
}
