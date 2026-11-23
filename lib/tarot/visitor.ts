import { cookies } from "next/headers";
import crypto from "node:crypto";

const COOKIE = "tz_vid";
const MAX_AGE = 365 * 24 * 3600;

/**
 * Anonymous visitor identity: a random id in a Secure HttpOnly cookie, hashed
 * with a server secret before it is stored. No account, no PII — the raw id
 * never leaves the cookie.
 */
function secret(): string {
  // Falls back to the admin cookie secret so a fresh deploy needs no new var.
  const s = process.env.VISITOR_SECRET || process.env.ADMIN_COOKIE_SECRET || "";
  return s.length >= 16 ? s : "";
}

export function hashVisitor(raw: string): string {
  const s = secret();
  if (!s) throw new Error("ยังไม่ได้ตั้งค่า VISITOR_SECRET (หรือ ADMIN_COOKIE_SECRET)");
  return crypto.createHmac("sha256", s).update(raw).digest("hex").slice(0, 32);
}

/**
 * Read the visitor cookie. Returns null when absent — the caller sets it on the
 * response side (route handlers only; server components cannot set cookies).
 */
export async function visitorHash(): Promise<string | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  return raw ? hashVisitor(raw) : null;
}

export const VISITOR_COOKIE = { name: COOKIE, maxAge: MAX_AGE } as const;

/** New random id, used when a request arrives without the cookie. */
export function newVisitorId(): string {
  return crypto.randomUUID();
}
