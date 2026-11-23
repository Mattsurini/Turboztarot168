import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { testDb } from "../lib/db-test.ts";
import { FREE_LIMIT, bangkokDay, getReading, hit, refund, reserve, usedToday } from "../lib/quota.ts";

const SCHEMA = readFileSync(new URL("../migrations/0001_init.sql", import.meta.url), "utf8");
const DAY = "2026-11-24";

test("bangkokDay is UTC+7, not the server day", () => {
  // 2026-11-24T17:30Z is already 00:30 on the 25th in Bangkok.
  assert.equal(bangkokDay(new Date("2026-11-24T17:30:00Z")), "2026-11-25");
  assert.equal(bangkokDay(new Date("2026-11-24T16:59:00Z")), "2026-11-24");
});

test("quota is shared across reading kinds and blocks the 4th", async () => {
  const db = testDb(SCHEMA);
  assert.equal(await reserve(db, "a1", "v1", "one", DAY), "reserved");
  assert.equal(await reserve(db, "a2", "v1", "three", DAY), "reserved");
  assert.equal(await reserve(db, "a3", "v1", "soulmate", DAY), "reserved");
  assert.equal(await usedToday(db, "v1", DAY), FREE_LIMIT);
  assert.equal(await reserve(db, "a4", "v1", "one", DAY), "quota");
  // A different visitor is unaffected, and the limit resets on a new day.
  assert.equal(await reserve(db, "b1", "v2", "one", DAY), "reserved");
  assert.equal(await reserve(db, "a5", "v1", "one", "2026-11-25"), "reserved");
});

test("same id is idempotent, not a second charge", async () => {
  const db = testDb(SCHEMA);
  assert.equal(await reserve(db, "x1", "v1", "one", DAY), "reserved");
  assert.equal(await reserve(db, "x1", "v1", "one", DAY), "duplicate");
  assert.equal(await usedToday(db, "v1", DAY), 1);
});

test("refund frees a slot, but never after the reading was served", async () => {
  const db = testDb(SCHEMA);
  for (const id of ["r1", "r2", "r3"]) await reserve(db, id, "v1", "one", DAY);
  assert.equal(await reserve(db, "r4", "v1", "one", DAY), "quota");

  await refund(db, "r2");
  assert.equal(await usedToday(db, "v1", DAY), 2);
  assert.equal(await reserve(db, "r4", "v1", "one", DAY), "reserved");

  // served rows keep their unit even if a late failure tries to refund them.
  const db2 = testDb(SCHEMA);
  await reserve(db2, "s1", "v9", "one", DAY);
  await db2.prepare("UPDATE readings SET status='served' WHERE id=? RETURNING id").bind("s1").first();
  await refund(db2, "s1");
  assert.equal((await getReading(db2, "s1"))?.status, "served");
});

test("rate limit counts within one minute and resets the next", async () => {
  const db = testDb(SCHEMA);
  const t = new Date("2026-11-24T10:00:05Z");
  for (let i = 1; i <= 10; i++) assert.equal((await hit(db, "ip1", 10, t)).ok, true);
  assert.equal((await hit(db, "ip1", 10, t)).ok, false);
  assert.equal((await hit(db, "ip1", 10, new Date("2026-11-24T10:01:00Z"))).ok, true);
});

test("schema declares the unique reading id and the quota index", () => {
  assert.match(SCHEMA, /id\s+TEXT PRIMARY KEY/);
  assert.match(SCHEMA, /CREATE INDEX IF NOT EXISTS readings_quota/);
});

/**
 * Regression: D1 reports changes=0 for INSERT..SELECT, so a fresh reservation
 * used to come back as "duplicate" and no reading could ever be created.
 */
test("reserve does not rely on run().changes", async () => {
  const d = new DatabaseSync(":memory:");
  d.exec(SCHEMA);
  const db = {
    prepare(sql: string) {
      return {
        bind: (...args: unknown[]) => ({
          first: async <T>() => (d.prepare(sql).get(...(args as never[])) ?? null) as T | null,
          all: async <T>() => ({ results: d.prepare(sql).all(...(args as never[])) as T[] }),
          run: async () => {
            d.prepare(sql.replace(/ RETURNING id$/, "")).run(...(args as never[]));
            return { changes: 0 }; // what D1 actually reports for INSERT..SELECT
          },
        }),
      };
    },
  };
  assert.equal(await reserve(db, "z1", "vz", "one", DAY), "reserved");
  assert.equal(await usedToday(db, "vz", DAY), 1);
});
