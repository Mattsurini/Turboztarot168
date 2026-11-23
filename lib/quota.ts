import type { Db } from "./db";

/**
 * Quota: 3 readings per visitor per Bangkok day across every reading type.
 * One row per reading; "used" = status reserved|served, refunded frees a slot.
 */
export const FREE_LIMIT = 3;

export type Kind = "one" | "three" | "soulmate";
export type ReserveResult = "reserved" | "quota" | "duplicate";

/** Bangkok calendar day (YYYY-MM-DD). */
export function bangkokDay(at: Date = new Date()): string {
  return at.toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
}

const USED = "status IN ('reserved','served')";

export async function usedToday(
  db: Db,
  visitor: string,
  day = bangkokDay()
): Promise<number> {
  const row = await db
    .prepare(`SELECT COUNT(*) AS n FROM readings WHERE visitor = ? AND day = ? AND ${USED}`)
    .bind(visitor, day)
    .first<{ n: number }>();
  return row?.n ?? 0;
}

/**
 * Atomic reserve. The INSERT...SELECT guard keeps check-and-insert in one
 * statement, so two concurrent requests cannot both take the last slot.
 */
export async function reserve(
  db: Db,
  id: string,
  visitor: string,
  kind: Kind,
  day = bangkokDay()
): Promise<ReserveResult> {
  const existing = await db
    .prepare("SELECT status FROM readings WHERE id = ?")
    .bind(id)
    .first<{ status: string }>();
  if (existing) return "duplicate";

  // RETURNING, not changes: D1 reports 0 changes for INSERT..SELECT even when
  // the row lands, which made every new reading look like a duplicate.
  const inserted = await db
    .prepare(
      `INSERT INTO readings (id, visitor, day, kind, status, created_at)
       SELECT ?, ?, ?, ?, 'reserved', ?
       WHERE (SELECT COUNT(*) FROM readings WHERE visitor = ? AND day = ? AND ${USED}) < ?
       RETURNING id`
    )
    .bind(id, visitor, day, kind, new Date().toISOString(), visitor, day, FREE_LIMIT)
    .first<{ id: string }>();

  if (inserted) return "reserved";
  // Lost the race to a duplicate id, or genuinely out of quota.
  const again = await db
    .prepare("SELECT status FROM readings WHERE id = ?")
    .bind(id)
    .first<{ status: string }>();
  return again ? "duplicate" : "quota";
}

/** Mark the reading as delivered (it consumed its quota unit). */
export async function markServed(db: Db, id: string): Promise<void> {
  await db.prepare("UPDATE readings SET status = 'served' WHERE id = ?").bind(id).run();
}

/** Return the slot after a total failure — no reading was shown. */
export async function refund(db: Db, id: string): Promise<void> {
  await db
    .prepare("UPDATE readings SET status = 'refunded' WHERE id = ? AND status <> 'served'")
    .bind(id)
    .run();
}

export async function getReading(
  db: Db,
  id: string
): Promise<{ id: string; kind: Kind; status: string; day: string } | null> {
  return db
    .prepare("SELECT id, kind, status, day FROM readings WHERE id = ?")
    .bind(id)
    .first<{ id: string; kind: Kind; status: string; day: string }>();
}

/** Fixed-window per-minute counter. Returns the count after this hit. */
export async function hit(
  db: Db,
  key: string,
  limit: number,
  at: Date = new Date()
): Promise<{ ok: boolean; n: number }> {
  const minute = at.toISOString().slice(0, 16);
  const row = await db
    .prepare(
      `INSERT INTO rate (key, minute, n) VALUES (?, ?, 1)
       ON CONFLICT(key, minute) DO UPDATE SET n = n + 1
       RETURNING n`
    )
    .bind(key, minute)
    .first<{ n: number }>();
  const n = row?.n ?? 1;
  return { ok: n <= limit, n };
}
